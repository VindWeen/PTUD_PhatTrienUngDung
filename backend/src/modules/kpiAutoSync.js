import { query, withTransaction } from '../utils/dbHelper.js';
import { insertId, parseJson } from './shared.js';
import { evaluateRule } from './intelligenceEvaluator.js';
import { notifyUserByEmail } from '../utils/mailer.js';

/**
 * Tự động đồng bộ tiến độ các mục tiêu KPI được tạo từ tiêu chí còn thiếu (source_result_id)
 * mỗi khi người dùng thêm, sửa, xóa hoặc khôi phục thành tích.
 * Khi mục tiêu vừa chạm mốc 100%, gửi thông báo nhắc người dùng đi đối chiếu lại danh hiệu.
 */
export async function syncAchievementLinkedKpis(userId, dbClient = null) {
  const runSync = async ({ query: db, client }) => {
    const goals = (await db(`
      SELECT g.id, g.title, g.target_value, g.status, g.progress_source, g.source_result_id,
             cr.actual_value AS baseline_actual, cr.criterion_snapshot_json,
             ar.evaluation_date, ar.regulation_version_id
      FROM app.kpi_goals g
      JOIN app.criterion_results cr ON cr.id = g.source_result_id AND cr.subject_user_id = g.owner_user_id
      JOIN app.assessment_runs ar ON ar.id = cr.run_id
      WHERE g.owner_user_id = $1 AND g.deleted_at IS NULL AND g.status <> 'CANCELLED' AND g.source_result_id IS NOT NULL
    `, [userId])).rows;

    if (!goals.length) return [];

    const achievements = (await db(`
      SELECT id, title, achieved_at, issuer, level_code, achievement_type_id, attributes_json
      FROM app.achievements
      WHERE owner_user_id = $1 AND deleted_at IS NULL
    `, [userId])).rows.map((a) => ({
      ...a,
      attributes: parseJson(a.attributes_json),
    }));

    const updated = [];
    for (const goal of goals) {
      const criterion = parseJson(goal.criterion_snapshot_json);
      if (!criterion?.rule) continue;

      const evalDate = String(goal.evaluation_date || new Date().toISOString()).slice(0, 10);
      const outcome = evaluateRule(criterion.rule, achievements, evalDate);
      const baseline = Number(goal.baseline_actual ?? 0);
      const newActual = Number(outcome.actual ?? 0);
      const currentValue = Math.max(0, Math.round((newActual - baseline) * 10000) / 10000);
      const targetValue = Number(goal.target_value || 1);

      const latestProgress = (await db(
        'SELECT TOP(1) current_value FROM app.kpi_progress WHERE goal_id = $1 ORDER BY recorded_at DESC, id DESC',
        [goal.id],
      )).rows[0];
      const prevValue = latestProgress ? Number(latestProgress.current_value) : null;

      if (prevValue === null || Math.abs(prevValue - currentValue) > 0.0001) {
        await insertId(
          client,
          'kpi_progress',
          'goal_id,owner_user_id,current_value,note',
          '$1,$2,$3,$4',
          [goal.id, userId, currentValue, 'Tự động cập nhật từ kho thành tích'],
        );
      }

      let nextStatus = goal.status;
      if (currentValue >= targetValue) {
        nextStatus = 'COMPLETED';
      } else if (goal.status === 'COMPLETED') {
        nextStatus = 'IN_PROGRESS';
      } else if (currentValue > 0 && goal.status === 'PLANNED') {
        nextStatus = 'IN_PROGRESS';
      }

      if (nextStatus !== goal.status) {
        await db(
          'UPDATE app.kpi_goals SET status = $3, updated_at = SYSUTCDATETIME() WHERE id = $1 AND owner_user_id = $2',
          [goal.id, userId, nextStatus],
        );
      }

      if (nextStatus === 'COMPLETED' && goal.status !== 'COMPLETED') {
        const title = 'Mục tiêu KPI đã đạt 100% — Hãy đối chiếu lại danh hiệu';
        const body = `Bạn đã bổ sung đủ thành tích cho mục tiêu "${goal.title}". Hãy vào trang Đối chiếu quy chế để kiểm tra lại và xuất hồ sơ minh chứng (.zip).`;
        await db(
          `INSERT INTO app.notifications(recipient_user_id, notification_type, title, body, payload_json)
           VALUES($1, 'KPI_READY_FOR_RECHECK', $2, $3, $4)`,
          [
            userId,
            title,
            body,
            JSON.stringify({ goalId: goal.id, regulationVersionId: goal.regulation_version_id }),
          ],
        );
        notifyUserByEmail({
          userId,
          subject: title,
          text: body,
          path: '/me/ai-forecast',
        });
      }

      updated.push({ goalId: goal.id, currentValue, status: nextStatus });
    }
    return updated;
  };

  if (dbClient) return runSync(dbClient);
  return withTransaction(runSync);
}
