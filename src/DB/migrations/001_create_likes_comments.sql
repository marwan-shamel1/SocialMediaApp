CREATE TABLE IF NOT EXISTS `likes` (
    `l_user_id` INT(11) NOT NULL,
    `l_blog_id` INT(11) NOT NULL,
    `l_createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`l_user_id`, `l_blog_id`),
    KEY `idx_likes_blog_id` (`l_blog_id`),
    CONSTRAINT `fk_likes_user`
        FOREIGN KEY (`l_user_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_likes_blog`
        FOREIGN KEY (`l_blog_id`) REFERENCES `blogs` (`b_id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `comments` (
    `c_id` INT(11) NOT NULL AUTO_INCREMENT,
    `c_content` VARCHAR(2000) NOT NULL,
    `c_user_id` INT(11) NOT NULL,
    `c_blog_id` INT(11) NOT NULL,
    `c_createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `c_updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`c_id`),
    KEY `idx_comments_blog_created` (`c_blog_id`, `c_createdAt`, `c_id`),
    KEY `idx_comments_user_id` (`c_user_id`),
    CONSTRAINT `fk_comments_user`
        FOREIGN KEY (`c_user_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_comments_blog`
        FOREIGN KEY (`c_blog_id`) REFERENCES `blogs` (`b_id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
