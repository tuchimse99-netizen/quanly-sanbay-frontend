CREATE TABLE `customer_account_access_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `actor_user_id` int(11) NOT NULL,
  `customer_account_id` int(11) DEFAULT NULL,
  `action` varchar(32) NOT NULL,
  `old_is_active` tinyint(1) DEFAULT NULL,
  `new_is_active` tinyint(1) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_customer_access_actor_created` (`actor_user_id`, `created_at`),
  KEY `idx_customer_access_account_created` (`customer_account_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
