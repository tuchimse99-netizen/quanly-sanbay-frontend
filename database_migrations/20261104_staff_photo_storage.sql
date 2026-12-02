USE `quanly_sanbay`;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'nhan_su' AND COLUMN_NAME = 'anh_the') = 0,
  'ALTER TABLE `nhan_su` ADD COLUMN `anh_the` mediumtext DEFAULT NULL',
  'ALTER TABLE `nhan_su` MODIFY COLUMN `anh_the` mediumtext DEFAULT NULL'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hanhkhach' AND COLUMN_NAME = 'anh_chan_dung') = 0,
  'ALTER TABLE `hanhkhach` ADD COLUMN `anh_chan_dung` mediumtext DEFAULT NULL',
  'ALTER TABLE `hanhkhach` MODIFY COLUMN `anh_chan_dung` mediumtext DEFAULT NULL'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @migration_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hang_hang_khong' AND COLUMN_NAME = 'logo') = 0,
  'ALTER TABLE `hang_hang_khong` ADD COLUMN `logo` mediumtext DEFAULT NULL',
  'ALTER TABLE `hang_hang_khong` MODIFY COLUMN `logo` mediumtext DEFAULT NULL'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
