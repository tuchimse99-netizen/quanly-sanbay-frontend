USE `quanly_sanbay`;

ALTER TABLE `chuyenbay`
  ADD COLUMN `ma_duong_bang` varchar(20) DEFAULT NULL AFTER `ma_cong`,
  ADD KEY `idx_chuyenbay_ma_duong_bang` (`ma_duong_bang`),
  ADD CONSTRAINT `fk_chuyenbay_duong_bang`
    FOREIGN KEY (`ma_duong_bang`)
    REFERENCES `duong_bang` (`ma_duong_bang`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;

UPDATE `chuyenbay` SET `ma_duong_bang` = '01' WHERE `ma_chuyenbay` = 'VN123';
UPDATE `chuyenbay` SET `ma_duong_bang` = '02' WHERE `ma_chuyenbay` = 'VJ456';
