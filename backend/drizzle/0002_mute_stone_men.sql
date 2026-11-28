CREATE TABLE `transactions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`account_id` varchar(36),
	`type` enum('income','expense','transfer','saving','tax','security') NOT NULL,
	`description` varchar(200) NOT NULL,
	`category` varchar(80),
	`amount` decimal(14,2) NOT NULL,
	`currency` char(3) NOT NULL DEFAULT 'MXN',
	`occurred_at` datetime(3) NOT NULL,
	`agent` varchar(40),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `transactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `transactions_user_occurred_idx` ON `transactions` (`user_id`,`occurred_at`);