import { query } from '../utils/dbHelper.js';
import { notifyUserByEmail } from '../utils/mailer.js';

const DEFAULT_INTERVAL_MS = 5 * 60 * 1000;
let intervalHandle = null;
let startupTimer = null;
let running = false;

/**
 * Quét các sự kiện lịch đến mốc remind_at và mục tiêu KPI sắp đến hạn (trong vòng 24 giờ)
 * để tạo thông báo in-app (kèm deduplication_key tránh trùng lặp) và gửi email nhắc nhở.
 */
export async function runReminderSweep() {
  if (running) return { calendar: 0, kpi: 0 };
  running = true;
  let calendarCount = 0;
  let kpiCount = 0;

  try {
    const dueEvents = (await query(`
      INSERT INTO app.notifications(
        recipient_user_id, notification_type, title, body, payload_json, deduplication_key
      )
      OUTPUT INSERTED.recipient_user_id, INSERTED.title, INSERTED.body
      SELECT
        e.owner_user_id,
        'CALENDAR_REMINDER',
        CONCAT(N'Nhắc lịch: ', e.title),
        CONCAT(
          N'Sự kiện "', e.title, N'" sẽ bắt đầu vào ',
          FORMAT(DATEADD(hour, 7, e.starts_at), 'dd/MM/yyyy HH:mm'), N' (GMT+7).'
        ),
        CONCAT('{"eventId":', e.id, '}'),
        CONCAT('calendar-remind:', CONVERT(varchar(30), e.id))
      FROM app.calendar_events e
      JOIN app.users u ON u.id = e.owner_user_id AND u.account_status = 'ACTIVE'
      WHERE e.status = 'SCHEDULED'
        AND e.remind_at IS NOT NULL
        AND e.remind_at <= SYSUTCDATETIME()
        AND e.starts_at >= DATEADD(day, -1, SYSUTCDATETIME())
        AND NOT EXISTS (
          SELECT 1 FROM app.notifications n
          WHERE n.recipient_user_id = e.owner_user_id
            AND n.deduplication_key = CONCAT('calendar-remind:', CONVERT(varchar(30), e.id))
        )
    `)).rows;

    for (const row of dueEvents) {
      calendarCount++;
      notifyUserByEmail({
        userId: row.recipient_user_id,
        subject: row.title,
        text: row.body,
        path: '/me/dashboard',
      });
    }

    const dueKpis = (await query(`
      INSERT INTO app.notifications(
        recipient_user_id, notification_type, title, body, payload_json, deduplication_key
      )
      OUTPUT INSERTED.recipient_user_id, INSERTED.title, INSERTED.body
      SELECT
        g.owner_user_id,
        'KPI_DUE_REMINDER',
        CONCAT(N'KPI sắp đến hạn: ', g.title),
        CONCAT(
          N'Mục tiêu KPI "', g.title, N'" có hạn hoàn thành vào ngày ',
          CONVERT(varchar(10), g.due_date, 103), N'. Hãy kiểm tra tiến độ và cập nhật thành tích.'
        ),
        CONCAT('{"goalId":', g.id, '}'),
        CONCAT('kpi-due:', CONVERT(varchar(30), g.id))
      FROM app.kpi_goals g
      JOIN app.users u ON u.id = g.owner_user_id AND u.account_status = 'ACTIVE'
      WHERE g.deleted_at IS NULL
        AND g.status IN ('PLANNED', 'IN_PROGRESS')
        AND g.due_date IS NOT NULL
        AND g.due_date <= CAST(DATEADD(day, 1, SYSUTCDATETIME()) AS date)
        AND g.due_date >= CAST(DATEADD(day, -1, SYSUTCDATETIME()) AS date)
        AND NOT EXISTS (
          SELECT 1 FROM app.notifications n
          WHERE n.recipient_user_id = g.owner_user_id
            AND n.deduplication_key = CONCAT('kpi-due:', CONVERT(varchar(30), g.id))
        )
    `)).rows;

    for (const row of dueKpis) {
      kpiCount++;
      notifyUserByEmail({
        userId: row.recipient_user_id,
        subject: row.title,
        text: row.body,
        path: '/kpi',
      });
    }
  } catch (err) {
    console.error('[ReminderScheduler] Lỗi khi quét nhắc lịch/KPI:', err?.message || err);
  } finally {
    running = false;
  }

  return { calendar: calendarCount, kpi: kpiCount };
}

/**
 * Khởi động bộ quét nhắc lịch & hạn KPI định kỳ (mặc định mỗi 5 phút).
 */
export function startReminderScheduler(intervalMs = DEFAULT_INTERVAL_MS) {
  if (intervalHandle) return;
  startupTimer = setTimeout(() => {
    runReminderSweep();
  }, 10000);
  startupTimer.unref?.();

  intervalHandle = setInterval(() => {
    runReminderSweep();
  }, intervalMs);
  intervalHandle.unref?.();
}

/**
 * Dừng bộ quét nhắc lịch khi server tắt.
 */
export function stopReminderScheduler() {
  if (startupTimer) {
    clearTimeout(startupTimer);
    startupTimer = null;
  }
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
