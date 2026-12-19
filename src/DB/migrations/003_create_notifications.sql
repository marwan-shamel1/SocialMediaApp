CREATE TABLE IF NOT EXISTS `notifications` (
    `n_id` INT(11) NOT NULL AUTO_INCREMENT,
    `n_recipient_id` INT(11) NOT NULL,
    `n_actor_id` INT(11) NOT NULL,
    `n_type` ENUM('follow', 'like', 'comment') NOT NULL,
    `n_blog_id` INT(11) DEFAULT NULL,
    `n_comment_id` INT(11) DEFAULT NULL,
    `n_isRead` TINYINT(1) NOT NULL DEFAULT 0,
    `n_createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`n_id`),
    KEY `idx_notifications_recipient_read_created` (`n_recipient_id`, `n_isRead`, `n_createdAt`, `n_id`),
    KEY `idx_notifications_actor` (`n_actor_id`),
    CONSTRAINT `fk_notifications_recipient`
        FOREIGN KEY (`n_recipient_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE,
    CONSTRAINT `fk_notifications_actor`
        FOREIGN KEY (`n_actor_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE,
    CONSTRAINT `fk_notifications_blog`
        FOREIGN KEY (`n_blog_id`) REFERENCES `blogs` (`b_id`)
        ON DELETE CASCADE,
    CONSTRAINT `fk_notifications_comment`
        FOREIGN KEY (`n_comment_id`) REFERENCES `comments` (`c_id`)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
