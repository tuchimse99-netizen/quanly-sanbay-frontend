USE `quanly_sanbay`;

INSERT INTO `hang_hang_khong` (`ma_hang`, `ten_hang`, `logo`) VALUES
  ('VN', 'Vietnam Airlines', NULL),
  ('9G', 'Sun PhuQuoc Airways', NULL),
  ('VJ', 'Vietjet Air', NULL),
  ('QH', 'Bamboo Airways', NULL),
  ('VU', 'Vietravel Airlines', NULL)
ON DUPLICATE KEY UPDATE
  `ten_hang` = VALUES(`ten_hang`);

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chuyenbay' AND COLUMN_NAME = 'ma_hang') = 0,
  'ALTER TABLE `chuyenbay` ADD COLUMN `ma_hang` varchar(20) DEFAULT NULL AFTER `ma_chuyenbay`',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

INSERT INTO `hang_hang_khong` (`ma_hang`, `ten_hang`)
SELECT CASE LOWER(TRIM(f.`hang_hang_khong`))
         WHEN 'vietnam airlines' THEN 'VN'
         WHEN 'sun phuquoc airways' THEN '9G'
         WHEN 'vietjet air' THEN 'VJ'
         WHEN 'bamboo airways' THEN 'QH'
         WHEN 'vietravel airlines' THEN 'VU'
         ELSE CONCAT('LEG', UPPER(SUBSTRING(SHA2(TRIM(f.`hang_hang_khong`), 256), 1, 17)))
       END,
       TRIM(f.`hang_hang_khong`)
FROM `chuyenbay` AS f
WHERE TRIM(f.`hang_hang_khong`) <> ''
  AND NOT EXISTS (
    SELECT 1 FROM `hang_hang_khong` AS a
    WHERE LOWER(TRIM(a.`ten_hang`)) = LOWER(TRIM(f.`hang_hang_khong`))
       OR a.`ma_hang` = f.`ma_hang`
  )
GROUP BY TRIM(f.`hang_hang_khong`)
ON DUPLICATE KEY UPDATE `ma_hang` = VALUES(`ma_hang`);

UPDATE `chuyenbay` AS f
JOIN `hang_hang_khong` AS a
  ON LOWER(TRIM(f.`hang_hang_khong`)) = LOWER(TRIM(a.`ten_hang`))
SET f.`ma_hang` = a.`ma_hang`
WHERE f.`ma_hang` IS NULL
   OR NOT EXISTS (
     SELECT 1 FROM `hang_hang_khong` AS existing_airline
     WHERE existing_airline.`ma_hang` = f.`ma_hang`
   );

UPDATE `chuyenbay` AS f
LEFT JOIN `hang_hang_khong` AS a ON a.`ma_hang` = f.`ma_hang`
SET f.`ma_hang` = NULL
WHERE f.`ma_hang` IS NOT NULL AND a.`id` IS NULL;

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
