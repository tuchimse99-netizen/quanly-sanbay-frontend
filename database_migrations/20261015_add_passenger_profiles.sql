USE `quanly_sanbay`;

ALTER TABLE `hanhkhach`
  ADD COLUMN `quoc_tich` varchar(80) DEFAULT NULL AFTER `cccd_passport`,
  ADD COLUMN `trang_thai` enum('Active','Inactive') NOT NULL DEFAULT 'Active' AFTER `email`,
  ADD UNIQUE KEY `uq_hanhkhach_cccd_passport` (`cccd_passport`);

ALTER TABLE `ve_maybay`
  ADD KEY `idx_ve_maybay_ma_hk` (`ma_hk`),
  ADD CONSTRAINT `fk_ve_maybay_hanhkhach`
    FOREIGN KEY (`ma_hk`)
    REFERENCES `hanhkhach` (`ma_hk`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;
