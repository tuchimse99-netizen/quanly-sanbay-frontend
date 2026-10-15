USE `quanly_sanbay`;

DELIMITER $$

DROP PROCEDURE IF EXISTS `migrate_airport_announcements_dispatch`$$

CREATE PROCEDURE `migrate_airport_announcements_dispatch`()
BEGIN
  ALTER TABLE `thong_bao`
    MODIFY COLUMN `tieu_de` varchar(255) NOT NULL;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'thoi_gian'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'ngay_tao'
    ) THEN
      ALTER TABLE `thong_bao`
        CHANGE COLUMN `ngay_tao` `thoi_gian` timestamp NOT NULL DEFAULT current_timestamp();
    ELSE
      ALTER TABLE `thong_bao`
        ADD COLUMN `thoi_gian` timestamp NOT NULL DEFAULT current_timestamp();
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'loai'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD COLUMN `loai` varchar(20) NOT NULL DEFAULT 'announcement';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'nguoi_gui_id'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD COLUMN `nguoi_gui_id` int(11) DEFAULT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'nguoi_gui'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD COLUMN `nguoi_gui` varchar(100) NOT NULL DEFAULT 'Hệ thống';
  ELSE
    ALTER TABLE `thong_bao`
      MODIFY COLUMN `nguoi_gui` varchar(100) NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'vai_tro_gui'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD COLUMN `vai_tro_gui` varchar(50) NOT NULL DEFAULT 'Administrator';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'vai_tro_nhan'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD COLUMN `vai_tro_nhan` varchar(50) NOT NULL DEFAULT 'All';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND column_name = 'ma_chuyenbay'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD COLUMN `ma_chuyenbay` varchar(50) DEFAULT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND index_name = 'idx_thong_bao_recipient_time'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD KEY `idx_thong_bao_recipient_time` (`vai_tro_nhan`, `thoi_gian`);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'thong_bao' AND index_name = 'idx_thong_bao_sender_time'
  ) THEN
    ALTER TABLE `thong_bao`
      ADD KEY `idx_thong_bao_sender_time` (`nguoi_gui_id`, `thoi_gian`);
  END IF;
END$$

CALL `migrate_airport_announcements_dispatch`()$$
DROP PROCEDURE `migrate_airport_announcements_dispatch`$$

DELIMITER ;
