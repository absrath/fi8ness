CREATE TABLE `attendance_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`memberId` int NOT NULL,
	`checkinAt` timestamp NOT NULL DEFAULT (now()),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendance_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `billing` (
	`id` int AUTO_INCREMENT NOT NULL,
	`memberId` int NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`status` enum('paid','pending','overdue') NOT NULL DEFAULT 'pending',
	`dueDate` timestamp,
	`paidAt` timestamp,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `billing_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `caloric_overrides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` float NOT NULL,
	`description` text,
	`enabled` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `caloric_overrides_id` PRIMARY KEY(`id`),
	CONSTRAINT `caloric_overrides_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(500) NOT NULL,
	`channel` enum('Email','WhatsApp','SMS','Push') NOT NULL,
	`audience` varchar(255),
	`body` text,
	`status` enum('draft','sent','scheduled') NOT NULL DEFAULT 'draft',
	`reach` int DEFAULT 0,
	`sentAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `campaigns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contact_submissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`subject` varchar(500),
	`message` text NOT NULL,
	`email` varchar(320),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contact_submissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `coupons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(100) NOT NULL,
	`discountType` enum('percent','flat') NOT NULL DEFAULT 'percent',
	`discountValue` float NOT NULL,
	`expiryDate` timestamp,
	`usageLimit` int DEFAULT 100,
	`usageCount` int DEFAULT 0,
	`active` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `coupons_id` PRIMARY KEY(`id`),
	CONSTRAINT `coupons_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `daily_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`memberId` int NOT NULL,
	`loggedItems` text,
	`totalCalories` float DEFAULT 0,
	`totalProtein` float DEFAULT 0,
	`totalCarbs` float DEFAULT 0,
	`totalFats` float DEFAULT 0,
	`rawInput` text,
	`loggedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `food_lexicon` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`aliases` text,
	`category` varchar(100),
	`region` enum('Indian','Global') NOT NULL DEFAULT 'Global',
	`caloriesPer100g` float NOT NULL,
	`proteinPer100g` float DEFAULT 0,
	`carbsPer100g` float DEFAULT 0,
	`fatsPer100g` float DEFAULT 0,
	`defaultServingG` float DEFAULT 100,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `food_lexicon_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gym_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `gym_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `gym_settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`profileId` int,
	`name` varchar(255) NOT NULL,
	`email` varchar(320),
	`phone` varchar(30),
	`age` int,
	`plan` enum('Basic','Premium','Elite') NOT NULL DEFAULT 'Basic',
	`status` enum('active','inactive','expired') NOT NULL DEFAULT 'active',
	`joinDate` timestamp DEFAULT (now()),
	`membershipEnd` timestamp,
	`weight` float,
	`goal` text,
	`notes` text,
	`retentionAlert` boolean DEFAULT false,
	`visits` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `members_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`passwordHash` varchar(255),
	`role` enum('member','partner_admin','developer') NOT NULL DEFAULT 'member',
	`name` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp,
	CONSTRAINT `profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `profiles_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `trial_leads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`source` varchar(100) DEFAULT 'landing_page',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trial_leads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `workout_plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`memberId` int,
	`dayOfWeek` enum('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday') NOT NULL,
	`exercises` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `workout_plans_id` PRIMARY KEY(`id`)
);
