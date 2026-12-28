CREATE TABLE `solos` (
	`player` integer NOT NULL,
	`game` text NOT NULL,
	`version` integer NOT NULL,
	`data` text,
	`at` integer NOT NULL,
	PRIMARY KEY(`player`, `game`)
);
