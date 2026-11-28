CREATE TABLE `user_subagents` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`slug` varchar(64) NOT NULL,
	`display_name` varchar(120) NOT NULL,
	`description` varchar(500) NOT NULL,
	`system_prompt` text NOT NULL,
	`tools` json NOT NULL,
	`img` varchar(500),
	`model` varchar(100) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `user_subagents_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_subagents_user_slug_uq` UNIQUE(`user_id`,`slug`)
);
--> statement-breakpoint
CREATE INDEX `user_subagents_user_active_idx` ON `user_subagents` (`user_id`,`is_active`);