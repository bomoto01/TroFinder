package com.trofinder.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@Order(1)
@RequiredArgsConstructor
@Slf4j
public class SchemaInitializer implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        try {
            // 1. Create community_posts table if not exists
            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS community_posts (
                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    author_id BIGINT NOT NULL,
                    post_type VARCHAR(30) NOT NULL DEFAULT 'ROOMMATE',
                    title VARCHAR(255) NOT NULL,
                    content TEXT NOT NULL,
                    budget DECIMAL(12, 2) NULL,
                    area_location VARCHAR(255) NULL,
                    preferred_gender VARCHAR(30) NULL DEFAULT 'ALL',
                    contact_phone VARCHAR(30) NULL,
                    image_urls TEXT NULL,
                    evidence_messages TEXT NULL,
                    reported_user_id BIGINT NULL,
                    report_id BIGINT NULL,
                    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    CONSTRAINT fk_community_author FOREIGN KEY (author_id) REFERENCES users(id),
                    CONSTRAINT fk_community_reported_user FOREIGN KEY (reported_user_id) REFERENCES users(id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            """);

            // 2. Alter reports table safely to support landlord evidence & direct landlord reports
            addColumnIfNotExists("reports", "reported_user_id", "BIGINT NULL");
            addColumnIfNotExists("reports", "evidence_images", "TEXT NULL");
            addColumnIfNotExists("reports", "evidence_messages", "TEXT NULL");

            // Make reports.room_id nullable if it is currently NOT NULL
            Integer nullableCheck = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = 'reports'
                  AND COLUMN_NAME = 'room_id'
                  AND IS_NULLABLE = 'NO'
            """, Integer.class);
            if (nullableCheck != null && nullableCheck > 0) {
                jdbcTemplate.execute("ALTER TABLE reports MODIFY COLUMN room_id BIGINT NULL");
            }

            // Ensure reports.reason is VARCHAR(50) so new enum values never fail
            jdbcTemplate.execute("ALTER TABLE reports MODIFY COLUMN reason VARCHAR(50) NOT NULL");

            log.info("SchemaInitializer completed successfully.");
        } catch (Exception e) {
            log.warn("SchemaInitializer warning: {}", e.getMessage());
        }
    }

    private void addColumnIfNotExists(String tableName, String columnName, String columnDef) {
        Integer count = jdbcTemplate.queryForObject("""
            SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = ?
              AND COLUMN_NAME = ?
        """, Integer.class, tableName, columnName);
        if (count == null || count == 0) {
            jdbcTemplate.execute("ALTER TABLE " + tableName + " ADD COLUMN " + columnName + " " + columnDef);
            log.info("Added column {}.{}", tableName, columnName);
        }
    }
}
