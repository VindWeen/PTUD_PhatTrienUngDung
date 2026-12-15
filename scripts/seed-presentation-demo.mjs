import { closeDB, Pool, getDbPoolConfig } from '../backend/src/config/database.js';
import { hashPassword } from '../backend/src/utils/crypto.js';
import { insertId } from '../backend/src/modules/shared.js';
import { permissions } from '../backend/src/modules/access.js';
import { recognitionAttributes, seedAwardRegulations } from './seed-regulation-awards.mjs';

const PRESERVED_EMAIL = 'vonhacphuoc@gmail.com';
const DEMO_PASSWORD = 'demo1234';

if (!process.argv.includes('--apply')) {
  console.log('Usage: node scripts/seed-presentation-demo.mjs --apply');
  process.exit(0);
}

const pool = new Pool(getDbPoolConfig());
const client = await pool.connect();
const query = (text, params = []) => client.query(text, params);

const row = (table, values) => {
  const entries = Object.entries(values).filter(([, v]) => v !== undefined);
  return insertId(
    client,
    table,
    entries.map(([k]) => k).join(','),
    entries.map((_, i) => '$' + (i + 1)).join(','),
    entries.map(([, v]) => v),
  );
};

const TRIGGER_TABLES = [
  'app.audit_events',
  'app.organization_link_history',
  'app.regulation_source_files',
  'app.regulation_versions',
  'app.criteria',
  'app.criterion_groups',
  'app.assessment_runs',
  'app.criterion_results',
  'app.result_evidence',
];

async function setTriggers(enable) {
  const verb = enable ? 'ENABLE' : 'DISABLE';
  for (const tbl of TRIGGER_TABLES) {
    await query(`${verb} TRIGGER ALL ON ${tbl}`);
  }
}

