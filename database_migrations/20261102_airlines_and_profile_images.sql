-- Add airline relationships and optional image paths without removing legacy data.
CREATE TABLE IF NOT EXISTS `hang_hang_khong` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_hang` varchar(20) NOT NULL,
  `ten_hang` varchar(100) NOT NULL,
  `logo` mediumtext DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chuyenbay' AND COLUMN_NAME = 'ma_hang') = 0,
  'ALTER TABLE `chuyenbay` ADD COLUMN `ma_hang` varchar(20) DEFAULT NULL AFTER `ma_chuyenbay`',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'nhan_su' AND COLUMN_NAME = 'anh_the') = 0,
  'ALTER TABLE `nhan_su` ADD COLUMN `anh_the` mediumtext DEFAULT NULL',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hanhkhach' AND COLUMN_NAME = 'anh_chan_dung') = 0,
  'ALTER TABLE `hanhkhach` ADD COLUMN `anh_chan_dung` mediumtext DEFAULT NULL',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hang_hang_khong'
     AND INDEX_NAME = 'uq_hang_hang_khong_ma_hang') = 0,
  'ALTER TABLE `hang_hang_khong` ADD UNIQUE KEY `uq_hang_hang_khong_ma_hang` (`ma_hang`)',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chuyenbay'
     AND INDEX_NAME = 'idx_chuyenbay_ma_hang') = 0,
  'ALTER TABLE `chuyenbay` ADD KEY `idx_chuyenbay_ma_hang` (`ma_hang`)',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

-- Keep a stable code for each existing carrier name so current schedules remain usable.
INSERT INTO `hang_hang_khong` (`ma_hang`, `ten_hang`)
SELECT CASE LOWER(TRIM(f.`hang_hang_khong`))
         WHEN 'vietnam airlines' THEN 'VN'
         WHEN 'vietjet air' THEN 'VJ'
         WHEN 'bamboo airways' THEN 'QH'
         ELSE CONCAT('LEG', UPPER(SUBSTRING(SHA2(TRIM(f.`hang_hang_khong`), 256), 1, 17)))
       END,
       TRIM(f.`hang_hang_khong`)
FROM `chuyenbay` AS f
WHERE TRIM(f.`hang_hang_khong`) <> ''
  AND NOT EXISTS (
    SELECT 1 FROM `hang_hang_khong` AS existing_airline
    WHERE existing_airline.`ten_hang` = TRIM(f.`hang_hang_khong`)
  )
GROUP BY TRIM(f.`hang_hang_khong`)
ON DUPLICATE KEY UPDATE `ma_hang` = VALUES(`ma_hang`);

UPDATE `hang_hang_khong` AS a
LEFT JOIN `hang_hang_khong` AS conflicting
  ON conflicting.`ma_hang` = CASE LOWER(TRIM(a.`ten_hang`))
                               WHEN 'vietnam airlines' THEN 'VN'
                               WHEN 'vietjet air' THEN 'VJ'
                               WHEN 'bamboo airways' THEN 'QH'
                             END
 AND conflicting.`id` <> a.`id`
SET a.`ma_hang` = CASE LOWER(TRIM(a.`ten_hang`))
                    WHEN 'vietnam airlines' THEN 'VN'
                    WHEN 'vietjet air' THEN 'VJ'
                    WHEN 'bamboo airways' THEN 'QH'
                  END
WHERE a.`ma_hang` LIKE 'LEG%'
  AND LOWER(TRIM(a.`ten_hang`)) IN ('vietnam airlines', 'vietjet air', 'bamboo airways')
  AND conflicting.`id` IS NULL;

UPDATE `chuyenbay` AS f
JOIN `hang_hang_khong` AS a ON a.`ten_hang` = TRIM(f.`hang_hang_khong`)
SET f.`ma_hang` = a.`ma_hang`
WHERE f.`ma_hang` IS NULL;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS
   WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'chuyenbay'
     AND CONSTRAINT_NAME = 'fk_chuyenbay_hang_hang_khong') = 0,
  'ALTER TABLE `chuyenbay` ADD CONSTRAINT `fk_chuyenbay_hang_hang_khong` FOREIGN KEY (`ma_hang`) REFERENCES `hang_hang_khong` (`ma_hang`) ON UPDATE CASCADE ON DELETE RESTRICT',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
