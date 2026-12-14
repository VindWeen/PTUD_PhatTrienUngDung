import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { authenticate, authorizeOrg, hasGlobalRole } from './access.js';
import { query, withTransaction, route, ok, id, body, parseJson, insertId, one, pageParams } from './shared.js';
import { upload, validateFile, writeFile, discardFile, filePath, avatarUpload, validateAvatarFile } from './files.js';
import { extractCertificateInfo, analyzeCvTemplateImage, analyzeCvTemplateHtml, normalizeCustomTemplateConfig, sanitizeAiHtml, sanitizeAiCss } from './vision.js';
import { syncAchievementLinkedKpis } from './kpiAutoSync.js';
import { NotFoundError, ForbiddenError, ValidationError, ConflictError } from '../utils/errors.js';

const router = Router();
const nullableText = max => z.string().trim().max(max).nullable().optional();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value);
const achSchema = z.object({ title: z.string().trim().min(1).max(300), description: nullableText(20000), achievedAt: day, achievementTypeId: z.number().int().positive().nullable().optional(), issuer: nullableText(300), levelCode: nullableText(80), attributes: z.record(z.unknown()).optional(), aiOrigin: z.boolean().optional(), aiConfidence: z.enum(['HIGH', 'MEDIUM', 'LOW']).nullable().optional() }).strict();
function achView(row) {
  return { id: row.id, achievementId: row.id, title: row.title, description: row.description || '', achievedAt: row.achieved_at, achievementDate: row.achieved_at, recognitionYear: Number(String(row.achieved_at).slice(0,4)), achievementTypeId: row.achievement_type_id, typeName: row.type_name || '', issuer: row.issuer || '', levelCode: row.level_code || '', attributes: parseJson(row.attributes_json), aiOrigin: Boolean(row.ai_origin), aiConfidence: row.ai_confidence || null, aiReviewedAt: row.ai_reviewed_at || null, deletedAt: row.deleted_at, createdAt: row.created_at, updatedAt: row.updated_at, evidenceCount: row.evidence_count || 0 };
}
const achProjection = `SELECT a.*,t.name AS type_name,(SELECT COUNT(*) FROM app.evidence_files f WHERE f.achievement_id=a.id AND f.deleted_at IS NULL) AS evidence_count FROM app.achievements a LEFT JOIN app.achievement_types t ON t.id=a.achievement_type_id`;
async function ownAchievement(userId, achievementId, includeDeleted = false, read = query) {
  return one(`${achProjection} WHERE a.id=$1 AND a.owner_user_id=$2 ${includeDeleted ? '' : 'AND a.deleted_at IS NULL'}`, [achievementId, userId], read);
}
async function findDuplicateEvidence(userId, hash, excludeAchievementId = null, read = query) {
  if (!hash) return null;
  const sql = `SELECT TOP(1) f.id, f.achievement_id, f.original_filename, a.title FROM app.evidence_files f JOIN app.achievements a ON a.id=f.achievement_id WHERE f.owner_user_id=$1 AND f.deleted_at IS NULL AND a.deleted_at IS NULL AND f.sha256=$2${excludeAchievementId ? ' AND f.achievement_id<>$3' : ''}`;
  return (await read(sql, excludeAchievementId ? [userId, hash, excludeAchievementId] : [userId, hash])).rows[0] || null;
}
const fileView = row => ({ id: row.id, evidenceFileId: row.id, evidenceId: row.id, achievementId: row.achievement_id, originalFileName: row.original_filename, mimeType: row.mime_type, fileSize: row.byte_size, createdAt: row.created_at });
async function audit(read, actor, action, type, target) { await read('INSERT app.audit_events(actor_user_id,action_code,entity_type,entity_id) VALUES($1,$2,$3,$4)', [actor, action, type, String(target)]); }

