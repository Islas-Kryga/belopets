ALTER TABLE `transactions` ADD `status` enum('done','rejected','undone') DEFAULT 'done' NOT NULL;--> statement-breakpoint
ALTER TABLE `transactions` ADD `note` varchar(300);