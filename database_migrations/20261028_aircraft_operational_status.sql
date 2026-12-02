USE `quanly_sanbay`;

ALTER TABLE `may_bay`
  MODIFY `trang_thai` enum(
    'San sang',
    'Dang bay',
    'Bao duong',
    'Sua chua',
    'Bao tri',
    'Ngung khai thac',
    'Da thanh ly'
  ) NOT NULL DEFAULT 'San sang';

UPDATE `may_bay`
SET `trang_thai` = CASE
  WHEN `trang_thai` IN ('Bao duong', 'Sua chua') THEN 'Bao tri'
  WHEN `trang_thai` = 'Dang bay' THEN 'San sang'
  ELSE `trang_thai`
END;

ALTER TABLE `may_bay`
  MODIFY `trang_thai` enum(
    'San sang',
    'Bao tri',
    'Ngung khai thac',
    'Da thanh ly'
  ) NOT NULL DEFAULT 'San sang';