const templates = [
  { id: 'olive-classic', code: 'olive-classic', name: 'Chuyên nghiệp Xanh rêu' },
  { id: 'executive-slate', code: 'executive-slate', name: 'Doanh nhân Hiện đại' },
  { id: 'sky-clean', code: 'sky-clean', name: 'Thanh lịch Xanh nhạt' },
  { id: 'navy-ribbon', code: 'navy-ribbon', name: 'Năng động Xanh Navy' },
  { id: 'warm-beige', code: 'warm-beige', name: 'Sang trọng Kem - Be' },
  { id: 'creative-grid', code: 'creative-grid', name: 'Sáng tạo 1 cột' },
];
const legacyTemplateMap = { Modern: 'olive-classic', Academic: 'executive-slate', Minimalist: 'sky-clean' };
const validTemplateIds = new Set(templates.map(t => t.id));
function normalizeTemplateCode(value) {
  const str = String(value || '').trim();
  const mapped = legacyTemplateMap[str] || str;
  if (validTemplateIds.has(mapped)) return mapped;
  if (/^custom-[a-f0-9-]{4,40}$/.test(mapped)) return mapped;
  return 'olive-classic';
}
const reservedSlugs = new Set(['admin','api','auth','system','login','settings','help','root','me','public','export-docx','download','cv','profile','default']);
const layoutSchema = z.object({
  left: z.array(z.string().max(40)).max(20).default([]),
  right: z.array(z.string().max(40)).max(20).default([]),
  hidden: z.array(z.string().max(40)).max(20).default([]),
}).strict();
const cvSchema = z.object({
  slug: z.string().trim().toLowerCase().max(100).nullable().optional(), 
  templateId: z.string().trim().transform(normalizeTemplateCode).default('olive-classic'),
  isPublic: z.boolean().default(false), headline: z.string().trim().max(300).default(''), bio: z.string().max(20000).default(''),
  selectedAchievementIds: z.array(z.number().int().positive()).max(300).default([]),
  showEmail: z.boolean().default(false),
  showPhone: z.boolean().default(false),
  showBirthDate: z.boolean().default(true),
  showAddress: z.boolean().default(true),
  showWebsite: z.boolean().default(true),
  showAvatar: z.boolean().default(true),
  layout: layoutSchema.nullable().optional(),
}).strict();
async function cvData(owner, cvId = null, isPublic = false) {
  const stored = (await query(`SELECT TOP(1) c.*,t.code AS template_code,t.renderer_key,t.config_schema_json FROM app.cvs c LEFT JOIN app.cv_templates t ON t.id=c.template_id WHERE c.owner_user_id=$1 ${cvId ? 'AND c.id=$2' : ''} ORDER BY c.id`, cvId ? [owner, cvId] : [owner])).rows[0];
  const contact = await one('SELECT u.email,p.full_name,p.phone,p.birth_date,p.headline,p.biography,p.avatar_storage_key,p.attributes_json FROM app.users u LEFT JOIN app.person_profiles p ON p.user_id=u.id WHERE u.id=$1 AND u.account_status=\'ACTIVE\'', [owner]);
  const selected = stored ? (await query(`SELECT a.*,t.name AS type_name FROM app.cv_achievements ca JOIN app.achievements a ON a.id=ca.achievement_id AND a.owner_user_id=ca.owner_user_id LEFT JOIN app.achievement_types t ON t.id=a.achievement_type_id WHERE ca.cv_id=$1 AND a.deleted_at IS NULL ORDER BY ca.sort_order,a.id`, [stored.id])).rows : [];
  const rawSettings = parseJson(stored?.public_contact_settings_json, {});
  const settings = {
    email: rawSettings.email === true,
    phone: rawSettings.phone === true,
    birthDate: rawSettings.birthDate !== false,
    address: rawSettings.address !== false,
    website: rawSettings.website !== false,
    avatar: rawSettings.avatar !== false,
  };
  const content = parseJson(stored?.content_json);
  const attrs = parseJson(contact.attributes_json, {});
  const rawLayout = parseJson(stored?.template_config_json, null);
  const layout = rawLayout && (Array.isArray(rawLayout.left) || Array.isArray(rawLayout.right)) ? rawLayout : null;
  const templateId = normalizeTemplateCode(stored?.template_code);
  let customTemplateConfig = null;
  if ((stored?.renderer_key === 'custom-dynamic' || stored?.renderer_key === 'custom-html') && stored?.config_schema_json) {
    const { ownerUserId: _ignore, ...cfg } = parseJson(stored.config_schema_json, {});
    customTemplateConfig = cfg;
  }
  return {
    profileId: stored?.id || null,
    id: stored?.id || null,
    slug: stored?.public_slug || null,
    isPublic: stored?.publication_status === 'PUBLIC',
    templateId,
    customTemplateConfig,
    headline: content.headline || contact.headline || '',
    bio: stored?.introduction ?? contact.biography ?? '',
    showEmail: settings.email,
    showPhone: settings.phone,
    showBirthDate: settings.birthDate,
    showAddress: settings.address,
    showWebsite: settings.website,
    showAvatar: settings.avatar,
    layout,
    profileAttributes: attrs,
    contact: {
      fullName: contact.full_name || '',
      email: !isPublic || settings.email ? contact.email : '',
      phone: !isPublic || settings.phone ? contact.phone || '' : '',
      birthDate: !isPublic || settings.birthDate ? (contact.birth_date ? String(contact.birth_date).slice(0, 10) : '') : '',
      address: !isPublic || settings.address ? attrs.address || '' : '',
      website: !isPublic || settings.website ? attrs.website || '' : '',
      avatarStorageKey: !isPublic || settings.avatar ? contact.avatar_storage_key || null : null,
    },
    selectedAchievementIds: selected.map(a => a.id),
    achievements: isPublic ? selected.map(a => ({ id:a.id, achievementId:a.id,title:a.title,recognitionYear:Number(String(a.achieved_at).slice(0,4)),achievementDate:a.achieved_at,type:a.type_name || '',issuer:a.issuer || '' })) : (await query(`${achProjection} WHERE a.owner_user_id=$1 AND a.deleted_at IS NULL ORDER BY a.achieved_at DESC,a.id DESC`, [owner])).rows.map(achView),
  };
}
router.get('/public/cv/:slug', route(async(req,res)=>{
  const row = (await query("SELECT c.id,c.owner_user_id FROM app.cvs c JOIN app.users u ON u.id=c.owner_user_id WHERE c.public_slug=$1 AND c.publication_status='PUBLIC' AND u.account_status='ACTIVE'", [req.params.slug])).rows[0];
  if (!row) throw new NotFoundError('CV không tồn tại hoặc đã ngừng chia sẻ.');
  res.set('Cache-Control','no-store');
  return ok(res,await cvData(row.owner_user_id,row.id,true));
}));
router.use(authenticate);

