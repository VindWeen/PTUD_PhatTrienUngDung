import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';
import { authenticate } from './access.js';
import { query, withTransaction, route, ok, id, one, insertId } from './shared.js';
import { writeFile, discardFile, filePath } from './files.js';
import config from '../config/env.js';
import { extractCertificateInfo } from './vision.js';
import { syncAchievementLinkedKpis } from './kpiAutoSync.js';
import { ValidationError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

const batchUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.MAX_FILE_SIZE_BYTES, files: 30 },
}).array('files', 30);

const uploadBatch = (req, res, next) => batchUploadMiddleware(req, res, (err) => {
  if (!err) return next();
  if (err.code === 'LIMIT_FILE_SIZE') return next(new ValidationError('Có tệp vượt quá giới hạn 10 MB.'));
  if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
    return next(new ValidationError('Tối đa 30 tệp trong một đợt tải lên.'));
  }
  return next(new ValidationError('Không thể đọc danh sách tệp tải lên.'));
});

function resolveTypeId(catalogs, data) {
  if (data.matchedTypeCode) {
    const byCode = catalogs.find(c => String(c.code).toUpperCase() === String(data.matchedTypeCode).toUpperCase());
    if (byCode) return byCode.id;
  }
  const catMap = {
    TEACHING: ['TEACHING', 'LECTURING'],
    SCIENTIFIC_RESEARCH: ['RESEARCH', 'PUBLICATION', 'SCIENTIFIC_RESEARCH'],
    COMMUNITY_SERVICE: ['VOLUNTEER', 'COMMUNITY_SERVICE', 'ACTIVITY'],
  };
  const candidates = catMap[data.category] || [];
  for (const code of candidates) {
    const found = catalogs.find(c => String(c.code).toUpperCase().includes(code));
    if (found) return found.id;
  }
  return null;
}

async function processIngestionBatch(batchId, userId, itemsToProcess) {
  try {
    await query(`UPDATE app.ingestion_batches SET status='PROCESSING' WHERE id=$1`, [batchId]);
    const catalogs = (await query(`SELECT id, code, name FROM app.achievement_types WHERE is_active=1`)).rows;
    const profileRow = (await query(`SELECT full_name FROM app.person_profiles WHERE user_id=$1`, [userId])).rows[0];
    const ownerFullName = profileRow?.full_name || '';

    const concurrency = 3;
    let index = 0;
    let succeeded = 0;
    let failed = 0;

    async function worker() {
      while (index < itemsToProcess.length) {
        const item = itemsToProcess[index++];
        try {
          const buffer = await fs.readFile(filePath(item.storageKey));
          const extracted = await extractCertificateInfo({
            buffer,
            mimetype: item.mimeType,
            originalname: item.originalFilename,
            catalogs,
            ownerFullName,
          });
          if (!extracted.data || extracted.fallback) {
            failed++;
            await query(
              `UPDATE app.ingestion_items SET status='NEEDS_MANUAL', error_reason=$2 WHERE id=$1`,
              [item.id, (extracted.message || 'Không thể trích xuất tự động').slice(0, 500)],
            );
          } else {
            const d = extracted.data;
            const typeId = resolveTypeId(catalogs, d);
            const achievedAt = /^\d{4}-\d{2}-\d{2}$/.test(String(d.issueDate || ''))
              ? d.issueDate
              : `${d.recognitionYear || new Date().getUTCFullYear()}-01-01`;
            const title = (d.title || item.originalFilename.replace(/\.[^.]+$/, '')).slice(0, 300);
            const attributes = {};
            if (d.decisionNumber) attributes.decision_number = d.decisionNumber;
            if (d.academicYear) attributes.academic_year = d.academicYear;
            if (d.teachingPeriods !== null) attributes.teaching_periods = d.teachingPeriods;
            if (d.contributionPercent !== null) attributes.contribution_percent = d.contributionPercent;
            if (d.hours !== null) attributes.hours = d.hours;
            if (d.role) attributes.role = d.role;
            if (d.grade) attributes.grade = d.grade;
            if (Array.isArray(d.tags) && d.tags.length) attributes.tags = d.tags;

            const achievementId = await withTransaction(async ({ client, query: db }) => {
              const achId = await insertId(
                client,
                'achievements',
                'owner_user_id,title,achieved_at,achievement_type_id,issuer,attributes_json,ai_origin,ai_confidence',
                '$1,$2,$3,$4,$5,$6,1,$7',
                [userId, title, achievedAt, typeId, d.issuer || null, JSON.stringify(attributes), d.confidence || 'MEDIUM'],
              );
              await insertId(
                client,
                'evidence_files',
                'achievement_id,owner_user_id,storage_key,original_filename,mime_type,byte_size,sha256',
                '$1,$2,$3,$4,$5,$6,$7',
                [achId, userId, item.storageKey, item.originalFilename, item.mimeType, item.size, item.hash],
              );
              await db(
                `UPDATE app.ingestion_items SET status='SUCCEEDED', achievement_id=$2, raw_ai_json=$3 WHERE id=$1`,
                [item.id, achId, JSON.stringify(d)],
              );
              return achId;
            });
            succeeded++;
            if (achievementId) await syncAchievementLinkedKpis(userId);
          }
        } catch (err) {
          failed++;
          await query(
            `UPDATE app.ingestion_items SET status='NEEDS_MANUAL', error_reason=$2 WHERE id=$1`,
            [item.id, String(err?.message || 'Lỗi xử lý tệp').slice(0, 500)],
          );
        }
        await query(
          `UPDATE app.ingestion_batches SET processed_files=processed_files+1, succeeded_files=$2, failed_files=$3 WHERE id=$1`,
          [batchId, succeeded, failed],
        );
      }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, itemsToProcess.length) }, () => worker()));
    const finalStatus = failed > 0 && succeeded > 0 ? 'PARTIAL_FAILED' : failed > 0 && succeeded === 0 ? 'FAILED' : 'COMPLETED';
    await query(
      `UPDATE app.ingestion_batches SET status=$2, completed_at=SYSUTCDATETIME() WHERE id=$1`,
      [batchId, finalStatus],
    );
  } catch (err) {
    console.error('[INGEST_BATCH_ERROR]', err?.message);
    await query(
      `UPDATE app.ingestion_batches SET status='FAILED', completed_at=SYSUTCDATETIME() WHERE id=$1`,
      [batchId],
    );
  }
}

