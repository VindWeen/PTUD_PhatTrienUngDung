-- Allow permanent deletion of soft-deleted (trashed) achievements that were referenced in completed assessment runs,
-- while still protecting completed assessment evidence snapshots from any insert, update, or deletion of active achievements.
CREATE OR ALTER TRIGGER app.TR_result_evidence_running_only ON app.result_evidence
AFTER INSERT, UPDATE, DELETE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS (
   SELECT 1
   FROM app.assessment_runs r WITH (UPDLOCK, HOLDLOCK)
   JOIN app.criterion_results cr ON cr.run_id = r.id
   JOIN inserted i ON i.criterion_result_id = cr.id
   WHERE r.status <> 'RUNNING'
 )
   THROW 51017, 'Evidence snapshots can only change while assessment is running.', 1;

 IF EXISTS (
   SELECT 1
   FROM app.assessment_runs r WITH (UPDLOCK, HOLDLOCK)
   JOIN app.criterion_results cr ON cr.run_id = r.id
   JOIN deleted d ON d.criterion_result_id = cr.id
   LEFT JOIN app.achievements a ON a.id = d.achievement_id AND a.owner_user_id = d.subject_user_id
   WHERE r.status <> 'RUNNING'
     AND (
       EXISTS (SELECT 1 FROM inserted)
       OR a.deleted_at IS NULL
     )
 )
   THROW 51017, 'Evidence snapshots can only change while assessment is running.', 1;
END;
GO
