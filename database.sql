-- phpMyAdmin SQL Dump
-- Phiên bản hệ thống Quản lý Sân bay (Airport Management System)
-- Thiết lập chuẩn kết nối cho PHP OOP & React Frontend

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Cơ sở dữ liệu: `quanly_sanbay`
--
CREATE DATABASE IF NOT EXISTS `quanly_sanbay` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `quanly_sanbay`;

-- --------------------------------------------------------

--
-- 1. Cấu trúc bảng cho module Tài khoản / Người dùng (`taikhoan`)
--
CREATE TABLE `taikhoan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `fullname` varchar(100) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `role` enum('admin','staff') DEFAULT 'staff',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- 2. Cấu trúc bảng cho module Hạ tầng - Cổng sân bay (`cong_sanbay`)
--
CREATE TABLE `cong_sanbay` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_cong` varchar(20) NOT NULL,
  `ten_cong` varchar(100) NOT NULL,
  `trang_thai` varchar(50) DEFAULT 'San sang',
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_cong` (`ma_cong`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `cong_sanbay` (`id`, `ma_cong`, `ten_cong`, `trang_thai`) VALUES
(1, 'G01', 'Cổng số 1 - Khu Nội Địa', 'San sang'),
(2, 'G02', 'Cổng số 2 - Khu Quốc Tế', 'Dang su dung'),
(3, 'G03', 'Cổng số 3 - Khu VIP', 'Bao tri'),
(4, 'G04', 'Cổng số 4 - Khu Chờ', 'San sang');

-- --------------------------------------------------------

--
-- 2.1. Cấu trúc bảng cho module Đường băng (`duong_bang`)
--
CREATE TABLE `duong_bang` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_duong_bang` varchar(20) NOT NULL,
  `ten_duong_bang` varchar(100) NOT NULL,
  `trang_thai` enum('San sang','Bao tri') NOT NULL DEFAULT 'San sang',
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_duong_bang` (`ma_duong_bang`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `duong_bang` (`id`, `ma_duong_bang`, `ten_duong_bang`, `trang_thai`) VALUES
(1, '01', 'Đường băng 01', 'San sang'),
(2, '02', 'Đường băng 02', 'San sang');

-- --------------------------------------------------------

--
-- 2.2. Quản lý máy bay (`may_bay`)
--
CREATE TABLE `may_bay` (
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

-- --------------------------------------------------------

-- --------------------------------------------------------

-- 2.3. Danh mục hãng hàng không
--
CREATE TABLE `hang_hang_khong` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_hang` varchar(20) NOT NULL,
  `ten_hang` varchar(100) NOT NULL,
  `logo` mediumtext DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hang_hang_khong_ma_hang` (`ma_hang`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `hang_hang_khong` (`ma_hang`, `ten_hang`, `logo`) VALUES
('VN', 'Vietnam Airlines', NULL),
('9G', 'Sun PhuQuoc Airways', NULL),
('VJ', 'Vietjet Air', NULL),
('QH', 'Bamboo Airways', NULL),
('VU', 'Vietravel Airlines', NULL);

-- --------------------------------------------------------

--
-- 3. Cấu trúc bảng cho module Quản lý Chuyến bay (`chuyenbay`)
--
CREATE TABLE `chuyenbay` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_chuyenbay` varchar(50) NOT NULL,
  `ma_hang` varchar(20) DEFAULT NULL,
  `hang_hang_khong` varchar(100) NOT NULL,
  `may_bay_id` int(11) DEFAULT NULL,
  `diem_di` varchar(100) NOT NULL,
  `diem_den` varchar(100) NOT NULL,
  `gio_khoihanh` datetime NOT NULL,
  `gio_hacanh` datetime NOT NULL,
  `ma_cong` varchar(20) DEFAULT NULL,
  `ma_duong_bang` varchar(20) DEFAULT NULL,
  `trang_thai` varchar(50) DEFAULT 'Dung gio',
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_chuyenbay` (`ma_chuyenbay`),
  KEY `idx_chuyenbay_ma_hang` (`ma_hang`),
  KEY `idx_chuyenbay_may_bay_thoi_gian` (`may_bay_id`,`gio_khoihanh`,`gio_hacanh`),
  KEY `idx_chuyenbay_ma_duong_bang` (`ma_duong_bang`),
  CONSTRAINT `fk_chuyenbay_may_bay` FOREIGN KEY (`may_bay_id`) REFERENCES `may_bay` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_chuyenbay_hang_hang_khong` FOREIGN KEY (`ma_hang`) REFERENCES `hang_hang_khong` (`ma_hang`) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_chuyenbay_duong_bang` FOREIGN KEY (`ma_duong_bang`) REFERENCES `duong_bang` (`ma_duong_bang`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `chuyenbay` (`id`, `ma_chuyenbay`, `ma_hang`, `hang_hang_khong`, `may_bay_id`, `diem_di`, `diem_den`, `gio_khoihanh`, `gio_hacanh`, `ma_cong`, `ma_duong_bang`, `trang_thai`) VALUES
(1, 'VN123', 'VN', 'Vietnam Airlines', NULL, 'Hà Nội (HAN)', 'TP.HCM (SGN)', '2026-10-15 08:00:00', '2026-10-15 10:15:00', 'G01', '01', 'Dung gio'),
(2, 'VJ456', 'VJ', 'VietJet Air', NULL, 'Hà Nội (HAN)', 'Đà Nẵng (DAD)', '2026-10-15 09:30:00', '2026-10-15 10:50:00', 'G02', '02', 'Hoan'),
(3, 'QH789', 'QH', 'Bamboo Airways', NULL, 'Hà Nội (HAN)', 'Phú Quốc (PQC)', '2026-10-15 12:00:00', '2026-10-15 14:10:00', 'G04', '01', 'Dung gio');

-- --------------------------------------------------------

--
-- 4. Cấu trúc bảng cho module Hành khách (`hanhkhach`)
--
CREATE TABLE `hanhkhach` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_hk` varchar(20) NOT NULL,
  `ho_ten` varchar(100) NOT NULL,
  `cccd_passport` varchar(30) NOT NULL,
  `quoc_tich` varchar(80) DEFAULT NULL,
  `so_dien_thoai` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `ngay_sinh` date DEFAULT NULL,
  `gioi_tinh` enum('Nam','Nu','Khac') DEFAULT NULL,
  `loai_giay_to` enum('CCCD','Passport') DEFAULT NULL,
  `trang_thai` enum('Active','Inactive') NOT NULL DEFAULT 'Active',
  `anh_chan_dung` mediumtext DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_hk` (`ma_hk`),
  UNIQUE KEY `cccd_passport` (`cccd_passport`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `hanhkhach` (`id`, `ma_hk`, `ho_ten`, `cccd_passport`, `quoc_tich`, `so_dien_thoai`, `email`, `trang_thai`) VALUES
(1, 'HK01', 'Nguyễn Tuấn Tú', '001206001234', 'Việt Nam', '0999999999', 'tutrimse@gmail.com', 'Active'),
(2, 'HK02', 'Trần Văn Nam', '001206005678', 'Việt Nam', '0988888888', 'namtv@gmail.com', 'Active');

-- --------------------------------------------------------

--
-- 5. Cấu trúc bảng cho module Vé máy bay (`ve_maybay`)
--
CREATE TABLE `ve_maybay` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_ve` varchar(20) NOT NULL,
  `ma_chuyenbay` varchar(50) NOT NULL,
  `ma_hk` varchar(20) NOT NULL,
  `hang_ve` enum('Pho thong','Pho thong dac biet','Thuong gia') NOT NULL DEFAULT 'Pho thong',
  `so_ghe` varchar(10) NOT NULL,
  `gia_ve` decimal(12,2) NOT NULL,
  `ma_dat_cho` varchar(10) NOT NULL,
  `ngay_dat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `trang_thai` enum('Da dat','Da check-in','Da huy') DEFAULT 'Da dat',
  `gio_checkin` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_ve` (`ma_ve`),
  KEY `idx_ve_maybay_ma_dat_cho` (`ma_dat_cho`),
  KEY `idx_ve_maybay_ma_hk` (`ma_hk`),
  KEY `idx_ve_maybay_ma_chuyenbay` (`ma_chuyenbay`),
  CONSTRAINT `fk_ve_maybay_hanhkhach` FOREIGN KEY (`ma_hk`) REFERENCES `hanhkhach` (`ma_hk`) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_ve_maybay_chuyenbay` FOREIGN KEY (`ma_chuyenbay`) REFERENCES `chuyenbay` (`ma_chuyenbay`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
--
-- Quản lý hành lý, mỗi kiện liên kết trực tiếp với một vé
--
CREATE TABLE `hanh_ly` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_hanh_ly` varchar(20) NOT NULL,
  `ve_maybay_id` int(11) NOT NULL,
  `loai` enum('Ky gui','Xach tay') NOT NULL,
  `trong_luong` decimal(6,2) NOT NULL,
  `trang_thai` enum('Chua tiep nhan','Da tiep nhan','Da len may bay','Da hoan thanh chuyen bay','That lac') NOT NULL DEFAULT 'Chua tiep nhan',
  `ghi_chu` varchar(500) DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hanh_ly_ma` (`ma_hanh_ly`),
  KEY `idx_hanh_ly_ticket` (`ve_maybay_id`),
  KEY `idx_hanh_ly_status` (`trang_thai`),
  CONSTRAINT `fk_hanh_ly_ticket` FOREIGN KEY (`ve_maybay_id`) REFERENCES `ve_maybay` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
--
-- 5.1. Ghi nhận thanh toán và trạng thái chờ nhân viên xác nhận (`thanh_toan`)
--
CREATE TABLE `thanh_toan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ve_maybay_id` int(11) NOT NULL,
  `phuong_thuc` enum('Tien mat','Chuyen khoan QR') NOT NULL,
  `so_tien` decimal(12,2) NOT NULL,
  `trang_thai` enum('Cho xac nhan','Da thanh toan') NOT NULL DEFAULT 'Cho xac nhan',
  `nguon_xac_nhan` enum('Nhan vien','Mo phong') DEFAULT NULL,
  `ngay_thanh_toan` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_thanh_toan_ve_maybay` (`ve_maybay_id`),
  CONSTRAINT `fk_thanh_toan_ve_maybay` FOREIGN KEY (`ve_maybay_id`) REFERENCES `ve_maybay` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