try {
  await query('BEGIN');

  const preservedRow = (await query('SELECT id, email FROM app.users WHERE LOWER(email)=LOWER($1)', [PRESERVED_EMAIL])).rows[0];
  const keepId = preservedRow ? Number(preservedRow.id) : -1;
  console.log(preservedRow ? `Preserving user: ${preservedRow.email} (id=${keepId})` : `User ${PRESERVED_EMAIL} not found; seeding fresh.`);

  await setTriggers(false);

  // 1. Clean all demo/test data while preserving PRESERVED_EMAIL's own user/profile/personal records
  const deleteTables = [
    `DELETE FROM app.notifications WHERE recipient_user_id <> $1`,
    `DELETE FROM app.calendar_events WHERE owner_user_id <> $1`,
    `DELETE FROM app.kpi_progress WHERE goal_id IN (SELECT id FROM app.kpi_goals WHERE owner_user_id <> $1)`,
    `DELETE FROM app.kpi_tasks WHERE goal_id IN (SELECT id FROM app.kpi_goals WHERE owner_user_id <> $1)`,
    `DELETE FROM app.kpi_achievements WHERE owner_user_id <> $1`,
    `DELETE FROM app.kpi_goals WHERE owner_user_id <> $1`,
    `DELETE FROM app.result_evidence WHERE subject_user_id <> $1`,
    `DELETE FROM app.criterion_results WHERE subject_user_id <> $1`,
    `DELETE FROM app.assessment_runs WHERE subject_user_id <> $1 AND initiated_by_user_id <> $1`,
    `DELETE FROM app.assessment_batches WHERE initiated_by_user_id <> $1`,
    `DELETE FROM app.cv_achievements WHERE owner_user_id <> $1`,
    `DELETE FROM app.cvs WHERE owner_user_id <> $1`,
    `DELETE FROM app.cv_templates WHERE id NOT IN (SELECT template_id FROM app.cvs WHERE owner_user_id = $1 AND template_id IS NOT NULL)`,
    `DELETE FROM app.evidence_shares WHERE owner_user_id <> $1`,
    `DELETE FROM app.ingestion_items`,
    `DELETE FROM app.ingestion_batches`,
    `DELETE FROM app.evidence_files WHERE owner_user_id <> $1`,
    `DELETE FROM app.achievements WHERE owner_user_id <> $1`,
    `DELETE FROM app.achievement_types WHERE id NOT IN (SELECT DISTINCT achievement_type_id FROM app.achievements WHERE owner_user_id = $1 AND achievement_type_id IS NOT NULL)`,
    `DELETE FROM app.regulation_shares`,
    `DELETE FROM app.regulation_adoptions`,
    `DELETE FROM app.regulation_source_files`,
    `DELETE FROM app.criteria`,
    `DELETE FROM app.criterion_groups`,
    `DELETE FROM app.regulation_versions`,
    `DELETE FROM app.regulations`,
    `DELETE FROM app.membership_invitations`,
    `DELETE FROM app.memberships`,
    `DELETE FROM app.membership_join_requests`,
    `DELETE FROM app.organization_link_requests`,
    `DELETE FROM app.organization_link_history`,
    `DELETE FROM app.org_access_grants`,
    `DELETE FROM app.audit_events WHERE actor_user_id <> $1 OR actor_user_id IS NULL`,
    `DELETE FROM app.organizations`,
    `DELETE FROM app.global_role_grants WHERE user_id <> $1`,
    `DELETE FROM app.auth_sessions WHERE user_id <> $1`,
    `DELETE FROM app.person_profiles WHERE user_id <> $1`,
    `DELETE FROM app.users WHERE id <> $1`,
  ];

  for (const sql of deleteTables) {
    if (sql.includes('$1')) await query(sql, [keepId]);
    else await query(sql);
  }

  await setTriggers(true);

  // 2. Seed users (all with password demo1234)
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const accounts = [
    ['admin', 'admin@lhu.edu.vn', 'Quản trị hệ thống', 'STAFF'],
    ['truong', 'truong@lhu.edu.vn', 'Hiệu trưởng ĐH Lạc Hồng', 'STAFF'],
    ['khoacntt', 'khoacntt@lhu.edu.vn', 'Trưởng khoa Công nghệ thông tin', 'LECTURER'],
    ['khoaai', 'khoaai@lhu.edu.vn', 'Trưởng khoa Trí tuệ nhân tạo', 'LECTURER'],
    ['khoakinhte', 'khoakinhte@lhu.edu.vn', 'Trưởng khoa Quản trị - Kinh tế Quốc tế', 'LECTURER'],
    ['khoaduoc', 'khoaduoc@lhu.edu.vn', 'Trưởng khoa Dược', 'LECTURER'],
    ['quang', 'fw62262@gmail.com', 'Tạ Trần Vinh Quang', 'LECTURER'],
    ['minhan', 'minhan@lhu.edu.vn', 'Nguyễn Minh An', 'LECTURER'],
    ['thanhbinh', 'thanhbinh@lhu.edu.vn', 'Trần Thanh Bình', 'LECTURER'],
    ['giahuy', 'giahuy@lhu.edu.vn', 'Phạm Gia Huy', 'LECTURER'],
    ['thuha', 'thuha@lhu.edu.vn', 'Võ Thu Hà', 'LECTURER'],
    ['ducnam', 'ducnam@lhu.edu.vn', 'Trần Đức Nam', 'LECTURER'],
    ['khanhvy', 'khanhvy@lhu.edu.vn', 'Lê Khánh Vy', 'LECTURER'],
    ['thanhmai', 'thanhmai@lhu.edu.vn', 'Hoàng Thanh Mai', 'LECTURER'],
    ['anhkhoa', 'anhkhoa@lhu.edu.vn', 'Vũ Anh Khoa', 'LECTURER'],
    ['doclap', 'doclap@lhu.edu.vn', 'Lê Hoài Chi', 'LECTURER'],
  ];

  const users = {};
  for (const [key, email, fullName, personType] of accounts) {
    users[key] = await row('users', { email, password_hash: passwordHash, account_status: 'ACTIVE' });
    await query('INSERT app.person_profiles(user_id,full_name,person_type) VALUES($1,$2,$3)', [users[key], fullName, personType]);
  }
  await row('global_role_grants', { user_id: users.admin, role_code: 'SYSTEM_ADMIN' });

  // 3. Seed Organization tree: Trường ĐH Lạc Hồng -> 4 Khoa
  const schoolId = await row('organizations', {
    code: 'LHU',
    name: 'Trường Đại học Lạc Hồng',
    organization_type: 'UNIVERSITY',
    parent_id: null,
    created_by_user_id: users.truong,
  });

  const faculties = {
    cntt: await row('organizations', { code: 'LHU-CNTT', name: 'Khoa Công nghệ thông tin', organization_type: 'FACULTY', parent_id: schoolId, created_by_user_id: users.truong }),
    ai: await row('organizations', { code: 'LHU-AI', name: 'Khoa Trí tuệ nhân tạo', organization_type: 'FACULTY', parent_id: schoolId, created_by_user_id: users.truong }),
    kinhte: await row('organizations', { code: 'LHU-KTQT', name: 'Khoa Quản trị - Kinh tế Quốc tế', organization_type: 'FACULTY', parent_id: schoolId, created_by_user_id: users.truong }),
    duoc: await row('organizations', { code: 'LHU-DUOC', name: 'Khoa Dược', organization_type: 'FACULTY', parent_id: schoolId, created_by_user_id: users.truong }),
  };

  // Grants for School Manager (with descendants) and 4 Faculty Managers
  for (const [orgId, userId, includeDescendants] of [
    [schoolId, users.truong, true],
    [faculties.cntt, users.khoacntt, false],
    [faculties.ai, users.khoaai, false],
    [faculties.kinhte, users.khoakinhte, false],
    [faculties.duoc, users.khoaduoc, false],
  ]) {
    for (const permission_code of permissions) {
      await row('org_access_grants', {
        organization_id: orgId,
        user_id: userId,
        permission_code,
        include_descendants: includeDescendants,
        granted_by_user_id: users.admin,
      });
    }
  }

  // Memberships
  const memberships = [
    [faculties.cntt, users.quang, users.khoacntt, 'Giảng viên'],
    [faculties.cntt, users.minhan, users.khoacntt, 'Giảng viên'],
    [faculties.cntt, users.thanhbinh, users.khoacntt, 'Giảng viên'],
    [faculties.ai, users.giahuy, users.khoaai, 'Giảng viên'],
    [faculties.ai, users.thuha, users.khoaai, 'Giảng viên'],
    [faculties.kinhte, users.ducnam, users.khoakinhte, 'Giảng viên'],
    [faculties.kinhte, users.khanhvy, users.khoakinhte, 'Giảng viên'],
    [faculties.duoc, users.thanhmai, users.khoaduoc, 'Giảng viên'],
    [faculties.duoc, users.anhkhoa, users.khoaduoc, 'Giảng viên'],
  ];

  for (const [orgId, userId, approverId, title] of memberships) {
    const reqId = await row('membership_join_requests', { organization_id: orgId, user_id: userId });
    await query("UPDATE app.membership_join_requests SET status='ACCEPTED', responded_at=SYSUTCDATETIME(), responded_by_user_id=$2 WHERE id=$1", [reqId, approverId]);
    await row('memberships', { organization_id: orgId, user_id: userId, join_request_id: reqId, title });
  }

  // 4. Seed 12 Achievement Types (8 core TDKT + 4 general to avoid "Chưa phân loại")
  const typeDefs = [
    ['DEMO-TDKT-lao-dong-tien-tien', 'Lao động tiên tiến', {}],
    ['DEMO-TDKT-xuat-sac', 'Đánh giá nhiệm vụ', {}],
    ['DEMO-TDKT-sang-kien', 'Sáng kiến', recognitionAttributes],
    ['DEMO-TDKT-nghiem-thu', 'Nghiệm thu đề tài', recognitionAttributes],
    ['DEMO-TDKT-ap-dung', 'Xác nhận áp dụng', {}],
    ['DEMO-TDKT-cstd', 'Chiến sĩ thi đua', {}],
    ['DEMO-TDKT-cong-bo', 'Công bố khoa học', {}],
    ['GIAI_SV_NCKH', 'Giải thưởng Sinh viên NCKH', {}],
    ['KHEN_THUONG_BANG_KHEN', 'Bằng khen / Giấy khen', {}],
    ['HOAT_DONG_CONG_DONG', 'Hoạt động cộng đồng & Tình nguyện', {}],
    ['CHUNG_CHI_NGOAI_NGU_TIN_HOC', 'Chứng chỉ Ngoại ngữ & Tin học', {}],
    ['GIANG_DAY_HUONG_DAN', 'Giảng dạy & Hướng dẫn sinh viên', {}],
  ];

  const types = {};
  for (const [code, name, props] of typeDefs) {
    const existing = (await query('SELECT id FROM app.achievement_types WHERE code=$1', [code])).rows[0];
    if (existing) {
      types[code] = existing.id;
    } else {
      types[code] = await row('achievement_types', {
        code,
        name,
        attribute_schema_json: JSON.stringify({ type: 'object', properties: props }),
        is_active: true,
      });
    }
  }

  // 5. Seed 3 Official University Award Regulations (QC-CSTDCS-2026, QC-CSTDBT-2026, QC-BKBT-2026)
  await seedAwardRegulations({ query, row, owner: users.truong, organization: schoolId });

  // 6. Seed diverse achievements for secondary members (for realistic Org Scan: Đạt / Gần đạt / Chưa đạt)
  // Note: fw62262@gmail.com intentionally starts with 0 achievements for fresh live demo & benchmarking.
  const addAch = (userKey, typeCode, title, achievedAt, issuer, attributes = {}) =>
    row('achievements', {
      owner_user_id: users[userKey],
      achievement_type_id: types[typeCode],
      title,
      achieved_at: achievedAt,
      issuer,
      attributes_json: JSON.stringify(attributes),
    });

  // CNTT: minhan (Đạt 100% CSTDCS)
  await addAch('minhan', 'DEMO-TDKT-xuat-sac', 'Hoàn thành xuất sắc nhiệm vụ năm học 2025-2026', '2026-06-20', 'Trường Đại học Lạc Hồng', { kind: 'xuat-sac', academic_year: '2025-2026' });
  await addAch('minhan', 'DEMO-TDKT-lao-dong-tien-tien', 'Danh hiệu Lao động tiên tiến năm 2026', '2026-06-25', 'Trường Đại học Lạc Hồng', { kind: 'lao-dong-tien-tien' });
  await addAch('minhan', 'DEMO-TDKT-sang-kien', 'Sáng kiến ứng dụng AI chấm bài thực hành lập trình', '2026-05-15', 'Trường Đại học Lạc Hồng', { kind: 'sang-kien', recognition_scope: 'BASE', has_recognition_doc: true });
  await addAch('minhan', 'DEMO-TDKT-cstd', 'Chiến sĩ thi đua cơ sở năm 2025', '2025-07-10', 'Trường Đại học Lạc Hồng', { kind: 'cstd' });

  // CNTT: thanhbinh (Gần đạt — có LĐTT nhưng thiếu sáng kiến có văn bản công nhận)
  await addAch('thanhbinh', 'DEMO-TDKT-lao-dong-tien-tien', 'Danh hiệu Lao động tiên tiến năm 2026', '2026-06-25', 'Trường Đại học Lạc Hồng', { kind: 'lao-dong-tien-tien' });
  await addAch('thanhbinh', 'DEMO-TDKT-cong-bo', 'Bài báo hội nghị công nghệ thông tin quốc gia', '2026-04-12', 'Hội Tin học Việt Nam', { kind: 'cong-bo' });

  // AI: giahuy (Đạt 100% CSTDCS via LĐTT + đề tài KH&CN Chủ nhiệm)
  await addAch('giahuy', 'DEMO-TDKT-lao-dong-tien-tien', 'Danh hiệu Lao động tiên tiến năm 2026', '2026-06-25', 'Trường Đại học Lạc Hồng', { kind: 'lao-dong-tien-tien' });
  await addAch('giahuy', 'DEMO-TDKT-nghiem-thu', 'Nghiệm thu đề tài KH&CN cấp Tỉnh về Thị giác máy tính', '2026-05-28', 'Sở KH&CN tỉnh Đồng Nai', { kind: 'nghiem-thu', role: 'CHU_NHIEM', recognition_scope: 'PROVINCE', has_recognition_doc: true });
  await addAch('giahuy', 'DEMO-TDKT-cstd', 'Chiến sĩ thi đua cơ sở năm 2024', '2024-07-05', 'Trường Đại học Lạc Hồng', { kind: 'cstd' });
  await addAch('giahuy', 'DEMO-TDKT-cstd', 'Chiến sĩ thi đua cơ sở năm 2025', '2025-07-08', 'Trường Đại học Lạc Hồng', { kind: 'cstd' });

  // AI: thuha (Chưa đạt — chỉ mới có công bố & hướng dẫn)
  await addAch('thuha', 'DEMO-TDKT-cong-bo', 'Bài báo khoa học về Học sâu trong Y tế', '2026-03-18', 'Tạp chí Khoa học LHU', { kind: 'cong-bo' });
  await addAch('thuha', 'GIANG_DAY_HUONG_DAN', 'Hướng dẫn nhóm sinh viên đạt giải NCKH cấp Khoa', '2026-05-05', 'Khoa Trí tuệ nhân tạo', {});

  // Kinh tế: ducnam (Gần đạt — có LĐTT)
  await addAch('ducnam', 'DEMO-TDKT-lao-dong-tien-tien', 'Danh hiệu Lao động tiên tiến năm 2026', '2026-06-25', 'Trường Đại học Lạc Hồng', { kind: 'lao-dong-tien-tien' });
  await addAch('ducnam', 'HOAT_DONG_CONG_DONG', 'Giấy khen đóng góp công tác kết nối doanh nghiệp', '2026-04-22', 'Trường Đại học Lạc Hồng', {});

  // Kinh tế: khanhvy (Chưa đạt)
  await addAch('khanhvy', 'DEMO-TDKT-cong-bo', 'Bài báo tạp chí Kinh tế & Phát triển', '2026-02-20', 'Tạp chí Kinh tế', { kind: 'cong-bo' });
  await addAch('khanhvy', 'CHUNG_CHI_NGOAI_NGU_TIN_HOC', 'Chứng chỉ IELTS 7.0', '2025-11-10', 'IDP Education', {});

  // Dược: thanhmai (Đạt 100% CSTDCS)
  await addAch('thanhmai', 'DEMO-TDKT-xuat-sac', 'Hoàn thành xuất sắc nhiệm vụ năm học 2025-2026', '2026-06-20', 'Trường Đại học Lạc Hồng', { kind: 'xuat-sac' });
  await addAch('thanhmai', 'DEMO-TDKT-lao-dong-tien-tien', 'Danh hiệu Lao động tiên tiến năm 2026', '2026-06-25', 'Trường Đại học Lạc Hồng', { kind: 'lao-dong-tien-tien' });
  await addAch('thanhmai', 'DEMO-TDKT-sang-kien', 'Sáng kiến tối ưu quy trình kiểm nghiệm dược liệu', '2026-05-10', 'Trường Đại học Lạc Hồng', { kind: 'sang-kien', recognition_scope: 'PROVINCE', has_recognition_doc: true });

  // Dược: anhkhoa (Gần đạt)
  await addAch('anhkhoa', 'DEMO-TDKT-lao-dong-tien-tien', 'Danh hiệu Lao động tiên tiến năm 2026', '2026-06-25', 'Trường Đại học Lạc Hồng', { kind: 'lao-dong-tien-tien' });
  await addAch('anhkhoa', 'KHEN_THUONG_BANG_KHEN', 'Giấy khen phong trào hiến máu nhân đạo', '2026-03-26', 'Hội Chữ thập đỏ tỉnh Đồng Nai', {});

  // Độc lập: doclap
  await addAch('doclap', 'DEMO-TDKT-cong-bo', 'Bài báo khoa học độc lập năm 2026', '2026-04-01', 'Tạp chí Khoa học', { kind: 'cong-bo' });

  await query('COMMIT');
  console.log('Seed presentation demo completed successfully!');
} catch (err) {
  await query('ROLLBACK').catch(() => {});
  await setTriggers(true).catch(() => {});
  console.error('Seed failed:', err);
  process.exitCode = 1;
} finally {
  await client.release();
  await pool.end();
  await closeDB();
}