router.post('/achievements/ai-extract', upload, route(async(req,res)=>{
  const file=validateFile(req.file);
  const excludeId=/^\d+$/.test(String(req.body?.achievementId||''))?Number(req.body.achievementId):null;
  const duplicate=await findDuplicateEvidence(req.user.userId,file.hash,excludeId);
  if(duplicate) throw new ConflictError(`Tệp minh chứng đã tồn tại trong kho cá nhân ("${duplicate.title}") (trùng SHA-256).`,'DUPLICATE_EVIDENCE');
  const result=await extractCertificateInfo({...req.file,mimetype:file.mime,originalname:file.name});
  return ok(res,result);
}));

router.get('/achievements/catalogs', route(async(req,res)=>ok(res,{ achievementTypes: (await query('SELECT id,code,name,attribute_schema_json FROM app.achievement_types WHERE is_active=1 ORDER BY name')).rows.map(({attribute_schema_json,...type})=>({...type,attributeSchema:JSON.parse(attribute_schema_json)})) })));
router.post('/achievements/catalogs', route(async(req,res)=>{
  if (!await hasGlobalRole(req.user.userId,'SYSTEM_ADMIN')) throw new ForbiddenError();
  const data=body(z.object({code:z.string().trim().min(1).max(80),name:z.string().trim().min(1).max(200)}).strict(),req);
  const key=await insertId(null,'achievement_types','code,name','$1,$2',[data.code,data.name]); return ok(res,{id:key,...data},201);
}));
router.get('/achievements', route(async(req,res)=>{
  const {page,pageSize,offset}=pageParams(req), trash=req.query.trash==='true'||req.query.deleted==='true';
  const search=String(req.query.search||'').slice(0,300);
  const where=`a.owner_user_id=$1 AND a.deleted_at IS ${trash?'NOT ':''}NULL AND ($2='' OR a.title LIKE '%'+$2+'%')`;
  const rows=(await query(`${achProjection} WHERE ${where} ORDER BY a.achieved_at DESC,a.id DESC OFFSET $3 ROWS FETCH NEXT $4 ROWS ONLY`,[req.user.userId,search,offset,pageSize])).rows;
  const total=(await query(`SELECT COUNT(*) AS total FROM app.achievements a WHERE ${where}`,[req.user.userId,search])).rows[0].total;
  return ok(res,{items:rows.map(achView),total,page,pageSize});
}));
router.post('/achievements', route(async(req,res)=>{
  const d=body(achSchema,req);
  const key=await withTransaction(async({client,query:read})=>{
    if(d.achievementTypeId) await one('SELECT id FROM app.achievement_types WHERE id=$1 AND is_active=1',[d.achievementTypeId],read);
    const aiOrigin=d.aiOrigin?1:0;
    const aiConfidence=d.aiOrigin?(d.aiConfidence||'MEDIUM'):null;
    const result=await insertId(client,'achievements','owner_user_id,title,description,achieved_at,achievement_type_id,issuer,level_code,attributes_json,ai_origin,ai_confidence','$1,$2,$3,$4,$5,$6,$7,$8,$9,$10',[req.user.userId,d.title,d.description||null,d.achievedAt,d.achievementTypeId||null,d.issuer||null,d.levelCode||null,JSON.stringify(d.attributes||{}),aiOrigin,aiConfidence]);
    await audit(read,req.user.userId,'ACHIEVEMENT_CREATE','achievement',result);return result;
  });
  await syncAchievementLinkedKpis(req.user.userId);
  return ok(res,achView(await ownAchievement(req.user.userId,key)),201);
}));
router.get('/achievements/:id', route(async(req,res)=>{
  const key=id(req.params.id), item=achView(await ownAchievement(req.user.userId,key,true));
  item.evidences=(await query('SELECT * FROM app.evidence_files WHERE achievement_id=$1 AND owner_user_id=$2 AND deleted_at IS NULL ORDER BY id',[key,req.user.userId])).rows.map(fileView);return ok(res,item);
}));
router.patch('/achievements/:id', route(async(req,res)=>{
  const key=id(req.params.id), d=body(achSchema.partial().refine(value=>Object.keys(value).length>0),req);
  await withTransaction(async({query:read})=>{
    const current=await ownAchievement(req.user.userId,key,false,read), merged={...achView(current),...d};
    if(merged.achievementTypeId) await one('SELECT id FROM app.achievement_types WHERE id=$1 AND is_active=1',[merged.achievementTypeId],read);
    await read('UPDATE app.achievements SET title=$3,description=$4,achieved_at=$5,achievement_type_id=$6,issuer=$7,level_code=$8,attributes_json=$9,updated_at=SYSUTCDATETIME() WHERE id=$1 AND owner_user_id=$2 AND deleted_at IS NULL',[key,req.user.userId,merged.title,merged.description,merged.achievedAt,merged.achievementTypeId||null,merged.issuer,merged.levelCode,JSON.stringify(merged.attributes)]);
    await audit(read,req.user.userId,'ACHIEVEMENT_UPDATE','achievement',key);
  });
  await syncAchievementLinkedKpis(req.user.userId);
  return ok(res,achView(await ownAchievement(req.user.userId,key)));
}));
router.delete('/achievements/:id', route(async(req,res)=>{
  const key=id(req.params.id);await ownAchievement(req.user.userId,key);
  await query('UPDATE app.achievements SET deleted_at=SYSUTCDATETIME(),updated_at=SYSUTCDATETIME() WHERE id=$1 AND owner_user_id=$2 AND deleted_at IS NULL',[key,req.user.userId]);
  await syncAchievementLinkedKpis(req.user.userId);
  return ok(res,{id:key});
}));
router.post('/achievements/:id/restore', route(async(req,res)=>{
  const key=id(req.params.id);await ownAchievement(req.user.userId,key,true);
  const dup=(await query(`SELECT TOP(1) otherAch.title FROM app.evidence_files cur JOIN app.evidence_files other ON other.sha256=cur.sha256 AND other.owner_user_id=$2 AND other.deleted_at IS NULL AND other.achievement_id<>$1 JOIN app.achievements otherAch ON otherAch.id=other.achievement_id AND otherAch.deleted_at IS NULL WHERE cur.achievement_id=$1 AND cur.owner_user_id=$2 AND cur.deleted_at IS NULL AND cur.sha256 IS NOT NULL`,[key,req.user.userId])).rows[0];
  if(dup) throw new ConflictError(`Không thể khôi phục vì tệp minh chứng đã tồn tại ở thành tích "${dup.title}" (trùng SHA-256). Hãy xóa bản đang có hoặc xóa vĩnh viễn bản trong thùng rác.`,'DUPLICATE_EVIDENCE');
  await query('UPDATE app.achievements SET deleted_at=NULL,updated_at=SYSUTCDATETIME() WHERE id=$1 AND owner_user_id=$2',[key,req.user.userId]);
  await syncAchievementLinkedKpis(req.user.userId);
  return ok(res,achView(await ownAchievement(req.user.userId,key)));
}));
router.delete('/achievements/:id/permanent', route(async(req,res)=>{
  const key=id(req.params.id), userId=req.user.userId;
  const storageKeys=await withTransaction(async({query:read})=>{
    await one('SELECT id FROM app.achievements WHERE id=$1 AND owner_user_id=$2 AND deleted_at IS NOT NULL',[key,userId],read);
    const files=(await read('SELECT storage_key FROM app.evidence_files WHERE achievement_id=$1 AND owner_user_id=$2',[key,userId])).rows;
    await read('UPDATE app.ingestion_items SET achievement_id=NULL WHERE achievement_id=$1',[key]);
    await read('DELETE FROM app.result_evidence WHERE achievement_id=$1 AND subject_user_id=$2',[key,userId]);
    await read('DELETE FROM app.kpi_achievements WHERE achievement_id=$1 AND owner_user_id=$2',[key,userId]);
    await read('DELETE FROM app.cv_achievements WHERE achievement_id=$1 AND owner_user_id=$2',[key,userId]);
    await read('DELETE FROM app.evidence_shares WHERE owner_user_id=$2 AND evidence_file_id IN (SELECT id FROM app.evidence_files WHERE achievement_id=$1 AND owner_user_id=$2)',[key,userId]);
    await read('DELETE FROM app.evidence_files WHERE achievement_id=$1 AND owner_user_id=$2',[key,userId]);
    await read('DELETE FROM app.achievements WHERE id=$1 AND owner_user_id=$2 AND deleted_at IS NOT NULL',[key,userId]);
    await audit(read,userId,'ACHIEVEMENT_PERMANENT_DELETE','achievement',key);
    return files.map(f=>f.storage_key);
  });
  for(const storageKey of storageKeys){ await discardFile(storageKey); }
  return ok(res,{id:key,deleted:true});
}));
router.get('/achievements/:id/evidences', route(async(req,res)=>{
  const key=id(req.params.id);await ownAchievement(req.user.userId,key);
  return ok(res,(await query('SELECT * FROM app.evidence_files WHERE achievement_id=$1 AND owner_user_id=$2 AND deleted_at IS NULL ORDER BY id',[key,req.user.userId])).rows.map(fileView));
}));
router.post('/achievements/:id/evidences', upload, route(async(req,res)=>{
  const key=id(req.params.id);await ownAchievement(req.user.userId,key);
  const meta=validateFile(req.file);
  const duplicate=await findDuplicateEvidence(req.user.userId,meta.hash);
  if(duplicate) throw new ConflictError(`Tệp minh chứng đã tồn tại trong kho cá nhân ("${duplicate.title}") (trùng SHA-256).`,'DUPLICATE_EVIDENCE');
  const file=await writeFile(req.file);
  try {
    const fileId=await withTransaction(async({client,query:read})=>{
      await ownAchievement(req.user.userId,key,false,read);
      const dupTx=await findDuplicateEvidence(req.user.userId,file.hash,null,read);
      if(dupTx) throw new ConflictError(`Tệp minh chứng đã tồn tại trong kho cá nhân ("${dupTx.title}") (trùng SHA-256).`,'DUPLICATE_EVIDENCE');
      const created=await insertId(client,'evidence_files','achievement_id,owner_user_id,storage_key,original_filename,mime_type,byte_size,sha256','$1,$2,$3,$4,$5,$6,$7',[key,req.user.userId,file.key,file.name,file.mime,file.size,file.hash]);
      await read('UPDATE app.achievements SET updated_at=SYSUTCDATETIME() WHERE id=$1',[key]);return created;
    });return ok(res,fileView(await one('SELECT * FROM app.evidence_files WHERE id=$1',[fileId])),201);
  } catch(error) {await discardFile(file.key);throw error;}
}));
router.delete('/evidences/:id', route(async(req,res)=>{
  const key=id(req.params.id);await one('SELECT id FROM app.evidence_files WHERE id=$1 AND owner_user_id=$2 AND deleted_at IS NULL',[key,req.user.userId]);
  await query('UPDATE app.evidence_files SET deleted_at=SYSUTCDATETIME() WHERE id=$1 AND owner_user_id=$2',[key,req.user.userId]);return ok(res,{id:key});
}));
router.get('/evidence-files/:id/download', route(async(req,res)=>{
  const key=id(req.params.id), f=await one('SELECT f.* FROM app.evidence_files f JOIN app.achievements a ON a.id=f.achievement_id WHERE f.id=$1 AND f.deleted_at IS NULL AND a.deleted_at IS NULL',[key]);
  let allowed=Number(f.owner_user_id)===req.user.userId;
  if(!allowed){
    const shares=(await query('SELECT * FROM app.evidence_shares WHERE evidence_file_id=$1 AND revoked_at IS NULL AND valid_from<=SYSUTCDATETIME() AND (valid_to IS NULL OR valid_to>SYSUTCDATETIME())',[key])).rows;
    for(const share of shares){
      if(Number(share.recipient_user_id)===req.user.userId){allowed=true;break;}
      if(share.recipient_organization_id){
        try{await authorizeOrg(req.user.userId,share.recipient_organization_id,'ASSESSMENTS_VIEW');allowed=true;break;}catch(error){if(!(error instanceof ForbiddenError))throw error;}
        if(share.include_descendants){
          const descendants=(await query(`WITH tree AS (SELECT id FROM app.organizations WHERE id=$1 UNION ALL SELECT o.id FROM app.organizations o JOIN tree t ON o.parent_id=t.id) SELECT DISTINCT g.id FROM app.org_access_grants g JOIN tree t ON t.id=g.organization_id WHERE g.user_id=$2 AND g.permission_code='ASSESSMENTS_VIEW' AND g.valid_from<=SYSUTCDATETIME() AND (g.valid_to IS NULL OR g.valid_to>SYSUTCDATETIME()) OPTION(MAXRECURSION 32767)`,[share.recipient_organization_id,req.user.userId])).rows;if(descendants.length){allowed=true;break;}
        }
      }
    }
  }
  if(!allowed)throw new ForbiddenError('Minh chứng chưa được chia sẻ với bạn.');
  const target=filePath(f.storage_key);try{await fs.access(target);}catch{throw new NotFoundError('Tệp không còn trên kho lưu trữ.');}
  res.set('Cache-Control','no-store');return res.type(f.mime_type).download(target,f.original_filename);
}));
router.post('/evidence-files/:id/shares', route(async(req,res)=>{
  const key=id(req.params.id);await one('SELECT id FROM app.evidence_files WHERE id=$1 AND owner_user_id=$2 AND deleted_at IS NULL',[key,req.user.userId]);
  const d=body(z.object({recipientUserId:z.number().int().positive().optional(),recipientOrganizationId:z.number().int().positive().optional(),includeDescendants:z.boolean().default(false),validTo:z.string().datetime().optional()}).strict().refine(v=>Boolean(v.recipientUserId)!==Boolean(v.recipientOrganizationId)).refine(v=>!v.recipientUserId||!v.includeDescendants),req);
  const created=await insertId(null,'evidence_shares','evidence_file_id,owner_user_id,recipient_user_id,recipient_organization_id,include_descendants,valid_to','$1,$2,$3,$4,$5,$6',[key,req.user.userId,d.recipientUserId||null,d.recipientOrganizationId||null,d.includeDescendants,d.validTo||null]);return ok(res,{id:created},201);
}));
router.delete('/evidence-shares/:id',route(async(req,res)=>{
  const key=id(req.params.id);await one('SELECT id FROM app.evidence_shares WHERE id=$1 AND owner_user_id=$2',[key,req.user.userId]);await query('UPDATE app.evidence_shares SET revoked_at=SYSUTCDATETIME() WHERE id=$1 AND owner_user_id=$2',[key,req.user.userId]);return ok(res,{id:key});
}));

