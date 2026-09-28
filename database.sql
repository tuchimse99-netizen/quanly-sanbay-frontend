-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Máy chủ: 127.0.0.1
-- Thời gian đã tạo: Th9 28, 2026 lúc 06:10 PM
-- Phiên bản máy phục vụ: 10.4.32-MariaDB
-- Phiên bản PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Cơ sở dữ liệu: `quanly_banhang`
--

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `categories`
--

CREATE TABLE `categories` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `status` varchar(20) DEFAULT 'Active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Đang đổ dữ liệu cho bảng `categories`
--

INSERT INTO `categories` (`id`, `name`, `description`, `status`) VALUES
(1, 'Electronics', 'Devices and smart accessories', 'Inactive'),
(2, 'Fashion', 'Clothing, footwear and bags', 'Active'),
(3, 'Home', 'Furniture and home essentials', 'Active'),
(4, 'Accessories', 'Everyday lifestyle accessories', 'Active'),
(5, 'Wellness', 'Wellness and self-care products', 'Inactive');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `customers`
--

CREATE TABLE `customers` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `orders` int(11) DEFAULT 0,
  `total_spent` varchar(50) DEFAULT '$0.00',
  `status` enum('Active','Inactive') DEFAULT 'Active',
  `joined_date` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Đang đổ dữ liệu cho bảng `customers`
--

INSERT INTO `customers` (`id`, `name`, `email`, `phone`, `orders`, `total_spent`, `status`, `joined_date`) VALUES
(1, 'Olivia Martin', 'olivia@example.com', '+1 202 555 0101', 18, '$2,840', 'Inactive', 'Nov 12, 2025'),
(2, 'Ethan Walker', 'ethan@example.com', '+1 202 555 0102', 12, '$1,960', 'Inactive', 'Nov 15, 2025'),
(3, 'Sophia Lee', 'sophia@example.com', '+1 202 555 0103', 9, '$1,548', 'Inactive', 'Dec 01, 2025'),
(4, 'Noah Brown', 'noah@example.com', '+1 202 555 0104', 5, '$620', 'Inactive', 'Jan 10, 2026'),
(5, 'Mia Wilson', 'mia@example.com', '+1 202 555 0105', 14, '$2,230', 'Active', 'Feb 05, 2026'),
(6, 'Liam Davis', 'liam@example.com', '+1 202 555 0106', 7, '$940', 'Active', 'Feb 20, 2026'),
(7, 'Tus', 'tutrimse@gmail.com', '0999999999', 23, '$1,000,000,245.00', 'Active', 'Sep 26, 2026'),
(9, 'TUs', 'tutrimse@gmail.com', '09999999', 0, '$0.00', 'Active', 'Sep 28, 2026');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `customer_id` int(11) DEFAULT NULL,
  `order_code` varchar(50) NOT NULL,
  `customer_name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `order_date` varchar(50) DEFAULT NULL,
  `total` varchar(50) DEFAULT '$0.00',
  `status` enum('Completed','Processing','Pending') DEFAULT 'Pending'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Đang đổ dữ liệu cho bảng `orders`
--

INSERT INTO `orders` (`id`, `customer_id`, `order_code`, `customer_name`, `email`, `order_date`, `total`, `status`) VALUES
(1, 1, '#ORD-9281', 'Olivia Martin', 'olivia@example.com', 'Sep 26, 2026', '$340.00', 'Completed'),
(2, 2, '#ORD-9282', 'Ethan Walker', 'ethan@example.com', 'Sep 25, 2026', '$120.50', 'Processing'),
(3, 3, '#ORD-9283', 'Sophia Lee', 'sophia@example.com', 'Sep 24, 2026', '$89.00', 'Pending'),
(4, 4, '#ORD-9284', 'Noah Brown', 'noah@example.com', 'Sep 24, 2026', '$450.00', 'Completed'),
(5, 7, '#ORD-7801', 'tus', 'tutrimse@gmail.com', 'Sep 26, 2026', '$130', 'Completed'),
(6, 7, '#ORD-5224', 'Tuấn Tú', 'tutrimse@gmail.com', 'Sep 28, 2026', '$110', 'Completed');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `products`
--

CREATE TABLE `products` (
  `id` int(11) NOT NULL,
  `product_code` varchar(20) NOT NULL,
  `name` varchar(255) NOT NULL,
  `category_id` int(11) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `stock` int(11) NOT NULL DEFAULT 0,
  `status` varchar(20) DEFAULT 'Active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Đang đổ dữ liệu cho bảng `products`
--

INSERT INTO `products` (`id`, `product_code`, `name`, `category_id`, `price`, `stock`, `status`) VALUES
(1, 'P-7037', 'bàn phím', 3, 5.00, 1, 'Active'),
(2, 'P-1010', 'Daily Tote', 2, 48.00, 44, 'Active'),
(3, 'P-1009', 'Pixel Keyboard', 1, 109.00, 21, 'Active'),
(4, 'P-1008', 'Orbit Bottle', 4, 32.00, 64, 'Active'),
(5, 'P-1007', 'Nordic Chair', 3, 179.00, 7, 'Active'),
(6, 'P-1006', 'Mono Hoodie', 2, 65.00, 25, 'Draft');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `settings`
--

CREATE TABLE `settings` (
  `id` int(11) NOT NULL,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `settings`
--

INSERT INTO `settings` (`id`, `setting_key`, `setting_value`) VALUES
(1, 'store_name', 'ntt876x1'),
(2, 'admin_email', 'tutrimse@gmail.com');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `role` varchar(50) DEFAULT 'Administrator'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `users`
--

INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `role`) VALUES
(1, 'tu2006x1', 'Tu@08072006', 'Nguyễn Tuấn Tú', 'tutrimse@gmail.com', 'Administrator'),
(2, 'tu2006x2', 'Tu@08072006', 'Tus', 'admin@ttus.store', 'Nhân viên');

--
-- Chỉ mục cho các bảng đã đổ
--

--
-- Chỉ mục cho bảng `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`);

--
-- Chỉ mục cho bảng `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`);

--
-- Chỉ mục cho bảng `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_orders_customers` (`customer_id`);

--
-- Chỉ mục cho bảng `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `product_code` (`product_code`),
  ADD KEY `category_id` (`category_id`);

--
-- Chỉ mục cho bảng `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `setting_key` (`setting_key`),
  ADD UNIQUE KEY `setting_key_2` (`setting_key`);

--
-- Chỉ mục cho bảng `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT cho các bảng đã đổ
--

--
-- AUTO_INCREMENT cho bảng `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT cho bảng `customers`
--
ALTER TABLE `customers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT cho bảng `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT cho bảng `products`
--
ALTER TABLE `products`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT cho bảng `settings`
--
ALTER TABLE `settings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT cho bảng `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Các ràng buộc cho các bảng đã đổ
--

--
-- Các ràng buộc cho bảng `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_customers` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `products_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
