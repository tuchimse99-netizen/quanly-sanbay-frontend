USE `quanly_sanbay`;

ALTER TABLE `yeu_cau_dat_ve`
  ADD COLUMN `gia_ve` decimal(12,2) DEFAULT NULL AFTER `hang_ve`;

UPDATE `yeu_cau_dat_ve`
SET `gia_ve` = CASE `hang_ve`
  WHEN 'Thuong gia' THEN 4500000
  WHEN 'Pho thong dac biet' THEN 2200000
  ELSE 1500000
END
WHERE `gia_ve` IS NULL;

ALTER TABLE `yeu_cau_dat_ve`
  MODIFY COLUMN `gia_ve` decimal(12,2) NOT NULL;
