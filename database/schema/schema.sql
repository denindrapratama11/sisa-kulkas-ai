-- ===================================================
-- Skema Database: sisa_kulkas (MySQL / phpMyAdmin)
-- ===================================================

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS favorites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    recipe_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_recipe (user_id, recipe_id),
    CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS auth_limits (
    key_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    hits INT UNSIGNED NOT NULL,
    expiry BIGINT UNSIGNED NOT NULL,
    INDEX (expiry)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auth_recovery (
    digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    uid INT NOT NULL UNIQUE,
    binding CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    expiry BIGINT UNSIGNED NOT NULL,
    INDEX (expiry)
) ENGINE=InnoDB;
