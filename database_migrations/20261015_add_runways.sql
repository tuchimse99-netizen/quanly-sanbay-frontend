USE `quanly_sanbay`;

CREATE TABLE IF NOT EXISTS `duong_bang` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_duong_bang` varchar(20) NOT NULL,
  `ten_duong_bang` varchar(100) NOT NULL,
  `trang_thai` enum('San sang','Bao tri') NOT NULL DEFAULT 'San sang',
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_duong_bang` (`ma_duong_bang`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `duong_bang` (`ma_duong_bang`, `ten_duong_bang`, `trang_thai`) VALUES
('01', 'Đường băng 01', 'San sang'),
('02', 'Đường băng 02', 'San sang');
