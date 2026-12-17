
-- ============================================
-- BASE DE DONNEES : SITE_VOTE_IGL
-- VERSION CORRIGEE
-- ============================================

CREATE DATABASE IF NOT EXISTS `site_vote_igl`
DEFAULT CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE `site_vote_igl`;

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- Désactivation temporaire des clés étrangères
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================
-- SUPPRESSION DES ANCIENNES TABLES
-- ============================================

DROP TABLE IF EXISTS `votes`;
DROP TABLE IF EXISTS `candidats`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `administrateurs`;

-- ============================================
-- TABLE : ADMINISTRATEURS
-- ============================================

CREATE TABLE `administrateurs` (
    `id_admin` INT NOT NULL AUTO_INCREMENT,
    `identifiant_connexion` VARCHAR(60) NOT NULL,
    `mot_de_passe_hash` VARCHAR(255) NOT NULL,
    `role_admin` VARCHAR(40) NOT NULL DEFAULT 'admin',

    PRIMARY KEY (`id_admin`),
    UNIQUE KEY `identifiant_connexion` (`identifiant_connexion`)

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLE : CATEGORIES
-- ============================================

CREATE TABLE `categories` (
    `id_categorie` INT NOT NULL AUTO_INCREMENT,
    `nom_categorie` VARCHAR(100) NOT NULL,
    `votes_ouverts` TINYINT(1) NOT NULL DEFAULT 1,

    PRIMARY KEY (`id_categorie`),
    UNIQUE KEY `nom_categorie` (`nom_categorie`)

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLE : CANDIDATS
-- ============================================

CREATE TABLE `candidats` (
    `id_candidat` INT NOT NULL AUTO_INCREMENT,
    `id_categorie` INT NOT NULL,
    `nom_affiche` VARCHAR(120) NOT NULL,
    `info_complementaire` VARCHAR(150) DEFAULT NULL,
    `photo_url` VARCHAR(255) NOT NULL,
    `est_actif` TINYINT(1) NOT NULL DEFAULT 1,

    PRIMARY KEY (`id_candidat`),

    KEY `fk_candidat_categorie` (`id_categorie`),

    -- Nécessaire pour la clé étrangère composée des votes
    UNIQUE KEY `uq_candidat_categorie`
    (`id_candidat`, `id_categorie`),

    CONSTRAINT `fk_candidat_categorie`
    FOREIGN KEY (`id_categorie`)
    REFERENCES `categories` (`id_categorie`)
    ON DELETE CASCADE
    ON UPDATE CASCADE

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLE : VOTES
-- ============================================

CREATE TABLE `votes` (
    `id_vote` INT NOT NULL AUTO_INCREMENT,
    `id_candidat` INT NOT NULL,
    `id_categorie` INT NOT NULL,
    `ip_votant` VARCHAR(45) DEFAULT NULL,
    `date_heure_vote` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id_vote`),

    KEY `idx_vote_categorie_candidat`
    (`id_categorie`, `id_candidat`),

    KEY `idx_vote_ip_date`
    (`ip_votant`, `date_heure_vote`),

    -- Vérifie que le candidat appartient réellement
    -- à la catégorie dans laquelle il reçoit le vote.
    CONSTRAINT `fk_vote_candidat_categorie`
    FOREIGN KEY (`id_candidat`, `id_categorie`)
    REFERENCES `candidats` (`id_candidat`, `id_categorie`)
    ON DELETE CASCADE
    ON UPDATE CASCADE

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- DECLENCHEUR : MAXIMUM 3 ADMINISTRATEURS
-- ============================================

DELIMITER $$

CREATE TRIGGER `trg_limite_trois_admins`
BEFORE INSERT ON `administrateurs`
FOR EACH ROW
BEGIN

    DECLARE nb_admins INT;

    SELECT COUNT(*)
    INTO nb_admins
    FROM `administrateurs`;

    IF nb_admins >= 3 THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
        'Erreur RG-13 : Nombre maximum de 3 administrateurs atteint.';

    END IF;

END$$

DELIMITER ;

-- ============================================
-- INSERTION DES CATEGORIES
-- ============================================

INSERT INTO `categories`
(`id_categorie`, `nom_categorie`, `votes_ouverts`)
VALUES
(1, 'Roi et Reine de niveau', 1),
(2, 'Miss IGL', 1),
(3, 'Personne la plus stylée', 1),
(4, 'Personne la plus populaire', 1),
(5, 'Meilleur(e) danseur/danseuse', 1);

-- ============================================
-- REACTIVATION DES CLES ETRANGERES
-- ============================================

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