--
-- 5.2. Yêu cầu đặt vé công khai, chờ nhân viên xác nhận
--
CREATE TABLE `yeu_cau_dat_ve` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_yeu_cau` varchar(20) NOT NULL,
  `ma_nhom_yeu_cau` varchar(20) DEFAULT NULL,
  `ma_chuyenbay` varchar(50) NOT NULL,
  `ho_ten` varchar(100) NOT NULL,
  `cccd_passport` varchar(30) NOT NULL,
  `quoc_tich` varchar(80) NOT NULL DEFAULT 'Việt Nam',
  `so_dien_thoai` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `hang_ve` enum('Pho thong','Pho thong dac biet','Thuong gia') NOT NULL DEFAULT 'Pho thong',
  `ghe_uu_tien` varchar(10) DEFAULT NULL,
  `ngay_sinh` date DEFAULT NULL,
  `gioi_tinh` enum('Nam','Nu','Khac') DEFAULT NULL,
  `loai_giay_to` enum('CCCD','Passport') DEFAULT NULL,
  `gia_ve` decimal(12,2) NOT NULL,
  `phuong_thuc_thanh_toan` enum('Tien mat','Chuyen khoan QR') NOT NULL DEFAULT 'Tien mat',
  `trang_thai_thanh_toan` enum('Chua thanh toan','Cho xac nhan','Da thanh toan') NOT NULL DEFAULT 'Chua thanh toan',
  `noi_dung_chuyen_khoan` varchar(40) DEFAULT NULL,
  `nguon_xac_nhan_thanh_toan` enum('Nhan vien','Mo phong') DEFAULT NULL,
  `trang_thai` enum('Cho xac nhan','Da xac nhan','Tu choi') NOT NULL DEFAULT 'Cho xac nhan',
  `ve_maybay_id` int(11) DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_yeu_cau_dat_ve_ma` (`ma_yeu_cau`),
  UNIQUE KEY `uq_yeu_cau_dat_ve_ticket` (`ve_maybay_id`),
  KEY `idx_yeu_cau_dat_ve_status_date` (`trang_thai`, `ngay_tao`),
  KEY `idx_yeu_cau_dat_ve_flight` (`ma_chuyenbay`),
  KEY `idx_yeu_cau_dat_ve_group` (`ma_nhom_yeu_cau`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `ve_maybay` (`id`, `ma_ve`, `ma_chuyenbay`, `ma_hk`, `so_ghe`, `gia_ve`, `ma_dat_cho`, `ngay_dat`, `trang_thai`, `gio_checkin`) VALUES
(1, 'TK-8821', 'VN123', 'HK01', '12A', 1500000.00, 'PNR000001', '2026-10-14 10:00:00', 'Da dat', NULL),
(2, 'TK-8822', 'VJ456', 'HK02', '05C', 1200000.00, 'PNR000002', '2026-10-14 11:00:00', 'Da check-in', '2026-10-15 06:00:00');

-- --------------------------------------------------------

--
-- 6. Cấu trúc bảng cho module Nhân sự / Nhân viên (`nhan_su`)
--
CREATE TABLE `nhan_su` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ma_nv` varchar(20) NOT NULL,
  `ho_ten` varchar(100) NOT NULL,
  `chuc_vu` varchar(50) NOT NULL,
  `ca_truc` varchar(50) NOT NULL,
  `so_dien_thoai` varchar(20) DEFAULT NULL,
  `trang_thai` enum('Active','Inactive') NOT NULL DEFAULT 'Active',
  `taikhoan_id` int(11) DEFAULT NULL,
  `anh_the` mediumtext DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nhan_su_ma_nv` (`ma_nv`),
  UNIQUE KEY `uq_nhan_su_taikhoan` (`taikhoan_id`),
  CONSTRAINT `fk_nhan_su_taikhoan` FOREIGN KEY (`taikhoan_id`) REFERENCES `taikhoan` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `nhan_su` (`id`, `ma_nv`, `ho_ten`, `chuc_vu`, `ca_truc`, `so_dien_thoai`) VALUES
(1, 'NV01', 'Nguyễn Tuấn Tú', 'Quản trị viên hệ thống', 'Ca Sáng (06:00 - 14:00)', '0999999999'),
(2, 'NV02', 'Lê Thị Hoa', 'Nhân viên kiểm soát vé', 'Ca Chiều (14:00 - 22:00)', '0977777777');

-- --------------------------------------------------------

--
-- 7. Cấu trúc bảng cho module Thông báo / Tin nhắn (`thong_bao`)
--
CREATE TABLE `thong_bao` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tieu_de` varchar(255) NOT NULL,
  `noi_dung` text NOT NULL,
  `loai` varchar(20) NOT NULL DEFAULT 'announcement',
  `nguoi_gui_id` int(11) DEFAULT NULL,
  `nguoi_gui` varchar(100) NOT NULL DEFAULT 'Hệ thống',
  `vai_tro_gui` varchar(50) NOT NULL DEFAULT 'Administrator',
  `vai_tro_nhan` varchar(50) NOT NULL DEFAULT 'All',
  `ma_chuyenbay` varchar(50) DEFAULT NULL,
  `thoi_gian` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_thong_bao_recipient_time` (`vai_tro_nhan`, `thoi_gian`),
  KEY `idx_thong_bao_sender_time` (`nguoi_gui_id`, `thoi_gian`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `thong_bao` (`id`, `tieu_de`, `noi_dung`, `thoi_gian`) VALUES
(1, 'Chào mừng', 'Hệ thống Quản lý Sân bay chính thức vận hành.', '2026-10-14 10:00:00');

-- --------------------------------------------------------

--
-- Cấu trúc bảng Cài đặt hệ thống (`settings`)
--
CREATE TABLE `settings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `setting_key` (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `settings` (`id`, `setting_key`, `setting_value`) VALUES
(1, 'store_name', 'HAN AIRPORT'),
(2, 'admin_email', 'tutrimse@gmail.com');

--
-- AUTO_INCREMENT cho các bảng
--
ALTER TABLE `taikhoan` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;
ALTER TABLE `cong_sanbay` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;
ALTER TABLE `duong_bang` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;
ALTER TABLE `chuyenbay` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;
ALTER TABLE `hanhkhach` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;
ALTER TABLE `ve_maybay` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;
ALTER TABLE `nhan_su` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;
ALTER TABLE `thong_bao` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;
ALTER TABLE `settings` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;