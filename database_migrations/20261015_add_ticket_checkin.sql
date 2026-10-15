USE `quanly_sanbay`;

ALTER TABLE `chuyenbay`
  MODIFY COLUMN `ma_chuyenbay` varchar(50) NOT NULL;

ALTER TABLE `ve_maybay`
  MODIFY COLUMN `ma_chuyenbay` varchar(50) NOT NULL,
  ADD COLUMN `ma_dat_cho` varchar(10) DEFAULT NULL AFTER `gia_ve`,
  ADD COLUMN `ngay_dat` datetime DEFAULT NULL AFTER `ma_dat_cho`,
  ADD COLUMN `gio_checkin` datetime DEFAULT NULL AFTER `trang_thai`;

UPDATE `ve_maybay`
SET `ma_dat_cho` = CONCAT('PNR', LPAD(`id`, 6, '0'))
WHERE `ma_dat_cho` IS NULL;

ALTER TABLE `ve_maybay`
  MODIFY COLUMN `ma_dat_cho` varchar(10) NOT NULL,
  ADD UNIQUE KEY `uq_ve_maybay_ma_dat_cho` (`ma_dat_cho`),
  ADD KEY `idx_ve_maybay_ma_chuyenbay` (`ma_chuyenbay`),
  ADD CONSTRAINT `fk_ve_maybay_chuyenbay`
    FOREIGN KEY (`ma_chuyenbay`)
    REFERENCES `chuyenbay` (`ma_chuyenbay`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;
