CREATE TABLE IF NOT EXISTS `follows` (
    `f_follower_id` INT(11) NOT NULL,
    `f_following_id` INT(11) NOT NULL,
    `f_createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`f_follower_id`, `f_following_id`),
    KEY `idx_follows_following_id` (`f_following_id`),
    CONSTRAINT `chk_follows_not_self` CHECK (`f_follower_id` <> `f_following_id`),
    CONSTRAINT `fk_follows_follower`
        FOREIGN KEY (`f_follower_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE,
    CONSTRAINT `fk_follows_following`
        FOREIGN KEY (`f_following_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
