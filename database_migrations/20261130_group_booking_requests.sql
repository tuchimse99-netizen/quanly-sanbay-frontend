USE `quanly_sanbay`;

ALTER TABLE `yeu_cau_dat_ve`
  ADD COLUMN `ma_nhom_yeu_cau` varchar(20) DEFAULT NULL AFTER `ma_yeu_cau`,
  ADD KEY `idx_yeu_cau_dat_ve_group` (`ma_nhom_yeu_cau`);

UPDATE `yeu_cau_dat_ve`
SET `ma_nhom_yeu_cau` = `ma_yeu_cau`
WHERE `ma_nhom_yeu_cau` IS NULL;

ALTER TABLE `ve_maybay`
  DROP INDEX `uq_ve_maybay_ma_dat_cho`,
  ADD KEY `idx_ve_maybay_ma_dat_cho` (`ma_dat_cho`);

ALTER TABLE `hanhkhach`
  ADD COLUMN `ngay_sinh` date DEFAULT NULL AFTER `email`,
  ADD COLUMN `gioi_tinh` enum('Nam','Nu','Khac') DEFAULT NULL AFTER `ngay_sinh`,
  ADD COLUMN `loai_giay_to` enum('CCCD','Passport') DEFAULT NULL AFTER `gioi_tinh`;
