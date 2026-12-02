USE `quanly_sanbay`;

CREATE TABLE IF NOT EXISTS `may_bay` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_dang_ky` varchar(20) NOT NULL,
  `so_serial` varchar(40) DEFAULT NULL,
  `hang_san_xuat` varchar(80) NOT NULL,
  `dong_may_bay` varchar(80) NOT NULL,
  `hang_hang_khong` varchar(100) NOT NULL,
  `so_ghe` smallint(5) unsigned NOT NULL,
  `nam_san_xuat` year DEFAULT NULL,
  `trang_thai` enum('San sang','Bao tri','Ngung khai thac','Da thanh ly') NOT NULL DEFAULT 'San sang',
  `ghi_chu` varchar(1000) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_may_bay_ma_dang_ky` (`ma_dang_ky`),
  UNIQUE KEY `uq_may_bay_so_serial` (`so_serial`),
  KEY `idx_may_bay_trang_thai` (`trang_thai`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @aircraft_column_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chuyenbay' AND COLUMN_NAME = 'may_bay_id'
);
SET @aircraft_column_ddl = IF(
  @aircraft_column_exists = 0,
  'ALTER TABLE `chuyenbay` ADD COLUMN `may_bay_id` int(11) DEFAULT NULL AFTER `hang_hang_khong`, ADD KEY `idx_chuyenbay_may_bay_thoi_gian` (`may_bay_id`,`gio_khoihanh`,`gio_hacanh`), ADD CONSTRAINT `fk_chuyenbay_may_bay` FOREIGN KEY (`may_bay_id`) REFERENCES `may_bay` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT',
  'SELECT 1'
);
PREPARE aircraft_column_statement FROM @aircraft_column_ddl;
EXECUTE aircraft_column_statement;
DEALLOCATE PREPARE aircraft_column_statement;

CREATE TABLE IF NOT EXISTS `thanh_toan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ve_maybay_id` int(11) NOT NULL,
  `phuong_thuc` enum('Tien mat','QR mo phong') NOT NULL,
  `so_tien` decimal(12,2) NOT NULL,
  `trang_thai` enum('Da thanh toan') NOT NULL DEFAULT 'Da thanh toan',
  `ngay_thanh_toan` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_thanh_toan_ve_maybay` (`ve_maybay_id`),
  CONSTRAINT `fk_thanh_toan_ve_maybay` FOREIGN KEY (`ve_maybay_id`) REFERENCES `ve_maybay` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
