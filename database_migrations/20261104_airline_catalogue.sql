USE `quanly_sanbay`;

INSERT INTO `hang_hang_khong` (`ma_hang`, `ten_hang`, `logo`) VALUES
  ('VN', 'Vietnam Airlines', NULL),
  ('9G', 'Sun PhuQuoc Airways', NULL),
  ('VJ', 'Vietjet Air', NULL),
  ('QH', 'Bamboo Airways', NULL),
  ('VU', 'Vietravel Airlines', NULL)
ON DUPLICATE KEY UPDATE
  `ten_hang` = VALUES(`ten_hang`);

UPDATE `chuyenbay` AS f
JOIN `hang_hang_khong` AS a
  ON LOWER(TRIM(f.`hang_hang_khong`)) = LOWER(TRIM(a.`ten_hang`))
SET f.`ma_hang` = a.`ma_hang`
WHERE f.`ma_hang` IS NULL
   OR f.`ma_hang` <> a.`ma_hang`;
