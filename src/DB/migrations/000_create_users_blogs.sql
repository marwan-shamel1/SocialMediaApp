CREATE TABLE IF NOT EXISTS `user` (
    `u_id` INT(11) NOT NULL AUTO_INCREMENT,
    `u_firstName` VARCHAR(255) NOT NULL,
    `u_middleName` VARCHAR(255) NOT NULL,
    `u_lastName` VARCHAR(255) NOT NULL,
    `u_email` VARCHAR(255) NOT NULL,
    `u_password` VARCHAR(255) NOT NULL,
    `u_gender` ENUM('male', 'female') NOT NULL DEFAULT 'male',
    `u_DOB` DATE DEFAULT NULL,
    `u_createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `u_updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`u_id`),
    UNIQUE KEY `uq_user_email` (`u_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `blogs` (
    `b_id` INT(11) NOT NULL AUTO_INCREMENT,
    `b_title` VARCHAR(1000) NOT NULL,
    `b_content` VARCHAR(6000) NOT NULL,
    `b_author_id` INT(11) NOT NULL,
    `b_createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `b_updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`b_id`),
    KEY `idx_blogs_author_created` (`b_author_id`, `b_createdAt`),
    CONSTRAINT `fk_blogs_author`
        FOREIGN KEY (`b_author_id`) REFERENCES `user` (`u_id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
