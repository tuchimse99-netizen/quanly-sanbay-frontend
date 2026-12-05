USE `quanly_sanbay`;

ALTER TABLE `hanh_ly`
  MODIFY `trang_thai` enum(
    'Chua tiep nhan',
    'Da tiep nhan',
    'Da len may bay',
    'Da giao khach',
    'Da hoan thanh chuyen bay',
    'That lac'
  ) NOT NULL DEFAULT 'Chua tiep nhan';

UPDATE `hanh_ly`
SET `trang_thai` = 'Da hoan thanh chuyen bay'
WHERE `trang_thai` = 'Da giao khach';

ALTER TABLE `hanh_ly`
  MODIFY `trang_thai` enum(
    'Chua tiep nhan',
    'Da tiep nhan',
    'Da len may bay',
    'Da hoan thanh chuyen bay',
    'That lac'
  ) NOT NULL DEFAULT 'Chua tiep nhan';