router.post('/ingest/achievements/batch', uploadBatch, route(async (req, res) => {
  const files = req.files || [];
  if (!files.length) throw new ValidationError('Chọn ít nhất 1 tệp minh chứng để tải lên.');

  const written = [];
  try {
    for (const f of files) {
      const saved = await writeFile(f);
      written.push(saved);
    }
  } catch (err) {
    await Promise.all(written.map(w => discardFile(w.key)));
    throw err;
  }

  const existingHashes = new Set(
    (await query(`SELECT sha256 FROM app.evidence_files WHERE owner_user_id=$1 AND deleted_at IS NULL AND sha256 IS NOT NULL`, [req.user.userId]))
      .rows.map(r => Buffer.from(r.sha256).toString('hex')),
  );

  const itemsToProcess = [];
  const batchId = await withTransaction(async ({ client, query: db }) => {
    const bId = await insertId(
      client,
      'ingestion_batches',
      'user_id,batch_type,total_files,processed_files,status',
      "$1,'EVIDENCE_BATCH',$2,0,'QUEUED'",
      [req.user.userId, written.length],
    );

    let duplicateCount = 0;
    for (const file of written) {
      const hex = file.hash.toString('hex');
      if (existingHashes.has(hex)) {
        duplicateCount++;
        await discardFile(file.key);
        await insertId(
          client,
          'ingestion_items',
          'batch_id,original_filename,mime_type,file_sha256,status,error_reason',
          "$1,$2,$3,$4,'SKIPPED_DUPLICATE',N'Tệp minh chứng đã tồn tại trong kho cá nhân (trùng SHA-256).'",
          [bId, file.name, file.mime, file.hash],
        );
      } else {
        existingHashes.add(hex);
        const itemId = await insertId(
          client,
          'ingestion_items',
          'batch_id,original_filename,mime_type,file_sha256,storage_key,status',
          "$1,$2,$3,$4,$5,'PENDING'",
          [bId, file.name, file.mime, file.hash, file.key],
        );
        itemsToProcess.push({
          id: itemId,
          originalFilename: file.name,
          mimeType: file.mime,
          size: file.size,
          hash: file.hash,
          storageKey: file.key,
        });
      }
    }

    if (duplicateCount > 0) {
      await db(
        `UPDATE app.ingestion_batches SET processed_files=$2${itemsToProcess.length === 0 ? ", status='COMPLETED', completed_at=SYSUTCDATETIME()" : ''} WHERE id=$1`,
        [bId, duplicateCount],
      );
    }
    return bId;
  });

  if (itemsToProcess.length > 0) {
    setImmediate(() => {
      processIngestionBatch(batchId, req.user.userId, itemsToProcess);
    });
  }

  const batch = await one(`SELECT * FROM app.ingestion_batches WHERE id=$1`, [batchId]);
  const items = (await query(`SELECT id, original_filename, mime_type, status, achievement_id, error_reason FROM app.ingestion_items WHERE batch_id=$1 ORDER BY id`, [batchId])).rows;
  return ok(res, { batch, items }, 202);
}));

router.get('/ingest/batches', route(async (req, res) => {
  const rows = (await query(`SELECT TOP(20) * FROM app.ingestion_batches WHERE user_id=$1 ORDER BY id DESC`, [req.user.userId])).rows;
  return ok(res, { items: rows });
}));

router.get('/ingest/batches/:id', route(async (req, res) => {
  const batchId = id(req.params.id);
  const batch = await one(`SELECT * FROM app.ingestion_batches WHERE id=$1 AND user_id=$2`, [batchId, req.user.userId]);
  const items = (await query(`SELECT id, original_filename, mime_type, status, achievement_id, error_reason, created_at FROM app.ingestion_items WHERE batch_id=$1 ORDER BY id`, [batchId])).rows;
  return ok(res, { batch, items });
}));

router.patch('/achievements/:id/ai-review', route(async (req, res) => {
  const key = id(req.params.id);
  await one(`SELECT id FROM app.achievements WHERE id=$1 AND owner_user_id=$2 AND deleted_at IS NULL`, [key, req.user.userId]);
  await query(`UPDATE app.achievements SET ai_reviewed_at=SYSUTCDATETIME(), updated_at=SYSUTCDATETIME() WHERE id=$1 AND owner_user_id=$2`, [key, req.user.userId]);
  return ok(res, { id: key, reviewed: true });
}));

export default router;
