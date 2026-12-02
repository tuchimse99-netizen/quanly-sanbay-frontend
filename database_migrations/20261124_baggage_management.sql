USE `quanly_sanbay`;

CREATE TABLE IF NOT EXISTS `hanh_ly` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_hanh_ly` varchar(20) NOT NULL,
  `ve_maybay_id` int(11) NOT NULL,
  `loai` enum('Ky gui','Xach tay') NOT NULL,
  `trong_luong` decimal(6,2) NOT NULL,
  `trang_thai` enum('Chua tiep nhan','Da tiep nhan','Da len may bay','Da giao khach','That lac') NOT NULL DEFAULT 'Chua tiep nhan',
  `ghi_chu` varchar(500) DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hanh_ly_ma` (`ma_hanh_ly`),
  KEY `idx_hanh_ly_ticket` (`ve_maybay_id`),
  KEY `idx_hanh_ly_status` (`trang_thai`),
  CONSTRAINT `fk_hanh_ly_ticket` FOREIGN KEY (`ve_maybay_id`) REFERENCES `ve_maybay` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
