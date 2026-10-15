-- Run once after backing up both databases. This migration is additive:
-- it does not alter or remove the legacy database or airport accounts.
ALTER TABLE quanly_sanbay.taikhoan
    ADD COLUMN email varchar(100) DEFAULT NULL AFTER fullname;

CREATE TABLE quanly_sanbay.settings (
    id int(11) NOT NULL AUTO_INCREMENT,
    setting_key varchar(100) NOT NULL,
    setting_value text DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY setting_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Keep existing airport values if this script is retried after a partial run.
INSERT IGNORE INTO quanly_sanbay.settings (setting_key, setting_value)
SELECT setting_key, setting_value
FROM quanly_phongtro.settings
WHERE setting_key IN ('store_name', 'admin_email');

-- The frontend and backend expect both keys, even if a legacy value was absent.
INSERT IGNORE INTO quanly_sanbay.settings (setting_key, setting_value)
VALUES ('store_name', 'HAN AIRPORT'), ('admin_email', '');
