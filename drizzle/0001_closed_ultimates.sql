CREATE TABLE `auditLog` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`action` varchar(100) NOT NULL,
	`entityType` varchar(50) NOT NULL,
	`entityId` int,
	`changes` json,
	`ipAddress` varchar(45),
	`userAgent` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `auditLog_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dailyPrices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fishTypeId` int NOT NULL,
	`date` varchar(10) NOT NULL,
	`pricePerKg` decimal(10,2) NOT NULL,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dailyPrices_id` PRIMARY KEY(`id`),
	CONSTRAINT `unique_date_fish` UNIQUE(`fishTypeId`,`date`)
);
--> statement-breakpoint
CREATE TABLE `fishTypes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameAr` varchar(255) NOT NULL,
	`nameEn` varchar(255) NOT NULL,
	`code` varchar(50) NOT NULL,
	`description` text,
	`minStockAlertKg` decimal(10,3) NOT NULL DEFAULT '0',
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `fishTypes_id` PRIMARY KEY(`id`),
	CONSTRAINT `fishTypes_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `inventory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fishTypeId` int NOT NULL,
	`quantityKg` decimal(12,3) NOT NULL DEFAULT '0',
	`lastUpdated` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_id` PRIMARY KEY(`id`),
	CONSTRAINT `inventory_fishTypeId_unique` UNIQUE(`fishTypeId`)
);
--> statement-breakpoint
CREATE TABLE `inventoryMovements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fishTypeId` int NOT NULL,
	`movementType` enum('sale','purchase','adjustment','waste','return') NOT NULL,
	`quantityKg` decimal(12,3) NOT NULL,
	`referenceId` varchar(100),
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inventoryMovements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invoiceItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoiceId` int NOT NULL,
	`fishTypeId` int NOT NULL,
	`quantityKg` decimal(10,3) NOT NULL,
	`pricePerKg` decimal(10,2) NOT NULL,
	`subtotalSAR` decimal(12,2) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invoiceItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invoiceServices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoiceId` int NOT NULL,
	`serviceId` int NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`price` decimal(10,2) NOT NULL,
	`subtotalSAR` decimal(12,2) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invoiceServices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`invoiceNumber` varchar(50) NOT NULL,
	`cashierId` int NOT NULL,
	`totalAmountSAR` decimal(12,2) NOT NULL,
	`paymentMethod` enum('cash','card','transfer','other') NOT NULL,
	`status` enum('pending','completed','cancelled','refunded') NOT NULL DEFAULT 'pending',
	`customerPhone` varchar(20),
	`customerName` varchar(255),
	`receiptUrl` varchar(500),
	`qrCode` longtext,
	`whatsappSent` boolean NOT NULL DEFAULT false,
	`whatsappSentAt` timestamp,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `invoices_id` PRIMARY KEY(`id`),
	CONSTRAINT `invoices_invoiceNumber_unique` UNIQUE(`invoiceNumber`)
);
--> statement-breakpoint
CREATE TABLE `printerDevices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameAr` varchar(255) NOT NULL,
	`nameEn` varchar(255) NOT NULL,
	`printerType` enum('cashier','kitchen') NOT NULL,
	`connectionType` enum('usb','network') NOT NULL,
	`connectionString` varchar(255) NOT NULL,
	`model` varchar(100),
	`isActive` boolean NOT NULL DEFAULT true,
	`lastConnectionCheck` timestamp,
	`isConnected` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `printerDevices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `scaleDevices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameAr` varchar(255) NOT NULL,
	`nameEn` varchar(255) NOT NULL,
	`deviceType` enum('usb','serial','network') NOT NULL,
	`connectionString` varchar(255) NOT NULL,
	`model` varchar(100),
	`isActive` boolean NOT NULL DEFAULT true,
	`lastConnectionCheck` timestamp,
	`isConnected` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `scaleDevices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `scheduledReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reportType` enum('daily','weekly','monthly') NOT NULL,
	`frequency` varchar(50) NOT NULL,
	`recipientPhone` varchar(20) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastRunAt` timestamp,
	`nextRunAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `scheduledReports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `services` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameAr` varchar(255) NOT NULL,
	`nameEn` varchar(255) NOT NULL,
	`price` decimal(10,2) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `services_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `systemSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`restaurantNameAr` varchar(255) NOT NULL,
	`restaurantNameEn` varchar(255) NOT NULL,
	`restaurantPhone` varchar(20) NOT NULL,
	`restaurantEmail` varchar(255),
	`restaurantAddress` text,
	`taxNumber` varchar(50),
	`licenseNumber` varchar(50),
	`logoUrl` varchar(500),
	`currency` varchar(3) NOT NULL DEFAULT 'SAR',
	`language` varchar(10) NOT NULL DEFAULT 'ar',
	`timezone` varchar(50) NOT NULL DEFAULT 'Asia/Riyadh',
	`whatsappBusinessPhoneId` varchar(100),
	`whatsappAccessToken` varchar(500),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `systemSettings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `whatsappMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`messageType` enum('receipt','daily_report','weekly_report','monthly_report','alert') NOT NULL,
	`recipientPhone` varchar(20) NOT NULL,
	`invoiceId` int,
	`messageContent` longtext,
	`mediaUrl` varchar(500),
	`status` enum('pending','sent','failed','delivered') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`sentAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `whatsappMessages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('cashier','manager','owner','admin') NOT NULL DEFAULT 'cashier';--> statement-breakpoint
ALTER TABLE `users` ADD `isActive` boolean DEFAULT true NOT NULL;