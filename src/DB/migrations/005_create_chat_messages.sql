CREATE TABLE IF NOT EXISTS `chat_messages` (
    `cm_id` INT(11) NOT NULL AUTO_INCREMENT,
    `cm_sender_id` INT(11) NOT NULL,
    `cm_recipient_id` INT(11) NOT NULL,
    `cm_content` VARCHAR(5000) NOT NULL,
    `cm_createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`cm_id`),
    KEY `idx_chat_sender_recipient_id` (`cm_sender_id`, `cm_recipient_id`, `cm_id`),
    KEY `idx_chat_recipient_sender_id` (`cm_recipient_id`, `cm_sender_id`, `cm_id`),
    CONSTRAINT `fk_chat_sender`
        FOREIGN KEY (`cm_sender_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_chat_recipient`
        FOREIGN KEY (`cm_recipient_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
