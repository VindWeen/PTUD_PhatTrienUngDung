IF COL_LENGTH('app.regulations', 'archived_at') IS NULL
BEGIN
    ALTER TABLE app.regulations ADD archived_at datetime2(3) NULL;
END
GO
