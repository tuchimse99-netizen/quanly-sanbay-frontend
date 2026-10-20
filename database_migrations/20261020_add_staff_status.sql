USE `quanly_sanbay`;

ALTER TABLE `nhan_su`
  ADD COLUMN `trang_thai` enum('Active','Inactive') NOT NULL DEFAULT 'Active';
  ADD COLUMN `taikhoan_id` int(11) DEFAULT NULL,
  ADD UNIQUE KEY `uq_nhan_su_taikhoan` (`taikhoan_id`),
  ADD CONSTRAINT `fk_nhan_su_taikhoan`
    FOREIGN KEY (`taikhoan_id`)
    REFERENCES `taikhoan` (`id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL;

ALTER TABLE `taikhoan`
  ADD COLUMN `is_active` tinyint(1) NOT NULL DEFAULT 1 AFTER `role`;
