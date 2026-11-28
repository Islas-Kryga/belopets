CREATE TABLE `accounts` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`kind` enum('debito','ahorro','impuestos','emergencias','tarjeta') NOT NULL,
	`alias` varchar(80) NOT NULL,
	`currency` char(3) NOT NULL DEFAULT 'MXN',
	`balance` decimal(14,2) NOT NULL DEFAULT '0.00',
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `accounts_user_kind_uq` UNIQUE(`user_id`,`kind`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(64) NOT NULL,
	`email` varchar(255) NOT NULL,
	`display_name` varchar(120) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_uq` UNIQUE(`email`)
);
--> statement-breakpoint
-- AJUSTE MANUAL: `user_subagents` ya tiene filas con user_id = 'general'.
-- Este usuario debe existir antes de crear el FK de la línea siguiente.
INSERT INTO `users` (`id`, `email`, `display_name`) VALUES ('general', 'general@belo.local', 'Usuario general');--> statement-breakpoint
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `accounts_user_idx` ON `accounts` (`user_id`);--> statement-breakpoint
ALTER TABLE `user_subagents` ADD CONSTRAINT `user_subagents_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;