router.get('/cv/templates',route(async(req,res)=>{
  const customRows=(await query("SELECT code,name,renderer_key,config_schema_json FROM app.cv_templates WHERE renderer_key IN ('custom-dynamic','custom-html') AND is_active=1 AND JSON_VALUE(config_schema_json,'$.ownerUserId')=CAST($1 AS nvarchar(30)) ORDER BY id DESC",[req.user.userId])).rows;
  const customTemplates=customRows.map(r=>{
    const {ownerUserId:_ignore,...cfg}=parseJson(r.config_schema_json,{});
    if(r.renderer_key==='custom-html'){
      return {id:r.code,code:r.code,name:r.name,isCustom:true,mode:'html',config:{mode:'html',html:sanitizeAiHtml(cfg.html||''),css:sanitizeAiCss(cfg.css||'')}};
    }
    return {id:r.code,code:r.code,name:r.name,isCustom:true,mode:'standard',config:normalizeCustomTemplateConfig(cfg)};
  });
  return ok(res,[...templates,...customTemplates]);
}));
router.post('/cv/templates/analyze',avatarUpload,route(async(req,res)=>{
  const file=validateAvatarFile(req.file);
  const mode=req.body?.mode==='html'?'html':'standard';
  const result=mode==='html'
    ? await analyzeCvTemplateHtml({buffer:req.file.buffer,mimetype:file.mime})
    : await analyzeCvTemplateImage({buffer:req.file.buffer,mimetype:file.mime});
  return ok(res,result);
}));
router.post('/cv/templates',route(async(req,res)=>{
  const d=body(z.object({name:z.string().trim().min(1).max(120),mode:z.enum(['standard','html']).default('standard'),config:z.record(z.unknown())}).strict(),req);
  const code=`custom-${randomUUID().slice(0,8)}`;
  if(d.mode==='html'){
    const html=sanitizeAiHtml(d.config.html||'');
    const css=sanitizeAiCss(d.config.css||'');
    if(!html) throw new ValidationError('Nội dung HTML của mẫu không được để trống.');
    const config={mode:'html',html,css};
    const schemaJson=JSON.stringify({...config,ownerUserId:req.user.userId});
    await insertId(null,'cv_templates','code,name,renderer_key,config_schema_json','$1,$2,$3,$4',[code,d.name,'custom-html',schemaJson]);
    return ok(res,{id:code,code,name:d.name,isCustom:true,mode:'html',config},201);
  }
  const config=normalizeCustomTemplateConfig(d.config);
  const schemaJson=JSON.stringify({...config,ownerUserId:req.user.userId});
  await insertId(null,'cv_templates','code,name,renderer_key,config_schema_json','$1,$2,$3,$4',[code,d.name,'custom-dynamic',schemaJson]);
  return ok(res,{id:code,code,name:d.name,isCustom:true,mode:'standard',config},201);
}));
router.delete('/cv/templates/:code',route(async(req,res)=>{
  const code=String(req.params.code||'').trim();
  if(!/^custom-[a-f0-9-]{4,40}$/.test(code)) throw new ValidationError('Mã mẫu CV không hợp lệ.');
  await query("UPDATE app.cv_templates SET is_active=0 WHERE code=$1 AND renderer_key IN ('custom-dynamic','custom-html') AND JSON_VALUE(config_schema_json,'$.ownerUserId')=CAST($2 AS nvarchar(30))",[code,req.user.userId]);
  return ok(res,{code,deleted:true});
}));
router.get('/me/cv',route(async(req,res)=>ok(res,await cvData(req.user.userId))));
router.put('/me/cv',route(async(req,res)=>{
  const d=body(cvSchema,req), selected=[...new Set(d.selectedAchievementIds)], slug=d.slug||null;
  if(slug&&(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length<3||reservedSlugs.has(slug)))throw new ValidationError('Đường dẫn CV không hợp lệ hoặc là từ khóa hệ thống.');
  await withTransaction(async({client,query:read})=>{
    let targetCode=d.templateId;
    let template=(await read('SELECT id FROM app.cv_templates WITH(UPDLOCK,HOLDLOCK) WHERE code=$1 AND is_active=1',[targetCode])).rows[0];
    if(!template){
      if(targetCode.startsWith('custom-')){
        targetCode='olive-classic';
        template=(await read('SELECT id FROM app.cv_templates WITH(UPDLOCK,HOLDLOCK) WHERE code=$1 AND is_active=1',[targetCode])).rows[0];
      }
      if(!template) template={id:await insertId(client,'cv_templates','code,name,renderer_key','$1,$2,$1',[targetCode,templates.find(t=>t.id===targetCode)?.name||'Chuyên nghiệp Xanh rêu'])};
    }
    const existing=(await read('SELECT TOP(1) id,public_slug FROM app.cvs WITH(UPDLOCK,HOLDLOCK) WHERE owner_user_id=$1 ORDER BY id',[req.user.userId])).rows[0];
    for(const key of selected) await ownAchievement(req.user.userId,key,false,read);
    const settings=JSON.stringify({email:d.showEmail,phone:d.showPhone,birthDate:d.showBirthDate,address:d.showAddress,website:d.showWebsite,avatar:d.showAvatar}), content=JSON.stringify({headline:d.headline}), layoutConfig=JSON.stringify(d.layout||{});
    let cvId=existing?.id;
    if(existing)await read("UPDATE app.cvs SET public_slug=$2,template_id=$3,publication_status=$4,introduction=$5,content_json=$6,public_contact_settings_json=$7,template_config_json=$8,published_at=CASE WHEN $4='PUBLIC' THEN SYSUTCDATETIME() ELSE NULL END,updated_at=SYSUTCDATETIME() WHERE id=$1",[cvId,slug||existing.public_slug,template.id,d.isPublic?'PUBLIC':'PRIVATE',d.bio,content,settings,layoutConfig]);
    else cvId=await insertId(client,'cvs','owner_user_id,title,public_slug,template_id,publication_status,introduction,content_json,public_contact_settings_json,template_config_json,published_at',"$1,N'CV cá nhân',$2,$3,$4,$5,$6,$7,$8,CASE WHEN $4='PUBLIC' THEN SYSUTCDATETIME() ELSE NULL END",[req.user.userId,slug||randomUUID(),template.id,d.isPublic?'PUBLIC':'PRIVATE',d.bio,content,settings,layoutConfig]);
    await read('DELETE FROM app.cv_achievements WHERE cv_id=$1',[cvId]);
    for(let i=0;i<selected.length;i++)await read('INSERT app.cv_achievements(cv_id,achievement_id,owner_user_id,sort_order) VALUES($1,$2,$3,$4)',[cvId,selected[i],req.user.userId,i]);
    await audit(read,req.user.userId,'CV_SAVE','cv',cvId);
  });return ok(res,await cvData(req.user.userId));
}));

export default router;
