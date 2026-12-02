CREATE TABLE `customer_accounts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customer_accounts_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `customer_passenger_profiles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `customer_account_id` int(11) NOT NULL,
  `ho_ten` varchar(100) NOT NULL,
  `cccd_passport` varchar(30) NOT NULL,
  `quoc_tich` varchar(80) NOT NULL DEFAULT 'Việt Nam',
  `ngay_sinh` date NOT NULL,
  `gioi_tinh` enum('Nam','Nu','Khac') NOT NULL,
  `loai_giay_to` enum('CCCD','Passport') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customer_passenger_identity` (`customer_account_id`, `cccd_passport`),
  CONSTRAINT `fk_customer_passenger_account`
    FOREIGN KEY (`customer_account_id`) REFERENCES `customer_accounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `yeu_cau_dat_ve`
  ADD COLUMN `customer_account_id` int(11) DEFAULT NULL AFTER `ma_chuyenbay`,
  ADD KEY `idx_booking_request_customer` (`customer_account_id`),
  ADD CONSTRAINT `fk_booking_request_customer`
    FOREIGN KEY (`customer_account_id`) REFERENCES `customer_accounts` (`id`) ON DELETE SET NULL;
