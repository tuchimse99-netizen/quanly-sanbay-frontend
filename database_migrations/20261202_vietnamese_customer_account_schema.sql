-- Doi ten bang va cot tai khoan khach hang sang tieng Viet, giu nguyen du lieu.
ALTER TABLE `customer_passenger_profiles`
  DROP FOREIGN KEY `fk_customer_passenger_account`;

ALTER TABLE `yeu_cau_dat_ve`
  DROP FOREIGN KEY `fk_booking_request_customer`;

RENAME TABLE
  `customer_accounts` TO `tai_khoan_khach_hang`,
  `customer_passenger_profiles` TO `ho_so_hanh_khach`,
  `customer_account_access_logs` TO `nhat_ky_truy_cap_tai_khoan_khach_hang`;

ALTER TABLE `tai_khoan_khach_hang`
  CHANGE COLUMN `password_hash` `mat_khau_ma_hoa` varchar(255) NOT NULL,
  CHANGE COLUMN `full_name` `ho_ten` varchar(100) NOT NULL,
  CHANGE COLUMN `phone` `so_dien_thoai` varchar(20) NOT NULL,
  CHANGE COLUMN `is_active` `trang_thai` tinyint(1) NOT NULL DEFAULT 1,
  CHANGE COLUMN `created_at` `ngay_tao` timestamp NOT NULL DEFAULT current_timestamp(),
  CHANGE COLUMN `updated_at` `ngay_cap_nhat` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  DROP INDEX `uq_customer_accounts_email`,
  DROP INDEX `uq_customer_accounts_phone`,
  ADD UNIQUE KEY `uq_tai_khoan_khach_hang_email` (`email`),
  ADD UNIQUE KEY `uq_tai_khoan_khach_hang_so_dien_thoai` (`so_dien_thoai`);

ALTER TABLE `ho_so_hanh_khach`
  CHANGE COLUMN `customer_account_id` `id_tai_khoan_khach_hang` int(11) NOT NULL,
  CHANGE COLUMN `created_at` `ngay_tao` timestamp NOT NULL DEFAULT current_timestamp(),
  CHANGE COLUMN `updated_at` `ngay_cap_nhat` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  DROP INDEX `uq_customer_passenger_identity`,
  ADD UNIQUE KEY `uq_ho_so_hanh_khach_tai_khoan_cccd` (`id_tai_khoan_khach_hang`, `cccd_passport`),
  ADD CONSTRAINT `fk_ho_so_hanh_khach_tai_khoan`
    FOREIGN KEY (`id_tai_khoan_khach_hang`) REFERENCES `tai_khoan_khach_hang` (`id`) ON DELETE CASCADE;

ALTER TABLE `nhat_ky_truy_cap_tai_khoan_khach_hang`
  CHANGE COLUMN `actor_user_id` `id_tai_khoan_thuc_hien` int(11) NOT NULL,
  CHANGE COLUMN `customer_account_id` `id_tai_khoan_khach_hang` int(11) DEFAULT NULL,
  CHANGE COLUMN `action` `hanh_dong` varchar(32) NOT NULL,
  CHANGE COLUMN `old_is_active` `trang_thai_cu` tinyint(1) DEFAULT NULL,
  CHANGE COLUMN `new_is_active` `trang_thai_moi` tinyint(1) DEFAULT NULL,
  CHANGE COLUMN `created_at` `ngay_tao` timestamp NOT NULL DEFAULT current_timestamp(),
  DROP INDEX `idx_customer_access_actor_created`,
  DROP INDEX `idx_customer_access_account_created`,
  ADD KEY `idx_nhat_ky_tai_khoan_thuc_hien_ngay_tao` (`id_tai_khoan_thuc_hien`, `ngay_tao`),
  ADD KEY `idx_nhat_ky_tai_khoan_khach_hang_ngay_tao` (`id_tai_khoan_khach_hang`, `ngay_tao`);

ALTER TABLE `yeu_cau_dat_ve`
  CHANGE COLUMN `customer_account_id` `id_tai_khoan_khach_hang` int(11) DEFAULT NULL AFTER `ma_chuyenbay`,
  DROP INDEX `idx_booking_request_customer`,
  ADD KEY `idx_yeu_cau_dat_ve_tai_khoan_khach_hang` (`id_tai_khoan_khach_hang`),
  ADD CONSTRAINT `fk_yeu_cau_dat_ve_tai_khoan_khach_hang`
    FOREIGN KEY (`id_tai_khoan_khach_hang`) REFERENCES `tai_khoan_khach_hang` (`id`) ON DELETE SET NULL;
