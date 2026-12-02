USE `quanly_sanbay`;

ALTER TABLE `ve_maybay`
  ADD COLUMN `hang_ve` enum('Pho thong','Pho thong dac biet','Thuong gia')
    NOT NULL DEFAULT 'Pho thong' AFTER `ma_hk`;
