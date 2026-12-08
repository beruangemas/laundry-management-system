-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Server version:               8.0.30 - MySQL Community Server - GPL
-- Server OS:                    Win64
-- HeidiSQL Version:             12.1.0.6537
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Dumping database structure for laundry_db
CREATE DATABASE IF NOT EXISTS `laundry_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `laundry_db`;

-- Dumping structure for table laundry_db.customers
CREATE TABLE IF NOT EXISTS `customers` (
  `customer_id` int unsigned NOT NULL AUTO_INCREMENT,
  `full_name` varchar(120) NOT NULL,
  `contact_number` varchar(30) NOT NULL,
  `date_of_birth` date NOT NULL,
  `joined_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `email` varchar(254) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `uq_customers_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table laundry_db.customers: ~2 rows (approximately)
INSERT INTO `customers` (`customer_id`, `full_name`, `contact_number`, `date_of_birth`, `joined_at`, `email`, `password_hash`, `is_active`) VALUES
	(1, 'Aisyah Rahman', '012-345-6789', '1998-04-12', '2026-12-07 07:36:56', 'aisyah.rahman@example.test', 'pbkdf2-sha256$210000$Ko2WXz9TxCzeU+vttcgV+g$T2we2kojxdnL16OBW/v4jFUf2N5oDl+vdVM3gqxCl5g', 1),
	(2, 'Daniel Lim', '016-234-5678', '1995-09-23', '2026-12-07 07:36:56', 'daniel.lim@example.test', 'pbkdf2-sha256$210000$WUnvPgSQJNJUOoFttgvTRw$ytN0mrXDhr7FtQzl4h57zcrn35GkvbBKJ37nEQoV0Jg', 1);

-- Dumping structure for table laundry_db.employees
CREATE TABLE IF NOT EXISTS `employees` (
  `employee_id` int unsigned NOT NULL AUTO_INCREMENT,
  `full_name` varchar(120) NOT NULL,
  `contact_number` varchar(30) DEFAULT NULL,
  `email` varchar(254) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('STAFF','ADMIN') NOT NULL DEFAULT 'STAFF',
  `profile_image_path` varchar(500) DEFAULT NULL,
  `joined_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`employee_id`),
  UNIQUE KEY `uq_employees_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table laundry_db.employees: ~5 rows (approximately)
INSERT INTO `employees` (`employee_id`, `full_name`, `contact_number`, `email`, `password_hash`, `role`, `profile_image_path`, `joined_at`, `is_active`) VALUES
	(1, 'Demo Laundry Admin', '011-2222-3333', 'admin@example.test', 'pbkdf2-sha256$210000$bG1zRW1wRGVtb1NhbHQwMDAx$KZlW7qGVot5NxLsP/XItb9dK+pjaLxyq0Xse+A7trCc', 'ADMIN', NULL, '2026-12-07 07:36:56', 1),
	(2, 'MUHAMMAD SAIFULLAH BIN ROSDI', '010-0000-0001', '2024458796@student.uitm.edu.my', 'pbkdf2-sha256$210000$rK0I6j2CRDX0YTfx74MykQ$mRDEvrUdUkeR8jhFEW/Uf6KR/bi3LhenSDLZtlp0xWk', 'ADMIN', NULL, '2026-12-07 07:49:55', 1),
	(3, 'NUR FATIHAH BINTI ABDULLAH', '010-0000-0002', '2024809834@student.uitm.edu.my', 'pbkdf2-sha256$210000$vNfZJNkDNz2SXsIZRbRqbQ$+szmNA/eB0BOGIg3WEHJIh/ll6Y2GM2zZWeBZzqn2CY', 'ADMIN', NULL, '2026-12-07 07:49:55', 1),
	(4, 'MUHAMMAD AZANI BIN ZAKARIA', '010-0000-0003', '2024874326@student.uitm.edu.my', 'pbkdf2-sha256$210000$EVm+0gsb1XeAZM4ZIOSJZA$KMnBSf8WfpjHJCHfOraoWV9tJQ9i+mqwEfuBb5hSoPA', 'ADMIN', NULL, '2026-12-07 07:49:55', 1),
	(5, 'MOHAMAD NAJMUDDIN BIN MUSTAFA', '010-0000-0004', '2024821904@student.uitm.edu.my', 'pbkdf2-sha256$210000$6muLJyK6P6SbgeJckLZx/g$5wVbSer37JpjK94AcyKxeIBL50unkeGmhKHW6ZP/uSk', 'ADMIN', NULL, '2026-12-07 07:49:55', 1);

-- Dumping structure for table laundry_db.orders
CREATE TABLE IF NOT EXISTS `shop_locations` (
  `location_id` int unsigned NOT NULL AUTO_INCREMENT,
  `location_code` varchar(24) NOT NULL,
  `location_name` varchar(120) NOT NULL,
  `address_line` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `postcode` varchar(20) DEFAULT NULL,
  `contact_number` varchar(30) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`location_id`),
  UNIQUE KEY `uq_shop_locations_code` (`location_code`),
  KEY `idx_shop_locations_active_name` (`is_active`,`location_name`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `shop_locations` (`location_id`, `location_code`, `location_name`, `is_active`) VALUES
	(1, 'MAIN', 'Main branch', 1);

CREATE TABLE IF NOT EXISTS `orders` (
  `order_id` int unsigned NOT NULL AUTO_INCREMENT,
  `location_id` int unsigned NOT NULL,
  `order_reference` varchar(24) NOT NULL,
  `customer_id` int unsigned NOT NULL,
  `employee_id` int unsigned DEFAULT NULL,
  `order_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_at` datetime DEFAULT NULL,
  `total_amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `status` enum('RECEIVED','WASHING','DRYING','IRONING','READY_FOR_PICKUP','COLLECTED','CANCELLED') NOT NULL DEFAULT 'RECEIVED',
  `payment_method` enum('CASH','CARD','BANK_TRANSFER','E_WALLET','OTHER') NOT NULL,
  `handover_method` enum('SHOP','DELIVERY') NOT NULL DEFAULT 'SHOP',
  `scheduled_at` datetime DEFAULT NULL,
  `scheduled_slot` varchar(32) DEFAULT NULL,
  `delivery_address` varchar(500) DEFAULT NULL,
  `is_express` tinyint(1) NOT NULL DEFAULT '0',
  `delivery_fee` decimal(10,2) NOT NULL DEFAULT '0.00',
  `promo_code` varchar(40) DEFAULT NULL,
  `promo_discount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `turnaround_hours` smallint unsigned NOT NULL DEFAULT '36',
  `notes` varchar(1000) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `uq_orders_reference` (`order_reference`),
  KEY `idx_orders_customer_date` (`customer_id`,`order_date`),
  KEY `idx_orders_status_due` (`status`,`due_at`),
  KEY `idx_orders_employee_date` (`employee_id`,`order_date`),
  KEY `idx_orders_location_date` (`location_id`,`order_date`),
  CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_orders_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_orders_location` FOREIGN KEY (`location_id`) REFERENCES `shop_locations` (`location_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `chk_orders_total` CHECK ((`total_amount` >= 0)),
  CONSTRAINT `chk_orders_delivery_fee` CHECK ((`delivery_fee` >= 0)),
  CONSTRAINT `chk_orders_promo_discount` CHECK ((`promo_discount` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=79 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table laundry_db.orders: ~60 rows (approximately)
INSERT INTO `orders` (`order_id`, `location_id`, `order_reference`, `customer_id`, `employee_id`, `order_date`, `due_at`, `total_amount`, `status`, `payment_method`, `notes`, `created_at`, `updated_at`) VALUES
	(1, 1, 'DEMO-2603', 1, 1, '2026-12-05 17:14:49', '2026-12-07 17:14:49', 50.00, 'DRYING', 'BANK_TRANSFER', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(2, 1, 'DEMO-2609', 1, 1, '2026-11-22 17:14:49', '2026-12-09 17:14:49', 25.00, 'WASHING', 'CARD', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(3, 1, 'DEMO-2605', 1, 1, '2026-12-05 17:14:49', '2026-12-06 17:14:49', 36.00, 'READY_FOR_PICKUP', 'E_WALLET', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(4, 1, 'DEMO-2611', 1, 1, '2026-11-29 17:14:49', '2026-12-02 17:14:49', 18.00, 'COLLECTED', 'E_WALLET', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(5, 1, 'DEMO-2601', 1, 1, '2026-12-07 17:14:49', '2026-12-08 17:14:49', 32.50, 'RECEIVED', 'BANK_TRANSFER', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(6, 1, 'DEMO-2607', 1, 1, '2026-12-01 17:14:49', '2026-12-03 17:14:49', 16.25, 'CANCELLED', 'CARD', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(7, 1, 'DEMO-2606', 2, 1, '2026-12-03 17:14:49', '2026-12-05 17:14:49', 25.00, 'COLLECTED', 'CASH', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(8, 1, 'DEMO-2612', 2, 1, '2026-12-06 17:14:49', '2026-12-09 17:14:49', 75.00, 'IRONING', 'CASH', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(9, 1, 'DEMO-2602', 2, 1, '2026-12-06 17:14:49', '2026-12-08 17:14:49', 31.50, 'WASHING', 'BANK_TRANSFER', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(10, 1, 'DEMO-2608', 2, 1, '2026-11-27 17:14:49', '2026-12-10 17:14:49', 54.00, 'RECEIVED', 'CARD', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(11, 1, 'DEMO-2604', 2, 1, '2026-12-07 17:14:49', '2026-12-09 17:14:49', 47.13, 'IRONING', 'E_WALLET', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(12, 1, 'DEMO-2610', 2, 1, '2026-12-04 17:14:49', '2026-12-07 17:14:49', 58.50, 'READY_FOR_PICKUP', 'CASH', 'Demo seed order for dashboard sample data.', '2026-12-07 09:14:49', '2026-12-07 11:07:15'),
	(16, 1, 'DEMO-2701', 1, 1, '2026-11-30 17:39:03', '2026-12-09 17:39:03', 10.08, 'RECEIVED', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(17, 1, 'DEMO-2702', 2, 1, '2026-11-23 17:39:03', '2026-12-10 17:39:03', 16.65, 'WASHING', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(18, 1, 'DEMO-2703', 1, 1, '2026-11-16 17:39:03', '2026-12-11 17:39:03', 100.00, 'DRYING', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(19, 1, 'DEMO-2704', 2, 1, '2026-11-09 17:39:03', '2026-12-03 17:39:03', 15.93, 'IRONING', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(20, 1, 'DEMO-2705', 1, 1, '2026-11-02 17:39:03', '2026-12-09 17:39:03', 24.75, 'READY_FOR_PICKUP', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(21, 1, 'DEMO-2706', 2, 1, '2026-10-26 17:39:03', '2026-12-10 17:39:03', 75.00, 'COLLECTED', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(22, 1, 'DEMO-2707', 1, 1, '2026-10-19 17:39:03', '2026-12-11 17:39:03', 21.78, 'CANCELLED', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(23, 1, 'DEMO-2708', 2, 1, '2026-10-12 17:39:03', '2026-12-04 17:39:03', 32.85, 'RECEIVED', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(24, 1, 'DEMO-2709', 1, 1, '2026-12-04 17:39:03', '2026-12-09 17:39:03', 50.00, 'WASHING', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(25, 1, 'DEMO-2710', 2, 1, '2026-11-27 17:39:03', '2026-12-10 17:39:03', 27.63, 'DRYING', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(26, 1, 'DEMO-2711', 1, 1, '2026-11-20 17:39:03', '2026-12-11 17:39:03', 40.95, 'IRONING', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(27, 1, 'DEMO-2712', 2, 1, '2026-11-13 17:39:03', '2026-12-05 17:39:03', 25.00, 'READY_FOR_PICKUP', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(28, 1, 'DEMO-2713', 1, 1, '2026-11-06 17:39:03', '2026-12-09 17:39:03', 33.48, 'COLLECTED', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(29, 1, 'DEMO-2714', 2, 1, '2026-10-30 17:39:03', '2026-12-10 17:39:03', 49.05, 'CANCELLED', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(30, 1, 'DEMO-2715', 1, 1, '2026-10-23 17:39:03', '2026-12-11 17:39:03', 100.00, 'RECEIVED', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(31, 1, 'DEMO-2716', 2, 1, '2026-10-16 17:39:03', '2026-12-06 17:39:03', 39.33, 'WASHING', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(32, 1, 'DEMO-2717', 1, 1, '2026-10-09 17:39:03', '2026-12-09 17:39:03', 57.15, 'DRYING', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(33, 1, 'DEMO-2718', 2, 1, '2026-12-01 17:39:03', '2026-12-10 17:39:03', 75.00, 'IRONING', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(34, 1, 'DEMO-2719', 1, 1, '2026-11-24 17:39:03', '2026-12-11 17:39:03', 45.18, 'READY_FOR_PICKUP', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(35, 1, 'DEMO-2720', 2, 1, '2026-11-17 17:39:03', '2026-12-07 17:39:03', 11.25, 'COLLECTED', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(36, 1, 'DEMO-2721', 1, 1, '2026-11-10 17:39:03', '2026-12-09 17:39:03', 50.00, 'CANCELLED', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(37, 1, 'DEMO-2722', 2, 1, '2026-11-03 17:39:03', '2026-12-10 17:39:03', 12.03, 'RECEIVED', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(38, 1, 'DEMO-2723', 1, 1, '2026-10-27 17:39:03', '2026-12-11 17:39:03', 19.35, 'WASHING', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(39, 1, 'DEMO-2724', 2, 1, '2026-10-20 17:39:03', '2026-12-03 17:39:03', 25.00, 'DRYING', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(40, 1, 'DEMO-2725', 1, 1, '2026-10-13 17:39:03', '2026-12-09 17:39:03', 17.88, 'IRONING', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(41, 1, 'DEMO-2726', 2, 1, '2026-12-05 17:39:03', '2026-12-10 17:39:03', 27.45, 'READY_FOR_PICKUP', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(42, 1, 'DEMO-2727', 1, 1, '2026-11-28 17:39:03', '2026-12-11 17:39:03', 100.00, 'COLLECTED', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(43, 1, 'DEMO-2728', 2, 1, '2026-11-21 17:39:03', '2026-12-04 17:39:03', 23.73, 'CANCELLED', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(44, 1, 'DEMO-2729', 1, 1, '2026-11-14 17:39:03', '2026-12-09 17:39:03', 35.55, 'RECEIVED', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(45, 1, 'DEMO-2730', 2, 1, '2026-11-07 17:39:03', '2026-12-10 17:39:03', 75.00, 'WASHING', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(46, 1, 'DEMO-2731', 1, 1, '2026-10-31 17:39:03', '2026-12-11 17:39:03', 29.58, 'DRYING', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(47, 1, 'DEMO-2732', 2, 1, '2026-10-24 17:39:03', '2026-12-05 17:39:03', 43.65, 'IRONING', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(48, 1, 'DEMO-2733', 1, 1, '2026-10-17 17:39:03', '2026-12-09 17:39:03', 50.00, 'READY_FOR_PICKUP', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(49, 1, 'DEMO-2734', 2, 1, '2026-10-10 17:39:03', '2026-12-10 17:39:03', 35.43, 'COLLECTED', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(50, 1, 'DEMO-2735', 1, 1, '2026-12-02 17:39:03', '2026-12-11 17:39:03', 51.75, 'CANCELLED', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(51, 1, 'DEMO-2736', 2, 1, '2026-11-25 17:39:03', '2026-12-06 17:39:03', 25.00, 'RECEIVED', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(52, 1, 'DEMO-2737', 1, 1, '2026-11-18 17:39:03', '2026-12-09 17:39:03', 41.28, 'WASHING', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(53, 1, 'DEMO-2738', 2, 1, '2026-11-11 17:39:03', '2026-12-10 17:39:03', 59.85, 'DRYING', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(54, 1, 'DEMO-2739', 1, 1, '2026-11-04 17:39:03', '2026-12-11 17:39:03', 100.00, 'IRONING', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(55, 1, 'DEMO-2740', 2, 1, '2026-10-28 17:39:03', '2026-12-07 17:39:03', 8.13, 'READY_FOR_PICKUP', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(56, 1, 'DEMO-2741', 1, 1, '2026-10-21 17:39:03', '2026-12-09 17:39:03', 13.95, 'COLLECTED', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(57, 1, 'DEMO-2742', 2, 1, '2026-10-14 17:39:03', '2026-12-10 17:39:03', 75.00, 'CANCELLED', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(58, 1, 'DEMO-2743', 1, 1, '2026-12-06 17:39:03', '2026-12-11 17:39:03', 13.98, 'RECEIVED', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(59, 1, 'DEMO-2744', 2, 1, '2026-11-29 17:39:03', '2026-12-03 17:39:03', 22.05, 'WASHING', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(60, 1, 'DEMO-2745', 1, 1, '2026-11-22 17:39:03', '2026-12-09 17:39:03', 50.00, 'DRYING', 'CASH', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(61, 1, 'DEMO-2746', 2, 1, '2026-11-15 17:39:03', '2026-12-10 17:39:03', 19.83, 'IRONING', 'BANK_TRANSFER', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(62, 1, 'DEMO-2747', 1, 1, '2026-11-08 17:39:03', '2026-12-11 17:39:03', 30.15, 'READY_FOR_PICKUP', 'CARD', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15'),
	(63, 1, 'DEMO-2748', 2, 1, '2026-11-01 17:39:03', '2026-12-04 17:39:03', 25.00, 'COLLECTED', 'E_WALLET', 'Additional demo order for dashboard charts.', '2026-12-07 09:39:03', '2026-12-07 11:07:15');

-- Dumping structure for table laundry_db.order_details
CREATE TABLE IF NOT EXISTS `order_details` (
  `order_details_id` int unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int unsigned NOT NULL,
  `service_id` int unsigned NOT NULL,
  `service_name_at_order` varchar(120) NOT NULL,
  `billing_unit_at_order` enum('KG','PCS') NOT NULL,
  `weight_kg` decimal(8,3) DEFAULT NULL,
  `quantity_pcs` int unsigned DEFAULT NULL,
  `unit_price_at_order` decimal(10,2) NOT NULL,
  `total_price` decimal(12,2) NOT NULL,
  PRIMARY KEY (`order_details_id`),
  KEY `fk_order_details_order` (`order_id`),
  KEY `idx_order_details_service` (`service_id`),
  CONSTRAINT `fk_order_details_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_order_details_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`service_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `chk_order_details_measurement` CHECK ((((`billing_unit_at_order` = _cp850'KG') and (`weight_kg` is not null) and (`weight_kg` > 0) and (`quantity_pcs` is null)) or ((`billing_unit_at_order` = _cp850'PCS') and (`quantity_pcs` is not null) and (`quantity_pcs` > 0) and (`weight_kg` is null)))),
  CONSTRAINT `chk_order_details_total` CHECK ((`total_price` >= 0)),
  CONSTRAINT `chk_order_details_unit_price` CHECK ((`unit_price_at_order` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=79 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table laundry_db.order_details: ~60 rows (approximately)
INSERT INTO `order_details` (`order_details_id`, `order_id`, `service_id`, `service_name_at_order`, `billing_unit_at_order`, `weight_kg`, `quantity_pcs`, `unit_price_at_order`, `total_price`) VALUES
	(1, 5, 1, 'Wash and Fold', 'KG', 5.000, NULL, 6.50, 32.50),
	(2, 11, 1, 'Wash and Fold', 'KG', 7.250, NULL, 6.50, 47.13),
	(3, 6, 1, 'Wash and Fold', 'KG', 2.500, NULL, 6.50, 16.25),
	(4, 12, 1, 'Wash and Fold', 'KG', 9.000, NULL, 6.50, 58.50),
	(5, 9, 2, 'Wash and Iron', 'KG', 3.500, NULL, 9.00, 31.50),
	(6, 3, 2, 'Wash and Iron', 'KG', 4.000, NULL, 9.00, 36.00),
	(7, 10, 2, 'Wash and Iron', 'KG', 6.000, NULL, 9.00, 54.00),
	(8, 4, 2, 'Wash and Iron', 'KG', 2.000, NULL, 9.00, 18.00),
	(9, 1, 3, 'Comforter Cleaning', 'PCS', NULL, 2, 25.00, 50.00),
	(10, 7, 3, 'Comforter Cleaning', 'PCS', NULL, 1, 25.00, 25.00),
	(11, 2, 3, 'Comforter Cleaning', 'PCS', NULL, 1, 25.00, 25.00),
	(12, 8, 3, 'Comforter Cleaning', 'PCS', NULL, 3, 25.00, 75.00),
	(16, 16, 1, 'Wash and Fold', 'KG', 1.550, NULL, 6.50, 10.08),
	(17, 17, 2, 'Wash and Iron', 'KG', 1.850, NULL, 9.00, 16.65),
	(18, 18, 3, 'Comforter Cleaning', 'PCS', NULL, 4, 25.00, 100.00),
	(19, 19, 1, 'Wash and Fold', 'KG', 2.450, NULL, 6.50, 15.93),
	(20, 20, 2, 'Wash and Iron', 'KG', 2.750, NULL, 9.00, 24.75),
	(21, 21, 3, 'Comforter Cleaning', 'PCS', NULL, 3, 25.00, 75.00),
	(22, 22, 1, 'Wash and Fold', 'KG', 3.350, NULL, 6.50, 21.78),
	(23, 23, 2, 'Wash and Iron', 'KG', 3.650, NULL, 9.00, 32.85),
	(24, 24, 3, 'Comforter Cleaning', 'PCS', NULL, 2, 25.00, 50.00),
	(25, 25, 1, 'Wash and Fold', 'KG', 4.250, NULL, 6.50, 27.63),
	(26, 26, 2, 'Wash and Iron', 'KG', 4.550, NULL, 9.00, 40.95),
	(27, 27, 3, 'Comforter Cleaning', 'PCS', NULL, 1, 25.00, 25.00),
	(28, 28, 1, 'Wash and Fold', 'KG', 5.150, NULL, 6.50, 33.48),
	(29, 29, 2, 'Wash and Iron', 'KG', 5.450, NULL, 9.00, 49.05),
	(30, 30, 3, 'Comforter Cleaning', 'PCS', NULL, 4, 25.00, 100.00),
	(31, 31, 1, 'Wash and Fold', 'KG', 6.050, NULL, 6.50, 39.33),
	(32, 32, 2, 'Wash and Iron', 'KG', 6.350, NULL, 9.00, 57.15),
	(33, 33, 3, 'Comforter Cleaning', 'PCS', NULL, 3, 25.00, 75.00),
	(34, 34, 1, 'Wash and Fold', 'KG', 6.950, NULL, 6.50, 45.18),
	(35, 35, 2, 'Wash and Iron', 'KG', 1.250, NULL, 9.00, 11.25),
	(36, 36, 3, 'Comforter Cleaning', 'PCS', NULL, 2, 25.00, 50.00),
	(37, 37, 1, 'Wash and Fold', 'KG', 1.850, NULL, 6.50, 12.03),
	(38, 38, 2, 'Wash and Iron', 'KG', 2.150, NULL, 9.00, 19.35),
	(39, 39, 3, 'Comforter Cleaning', 'PCS', NULL, 1, 25.00, 25.00),
	(40, 40, 1, 'Wash and Fold', 'KG', 2.750, NULL, 6.50, 17.88),
	(41, 41, 2, 'Wash and Iron', 'KG', 3.050, NULL, 9.00, 27.45),
	(42, 42, 3, 'Comforter Cleaning', 'PCS', NULL, 4, 25.00, 100.00),
	(43, 43, 1, 'Wash and Fold', 'KG', 3.650, NULL, 6.50, 23.73),
	(44, 44, 2, 'Wash and Iron', 'KG', 3.950, NULL, 9.00, 35.55),
	(45, 45, 3, 'Comforter Cleaning', 'PCS', NULL, 3, 25.00, 75.00),
	(46, 46, 1, 'Wash and Fold', 'KG', 4.550, NULL, 6.50, 29.58),
	(47, 47, 2, 'Wash and Iron', 'KG', 4.850, NULL, 9.00, 43.65),
	(48, 48, 3, 'Comforter Cleaning', 'PCS', NULL, 2, 25.00, 50.00),
	(49, 49, 1, 'Wash and Fold', 'KG', 5.450, NULL, 6.50, 35.43),
	(50, 50, 2, 'Wash and Iron', 'KG', 5.750, NULL, 9.00, 51.75),
	(51, 51, 3, 'Comforter Cleaning', 'PCS', NULL, 1, 25.00, 25.00),
	(52, 52, 1, 'Wash and Fold', 'KG', 6.350, NULL, 6.50, 41.28),
	(53, 53, 2, 'Wash and Iron', 'KG', 6.650, NULL, 9.00, 59.85),
	(54, 54, 3, 'Comforter Cleaning', 'PCS', NULL, 4, 25.00, 100.00),
	(55, 55, 1, 'Wash and Fold', 'KG', 1.250, NULL, 6.50, 8.13),
	(56, 56, 2, 'Wash and Iron', 'KG', 1.550, NULL, 9.00, 13.95),
	(57, 57, 3, 'Comforter Cleaning', 'PCS', NULL, 3, 25.00, 75.00),
	(58, 58, 1, 'Wash and Fold', 'KG', 2.150, NULL, 6.50, 13.98),
	(59, 59, 2, 'Wash and Iron', 'KG', 2.450, NULL, 9.00, 22.05),
	(60, 60, 3, 'Comforter Cleaning', 'PCS', NULL, 2, 25.00, 50.00),
	(61, 61, 1, 'Wash and Fold', 'KG', 3.050, NULL, 6.50, 19.83),
	(62, 62, 2, 'Wash and Iron', 'KG', 3.350, NULL, 9.00, 30.15),
	(63, 63, 3, 'Comforter Cleaning', 'PCS', NULL, 1, 25.00, 25.00);

-- Dumping structure for table laundry_db.order_status_history
CREATE TABLE IF NOT EXISTS `order_status_history` (
  `history_id` int unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int unsigned NOT NULL,
  `previous_status` enum('RECEIVED','WASHING','DRYING','IRONING','READY_FOR_PICKUP','COLLECTED','CANCELLED') DEFAULT NULL,
  `new_status` enum('RECEIVED','WASHING','DRYING','IRONING','READY_FOR_PICKUP','COLLECTED','CANCELLED') NOT NULL,
  `changed_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `changed_by_employee_id` int unsigned DEFAULT NULL,
  `change_note` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`history_id`),
  KEY `fk_order_status_history_employee` (`changed_by_employee_id`),
  KEY `idx_order_status_history_order_time` (`order_id`,`changed_at`),
  CONSTRAINT `fk_order_status_history_employee` FOREIGN KEY (`changed_by_employee_id`) REFERENCES `employees` (`employee_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_order_status_history_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=79 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table laundry_db.order_status_history: ~60 rows (approximately)
INSERT INTO `order_status_history` (`history_id`, `order_id`, `previous_status`, `new_status`, `changed_at`, `changed_by_employee_id`, `change_note`) VALUES
	(1, 1, NULL, 'DRYING', '2026-12-05 17:14:49', 1, 'Initial demo order status.'),
	(2, 2, NULL, 'WASHING', '2026-11-22 17:14:49', 1, 'Initial demo order status.'),
	(3, 3, NULL, 'READY_FOR_PICKUP', '2026-12-05 17:14:49', 1, 'Initial demo order status.'),
	(4, 4, NULL, 'COLLECTED', '2026-11-29 17:14:49', 1, 'Initial demo order status.'),
	(5, 5, NULL, 'RECEIVED', '2026-12-07 17:14:49', 1, 'Initial demo order status.'),
	(6, 6, NULL, 'CANCELLED', '2026-12-01 17:14:49', 1, 'Initial demo order status.'),
	(7, 7, NULL, 'COLLECTED', '2026-12-03 17:14:49', 1, 'Initial demo order status.'),
	(8, 8, NULL, 'IRONING', '2026-12-06 17:14:49', 1, 'Initial demo order status.'),
	(9, 9, NULL, 'WASHING', '2026-12-06 17:14:49', 1, 'Initial demo order status.'),
	(10, 10, NULL, 'RECEIVED', '2026-11-27 17:14:49', 1, 'Initial demo order status.'),
	(11, 11, NULL, 'IRONING', '2026-12-07 17:14:49', 1, 'Initial demo order status.'),
	(12, 12, NULL, 'READY_FOR_PICKUP', '2026-12-04 17:14:49', 1, 'Initial demo order status.'),
	(16, 16, NULL, 'RECEIVED', '2026-11-30 17:39:03', 1, 'Initial extended demo status.'),
	(17, 17, NULL, 'WASHING', '2026-11-23 17:39:03', 1, 'Initial extended demo status.'),
	(18, 18, NULL, 'DRYING', '2026-11-16 17:39:03', 1, 'Initial extended demo status.'),
	(19, 19, NULL, 'IRONING', '2026-11-09 17:39:03', 1, 'Initial extended demo status.'),
	(20, 20, NULL, 'READY_FOR_PICKUP', '2026-11-02 17:39:03', 1, 'Initial extended demo status.'),
	(21, 21, NULL, 'COLLECTED', '2026-10-26 17:39:03', 1, 'Initial extended demo status.'),
	(22, 22, NULL, 'CANCELLED', '2026-10-19 17:39:03', 1, 'Initial extended demo status.'),
	(23, 23, NULL, 'RECEIVED', '2026-10-12 17:39:03', 1, 'Initial extended demo status.'),
	(24, 24, NULL, 'WASHING', '2026-12-04 17:39:03', 1, 'Initial extended demo status.'),
	(25, 25, NULL, 'DRYING', '2026-11-27 17:39:03', 1, 'Initial extended demo status.'),
	(26, 26, NULL, 'IRONING', '2026-11-20 17:39:03', 1, 'Initial extended demo status.'),
	(27, 27, NULL, 'READY_FOR_PICKUP', '2026-11-13 17:39:03', 1, 'Initial extended demo status.'),
	(28, 28, NULL, 'COLLECTED', '2026-11-06 17:39:03', 1, 'Initial extended demo status.'),
	(29, 29, NULL, 'CANCELLED', '2026-10-30 17:39:03', 1, 'Initial extended demo status.'),
	(30, 30, NULL, 'RECEIVED', '2026-10-23 17:39:03', 1, 'Initial extended demo status.'),
	(31, 31, NULL, 'WASHING', '2026-10-16 17:39:03', 1, 'Initial extended demo status.'),
	(32, 32, NULL, 'DRYING', '2026-10-09 17:39:03', 1, 'Initial extended demo status.'),
	(33, 33, NULL, 'IRONING', '2026-12-01 17:39:03', 1, 'Initial extended demo status.'),
	(34, 34, NULL, 'READY_FOR_PICKUP', '2026-11-24 17:39:03', 1, 'Initial extended demo status.'),
	(35, 35, NULL, 'COLLECTED', '2026-11-17 17:39:03', 1, 'Initial extended demo status.'),
	(36, 36, NULL, 'CANCELLED', '2026-11-10 17:39:03', 1, 'Initial extended demo status.'),
	(37, 37, NULL, 'RECEIVED', '2026-11-03 17:39:03', 1, 'Initial extended demo status.'),
	(38, 38, NULL, 'WASHING', '2026-10-27 17:39:03', 1, 'Initial extended demo status.'),
	(39, 39, NULL, 'DRYING', '2026-10-20 17:39:03', 1, 'Initial extended demo status.'),
	(40, 40, NULL, 'IRONING', '2026-10-13 17:39:03', 1, 'Initial extended demo status.'),
	(41, 41, NULL, 'READY_FOR_PICKUP', '2026-12-05 17:39:03', 1, 'Initial extended demo status.'),
	(42, 42, NULL, 'COLLECTED', '2026-11-28 17:39:03', 1, 'Initial extended demo status.'),
	(43, 43, NULL, 'CANCELLED', '2026-11-21 17:39:03', 1, 'Initial extended demo status.'),
	(44, 44, NULL, 'RECEIVED', '2026-11-14 17:39:03', 1, 'Initial extended demo status.'),
	(45, 45, NULL, 'WASHING', '2026-11-07 17:39:03', 1, 'Initial extended demo status.'),
	(46, 46, NULL, 'DRYING', '2026-10-31 17:39:03', 1, 'Initial extended demo status.'),
	(47, 47, NULL, 'IRONING', '2026-10-24 17:39:03', 1, 'Initial extended demo status.'),
	(48, 48, NULL, 'READY_FOR_PICKUP', '2026-10-17 17:39:03', 1, 'Initial extended demo status.'),
	(49, 49, NULL, 'COLLECTED', '2026-10-10 17:39:03', 1, 'Initial extended demo status.'),
	(50, 50, NULL, 'CANCELLED', '2026-12-02 17:39:03', 1, 'Initial extended demo status.'),
	(51, 51, NULL, 'RECEIVED', '2026-11-25 17:39:03', 1, 'Initial extended demo status.'),
	(52, 52, NULL, 'WASHING', '2026-11-18 17:39:03', 1, 'Initial extended demo status.'),
	(53, 53, NULL, 'DRYING', '2026-11-11 17:39:03', 1, 'Initial extended demo status.'),
	(54, 54, NULL, 'IRONING', '2026-11-04 17:39:03', 1, 'Initial extended demo status.'),
	(55, 55, NULL, 'READY_FOR_PICKUP', '2026-10-28 17:39:03', 1, 'Initial extended demo status.'),
	(56, 56, NULL, 'COLLECTED', '2026-10-21 17:39:03', 1, 'Initial extended demo status.'),
	(57, 57, NULL, 'CANCELLED', '2026-10-14 17:39:03', 1, 'Initial extended demo status.'),
	(58, 58, NULL, 'RECEIVED', '2026-12-06 17:39:03', 1, 'Initial extended demo status.'),
	(59, 59, NULL, 'WASHING', '2026-11-29 17:39:03', 1, 'Initial extended demo status.'),
	(60, 60, NULL, 'DRYING', '2026-11-22 17:39:03', 1, 'Initial extended demo status.'),
	(61, 61, NULL, 'IRONING', '2026-11-15 17:39:03', 1, 'Initial extended demo status.'),
	(62, 62, NULL, 'READY_FOR_PICKUP', '2026-11-08 17:39:03', 1, 'Initial extended demo status.'),
	(63, 63, NULL, 'COLLECTED', '2026-11-01 17:39:03', 1, 'Initial extended demo status.');

-- Dumping structure for table laundry_db.payments
CREATE TABLE IF NOT EXISTS `payments` (
  `payment_id` int unsigned NOT NULL AUTO_INCREMENT,
  `order_id` int unsigned NOT NULL,
  `payment_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `payment_method` enum('CASH','CARD','BANK_TRANSFER','E_WALLET','OTHER') NOT NULL,
  `amount_paid` decimal(12,2) NOT NULL,
  `payment_reference` varchar(100) DEFAULT NULL,
  `recorded_by_employee_id` int unsigned DEFAULT NULL,
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `uq_payments_order` (`order_id`),
  UNIQUE KEY `uq_payments_reference` (`payment_reference`),
  KEY `fk_payments_employee` (`recorded_by_employee_id`),
  CONSTRAINT `fk_payments_employee` FOREIGN KEY (`recorded_by_employee_id`) REFERENCES `employees` (`employee_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `chk_payments_amount` CHECK ((`amount_paid` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table laundry_db.payments: ~9 rows (approximately)
INSERT INTO `payments` (`payment_id`, `order_id`, `payment_date`, `payment_method`, `amount_paid`, `payment_reference`, `recorded_by_employee_id`) VALUES
	(1, 7, '2026-12-03 17:14:49', 'CASH', 25.00, 'DEMO-PAY-2606', 1),
	(2, 4, '2026-11-29 17:14:49', 'E_WALLET', 18.00, 'DEMO-PAY-2611', 1),
	(4, 21, '2026-10-26 17:39:03', 'E_WALLET', 75.00, 'DEMO-PAY-2706', 1),
	(5, 28, '2026-11-06 17:39:03', 'CARD', 33.48, 'DEMO-PAY-2713', 1),
	(6, 35, '2026-11-17 17:39:03', 'E_WALLET', 11.25, 'DEMO-PAY-2720', 1),
	(7, 42, '2026-11-28 17:39:03', 'CARD', 100.00, 'DEMO-PAY-2727', 1),
	(8, 49, '2026-10-10 17:39:03', 'E_WALLET', 35.43, 'DEMO-PAY-2734', 1),
	(9, 56, '2026-10-21 17:39:03', 'CARD', 13.95, 'DEMO-PAY-2741', 1),
	(10, 63, '2026-11-01 17:39:03', 'E_WALLET', 25.00, 'DEMO-PAY-2748', 1);

-- Order-summary demo states. These updates only target sample references.
UPDATE orders o
JOIN customers c ON c.email = 'aisyah.rahman@example.test'
SET o.customer_id = c.customer_id, o.order_date = '2026-12-08 01:15:00',
    o.created_at = '2026-12-08 01:15:00', o.due_at = '2026-12-09 23:00:00',
    o.total_amount = 45.00, o.status = 'RECEIVED', o.payment_method = 'BANK_TRANSFER',
    o.handover_method = 'SHOP', o.scheduled_at = '2026-12-09 11:00:00',
    o.scheduled_slot = '11:00 - 13:00', o.delivery_address = NULL, o.is_express = FALSE,
    o.delivery_fee = 0.00, o.promo_code = NULL, o.promo_discount = 0.00, o.turnaround_hours = 36
WHERE o.order_reference = 'DEMO-2602';

UPDATE order_details d
JOIN orders o ON o.order_id = d.order_id AND o.order_reference = 'DEMO-2602'
JOIN services s ON s.service_name = 'Wash and Iron'
SET d.service_id = s.service_id, d.service_name_at_order = s.service_name,
    d.billing_unit_at_order = 'KG', d.weight_kg = 5.000, d.quantity_pcs = NULL,
    d.unit_price_at_order = 9.00, d.total_price = 45.00;

UPDATE orders o
JOIN customers c ON c.email = 'aisyah.rahman@example.test'
SET o.customer_id = c.customer_id, o.order_date = '2026-12-08 01:15:00',
    o.created_at = '2026-12-08 01:15:00', o.due_at = '2026-12-10 09:00:00',
    o.total_amount = 76.20, o.status = 'WASHING', o.payment_method = 'E_WALLET',
    o.handover_method = 'DELIVERY', o.scheduled_at = '2026-12-09 09:00:00',
    o.scheduled_slot = '09:00 - 11:00',
    o.delivery_address = 'No. 12, Jalan Bangi 3/2, Bandar Baru Bangi, 43650 Selangor',
    o.is_express = TRUE, o.delivery_fee = 6.00, o.promo_code = 'FRESH10',
    o.promo_discount = 7.80, o.turnaround_hours = 24
WHERE o.order_reference = 'DEMO-2603';

UPDATE order_details d
JOIN orders o ON o.order_id = d.order_id AND o.order_reference = 'DEMO-2603'
JOIN services s ON s.service_name = 'Wash and Fold'
SET d.service_id = s.service_id, d.service_name_at_order = s.service_name,
    d.billing_unit_at_order = 'KG', d.weight_kg = 8.000, d.quantity_pcs = NULL,
    d.unit_price_at_order = 6.50, d.total_price = 52.00;

UPDATE order_status_history h
JOIN orders o ON o.order_id = h.order_id
SET h.previous_status = NULL, h.new_status = 'RECEIVED',
    h.changed_at = o.order_date, h.change_note = 'Order placed.'
WHERE o.order_reference IN ('DEMO-2602', 'DEMO-2603');

INSERT INTO order_status_history
    (order_id, previous_status, new_status, changed_at, changed_by_employee_id, change_note)
SELECT o.order_id, 'RECEIVED', 'WASHING', '2026-12-08 01:40:00', o.employee_id,
       'Laundry picked up and washing started.'
FROM orders o
WHERE o.order_reference = 'DEMO-2603'
  AND NOT EXISTS (
      SELECT 1 FROM order_status_history h
      WHERE h.order_id = o.order_id AND h.new_status = 'WASHING'
  );

UPDATE payments p
JOIN orders o ON o.order_id = p.order_id AND o.order_reference = 'DEMO-2603'
SET p.payment_date = '2026-12-08 01:18:00', p.payment_method = 'E_WALLET',
    p.amount_paid = 76.20, p.payment_reference = 'DEMO-PAY-2603';

INSERT INTO payments
    (order_id, payment_date, payment_method, amount_paid, payment_reference, recorded_by_employee_id)
SELECT o.order_id, '2026-12-08 01:18:00', 'E_WALLET', 76.20, 'DEMO-PAY-2603', o.employee_id
FROM orders o
WHERE o.order_reference = 'DEMO-2603'
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id);

-- Dumping structure for table laundry_db.services
CREATE TABLE IF NOT EXISTS `services` (
  `service_id` int unsigned NOT NULL AUTO_INCREMENT,
  `service_name` varchar(120) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `billing_unit` enum('KG','PCS') NOT NULL,
  `service_price` decimal(10,2) NOT NULL,
  `estimated_hours` smallint unsigned DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`service_id`),
  UNIQUE KEY `uq_services_name` (`service_name`),
  CONSTRAINT `chk_services_price` CHECK ((`service_price` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table laundry_db.services: ~3 rows (approximately)
INSERT INTO `services` (`service_id`, `service_name`, `description`, `billing_unit`, `service_price`, `estimated_hours`, `is_active`, `created_at`, `updated_at`) VALUES
	(1, 'Wash and Fold', 'Everyday laundry washed, dried, and neatly folded.', 'KG', 6.50, 24, 1, '2026-12-07 07:36:56', '2026-12-07 07:36:56'),
	(2, 'Wash and Iron', 'Laundry washed and ironed, ready to wear.', 'KG', 9.00, 36, 1, '2026-12-07 07:36:56', '2026-12-07 07:36:56'),
	(3, 'Comforter Cleaning', 'Cleaning for comforters and blankets.', 'PCS', 25.00, 48, 1, '2026-12-07 07:36:56', '2026-12-07 07:36:56');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
-- Complete demo order timelines so completed stages have recorded timestamps.
-- Real orders require actual status events and are intentionally untouched.
UPDATE order_status_history h
JOIN orders o ON o.order_id = h.order_id
SET h.changed_at = DATE_ADD(o.order_date, INTERVAL CASE o.status
        WHEN 'WASHING' THEN 1 WHEN 'DRYING' THEN 4 WHEN 'IRONING' THEN 12
        WHEN 'READY_FOR_PICKUP' THEN 36 WHEN 'COLLECTED' THEN 48 ELSE 0
    END HOUR),
    h.change_note = CASE o.status
        WHEN 'WASHING' THEN 'Washing started.' WHEN 'DRYING' THEN 'Drying started.'
        WHEN 'IRONING' THEN 'Ironing started.' WHEN 'READY_FOR_PICKUP' THEN 'Ready for pickup.'
        WHEN 'COLLECTED' THEN 'Order collected.' ELSE h.change_note
    END
WHERE o.order_reference LIKE 'DEMO-%'
  AND o.status IN ('WASHING', 'DRYING', 'IRONING', 'READY_FOR_PICKUP', 'COLLECTED')
  AND h.new_status = o.status AND h.changed_at = o.order_date;

INSERT INTO order_status_history
    (order_id, previous_status, new_status, changed_at, changed_by_employee_id, change_note)
SELECT o.order_id,
       CASE stage.status_code WHEN 'RECEIVED' THEN NULL ELSE stage.previous_status END,
       stage.status_code,
       DATE_ADD(o.order_date, INTERVAL stage.hours_after_order HOUR),
       o.employee_id,
       stage.change_note
FROM orders o
JOIN (
    SELECT 'RECEIVED' AS status_code, NULL AS previous_status, 0 AS stage_rank,
           0 AS hours_after_order, 'Order received.' AS change_note
    UNION ALL SELECT 'WASHING', 'RECEIVED', 1, 1, 'Washing started.'
    UNION ALL SELECT 'DRYING', 'WASHING', 2, 4, 'Drying started.'
    UNION ALL SELECT 'IRONING', 'DRYING', 3, 12, 'Ironing started.'
    UNION ALL SELECT 'READY_FOR_PICKUP', 'IRONING', 4, 36, 'Ready for pickup.'
    UNION ALL SELECT 'COLLECTED', 'READY_FOR_PICKUP', 5, 48, 'Order collected.'
) AS stage
    ON CASE o.status
        WHEN 'RECEIVED' THEN 0 WHEN 'WASHING' THEN 1 WHEN 'DRYING' THEN 2
        WHEN 'IRONING' THEN 3 WHEN 'READY_FOR_PICKUP' THEN 4 WHEN 'COLLECTED' THEN 5
        ELSE -1
    END >= stage.stage_rank
WHERE o.order_reference LIKE 'DEMO-%'
  AND NOT EXISTS (
      SELECT 1 FROM order_status_history existing
      WHERE existing.order_id = o.order_id AND existing.new_status = stage.status_code
  );

/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
