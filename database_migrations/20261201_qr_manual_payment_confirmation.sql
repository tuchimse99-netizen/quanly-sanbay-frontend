USE `quanly_sanbay`;

ALTER TABLE `yeu_cau_dat_ve`
  ADD COLUMN `ngay_sinh` date DEFAULT NULL AFTER `ghe_uu_tien`,
  ADD COLUMN `gioi_tinh` enum('Nam','Nu','Khac') DEFAULT NULL AFTER `ngay_sinh`,
  ADD COLUMN `loai_giay_to` enum('CCCD','Passport') DEFAULT NULL AFTER `gioi_tinh`,
  ADD COLUMN `phuong_thuc_thanh_toan` enum('Tien mat','Chuyen khoan QR') NOT NULL DEFAULT 'Tien mat' AFTER `loai_giay_to`,
  ADD COLUMN `trang_thai_thanh_toan` enum('Chua thanh toan','Cho xac nhan','Da thanh toan') NOT NULL DEFAULT 'Chua thanh toan' AFTER `phuong_thuc_thanh_toan`;

ALTER TABLE `thanh_toan`
  MODIFY COLUMN `phuong_thuc` enum('Tien mat','QR mo phong','Chuyen khoan QR') NOT NULL,
  MODIFY COLUMN `trang_thai` enum('Cho xac nhan','Da thanh toan') NOT NULL DEFAULT 'Cho xac nhan',
  MODIFY COLUMN `ngay_thanh_toan` datetime DEFAULT NULL;

UPDATE `thanh_toan`
SET `trang_thai` = 'Cho xac nhan',
    `ngay_thanh_toan` = NULL
WHERE `phuong_thuc` = 'QR mo phong';
