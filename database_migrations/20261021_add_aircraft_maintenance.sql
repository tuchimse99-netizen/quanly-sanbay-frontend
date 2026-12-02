USE `quanly_sanbay`;

CREATE TABLE `may_bay` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_dang_ky` varchar(20) NOT NULL,
  `so_serial` varchar(40) DEFAULT NULL,
  `hang_san_xuat` varchar(80) NOT NULL,
  `dong_may_bay` varchar(80) NOT NULL,
  `hang_hang_khong` varchar(100) NOT NULL,
  `so_ghe` smallint(5) unsigned NOT NULL,
  `nam_san_xuat` year DEFAULT NULL,
  `trang_thai` enum('San sang','Dang bay','Bao duong','Sua chua','Ngung khai thac','Da thanh ly') NOT NULL DEFAULT 'San sang',
  `ghi_chu` varchar(1000) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_may_bay_ma_dang_ky` (`ma_dang_ky`),
  UNIQUE KEY `uq_may_bay_so_serial` (`so_serial`),
  KEY `idx_may_bay_trang_thai` (`trang_thai`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `lich_bao_tri` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `may_bay_id` int(11) NOT NULL,
  `loai` enum('Dinh ky','Kiem tra an toan','Sua chua phat sinh','Khac') NOT NULL DEFAULT 'Dinh ky',
  `tieu_de` varchar(150) NOT NULL,
  `mo_ta` varchar(2000) DEFAULT NULL,
  `ngay_bat_dau` datetime NOT NULL,
  `ngay_ket_thuc` datetime NOT NULL,
  `thoi_gian_bat_dau_thuc_te` datetime DEFAULT NULL,
  `thoi_gian_ket_thuc_thuc_te` datetime DEFAULT NULL,
  `trang_thai` enum('Da len lich','Dang thuc hien','Hoan thanh','Huy') NOT NULL DEFAULT 'Da len lich',
  `nguoi_tao_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_lich_bao_tri_may_bay_thoi_gian` (`may_bay_id`,`ngay_bat_dau`,`ngay_ket_thuc`),
  KEY `idx_lich_bao_tri_trang_thai` (`trang_thai`),
  CONSTRAINT `fk_lich_bao_tri_may_bay` FOREIGN KEY (`may_bay_id`) REFERENCES `may_bay` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_lich_bao_tri_tai_khoan` FOREIGN KEY (`nguoi_tao_id`) REFERENCES `taikhoan` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `chuyenbay`
  ADD COLUMN `may_bay_id` int(11) DEFAULT NULL AFTER `hang_hang_khong`,
  ADD KEY `idx_chuyenbay_may_bay_thoi_gian` (`may_bay_id`,`gio_khoihanh`,`gio_hacanh`),
  ADD CONSTRAINT `fk_chuyenbay_may_bay`
    FOREIGN KEY (`may_bay_id`)
    REFERENCES `may_bay` (`id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;
