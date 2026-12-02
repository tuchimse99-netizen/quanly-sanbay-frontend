USE `quanly_sanbay`;

CREATE TABLE IF NOT EXISTS `yeu_cau_dat_ve` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_yeu_cau` varchar(20) NOT NULL,
  `ma_chuyenbay` varchar(50) NOT NULL,
  `ho_ten` varchar(100) NOT NULL,
  `cccd_passport` varchar(30) NOT NULL,
  `quoc_tich` varchar(80) NOT NULL DEFAULT 'Việt Nam',
  `so_dien_thoai` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `hang_ve` enum('Pho thong','Pho thong dac biet','Thuong gia') NOT NULL DEFAULT 'Pho thong',
  `ghe_uu_tien` varchar(10) DEFAULT NULL,
  `trang_thai` enum('Cho xac nhan','Da xac nhan','Tu choi') NOT NULL DEFAULT 'Cho xac nhan',
  `ve_maybay_id` int(11) DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_yeu_cau_dat_ve_ma` (`ma_yeu_cau`),
  UNIQUE KEY `uq_yeu_cau_dat_ve_ticket` (`ve_maybay_id`),
  KEY `idx_yeu_cau_dat_ve_status_date` (`trang_thai`, `ngay_tao`),
  KEY `idx_yeu_cau_dat_ve_flight` (`ma_chuyenbay`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
