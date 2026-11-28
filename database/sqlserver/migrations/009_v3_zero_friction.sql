-- 009_v3_zero_friction.sql
-- Mở rộng tối thiểu trên nền V2 cho luồng Zero-Friction V3:
-- 1. Nhãn nguồn gốc AI trên app.achievements
-- 2. Nhóm danh hiệu & cờ AI trích xuất trên app.regulation_versions
-- 3. Hàng đợi xử lý hàng loạt app.ingestion_batches và app.ingestion_items

IF COL_LENGTH('app.achievements', 'ai_origin') IS NULL
BEGIN
    ALTER TABLE app.achievements
        ADD ai_origin bit NOT NULL CONSTRAINT DF_achievement_ai_origin DEFAULT 0;
END
GO

IF COL_LENGTH('app.achievements', 'ai_confidence') IS NULL
BEGIN
    ALTER TABLE app.achievements
        ADD ai_confidence nvarchar(16) NULL,
        CONSTRAINT CK_achievement_ai_confidence CHECK (ai_confidence IS NULL OR ai_confidence IN ('HIGH', 'MEDIUM', 'LOW'));
END
GO

IF COL_LENGTH('app.achievements', 'ai_reviewed_at') IS NULL
BEGIN
    ALTER TABLE app.achievements
        ADD ai_reviewed_at datetime2(3) NULL;
END
GO

IF COL_LENGTH('app.regulation_versions', 'award_group_code') IS NULL
BEGIN
    ALTER TABLE app.regulation_versions
        ADD award_group_code nvarchar(80) NULL;
END
GO

IF COL_LENGTH('app.regulation_versions', 'award_title') IS NULL
BEGIN
    ALTER TABLE app.regulation_versions
        ADD award_title nvarchar(300) NULL;
END
GO

IF COL_LENGTH('app.regulation_versions', 'ai_extracted') IS NULL
BEGIN
    ALTER TABLE app.regulation_versions
        ADD ai_extracted bit NOT NULL CONSTRAINT DF_reg_version_ai_extracted DEFAULT 0;
END
GO

IF OBJECT_ID('app.ingestion_batches', 'U') IS NULL
BEGIN
    CREATE TABLE app.ingestion_batches (
        id bigint IDENTITY NOT NULL CONSTRAINT PK_ingestion_batches PRIMARY KEY,
        user_id bigint NOT NULL,
        batch_type varchar(24) NOT NULL,
        total_files int NOT NULL CONSTRAINT DF_ingest_batch_total DEFAULT 0,
        processed_files int NOT NULL CONSTRAINT DF_ingest_batch_processed DEFAULT 0,
        succeeded_files int NOT NULL CONSTRAINT DF_ingest_batch_succeeded DEFAULT 0,
        failed_files int NOT NULL CONSTRAINT DF_ingest_batch_failed DEFAULT 0,
        status varchar(24) NOT NULL CONSTRAINT DF_ingest_batch_status DEFAULT 'QUEUED',
        created_at datetime2(3) NOT NULL CONSTRAINT DF_ingest_batch_created DEFAULT SYSUTCDATETIME(),
        completed_at datetime2(3) NULL,
        CONSTRAINT FK_ingest_batch_user FOREIGN KEY (user_id) REFERENCES app.users(id),
        CONSTRAINT CK_ingest_batch_type CHECK (batch_type IN ('EVIDENCE_BATCH', 'REGULATION_INGEST')),
        CONSTRAINT CK_ingest_batch_status CHECK (status IN ('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL_FAILED', 'FAILED'))
    );
    CREATE INDEX IX_ingestion_batches_user_created ON app.ingestion_batches(user_id, created_at DESC);
END
GO

IF OBJECT_ID('app.ingestion_items', 'U') IS NULL
BEGIN
    CREATE TABLE app.ingestion_items (
        id bigint IDENTITY NOT NULL CONSTRAINT PK_ingestion_items PRIMARY KEY,
        batch_id bigint NOT NULL,
        original_filename nvarchar(260) NOT NULL,
        mime_type nvarchar(120) NOT NULL,
        file_sha256 binary(32) NULL,
        storage_key nvarchar(600) NULL,
        status varchar(24) NOT NULL CONSTRAINT DF_ingest_item_status DEFAULT 'PENDING',
        achievement_id bigint NULL,
        error_reason nvarchar(500) NULL,
        raw_ai_json nvarchar(max) NULL,
        created_at datetime2(3) NOT NULL CONSTRAINT DF_ingest_item_created DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_ingest_item_batch FOREIGN KEY (batch_id) REFERENCES app.ingestion_batches(id),
        CONSTRAINT FK_ingest_item_achievement FOREIGN KEY (achievement_id) REFERENCES app.achievements(id),
        CONSTRAINT CK_ingest_item_status CHECK (status IN ('PENDING', 'SKIPPED_DUPLICATE', 'SUCCEEDED', 'NEEDS_MANUAL'))
    );
    CREATE INDEX IX_ingestion_items_batch ON app.ingestion_items(batch_id, id);
END
GO
