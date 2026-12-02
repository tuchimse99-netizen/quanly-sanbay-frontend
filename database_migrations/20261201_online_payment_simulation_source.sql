USE `quanly_sanbay`;

ALTER TABLE `yeu_cau_dat_ve`
  ADD COLUMN `noi_dung_chuyen_khoan` varchar(40) DEFAULT NULL AFTER `trang_thai_thanh_toan`,
  ADD COLUMN `nguon_xac_nhan_thanh_toan` enum('Nhan vien','Mo phong') DEFAULT NULL AFTER `noi_dung_chuyen_khoan`;

ALTER TABLE `thanh_toan`
  ADD COLUMN `nguon_xac_nhan` enum('Nhan vien','Mo phong') DEFAULT NULL AFTER `trang_thai`;

UPDATE `thanh_toan`
SET `phuong_thuc` = 'Chuyen khoan QR'
WHERE `phuong_thuc` = 'QR mo phong';
