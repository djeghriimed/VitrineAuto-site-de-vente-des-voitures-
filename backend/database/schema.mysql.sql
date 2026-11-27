-- Schéma MySQL / MariaDB (hébergement de production type OVH, o2switch...)
CREATE TABLE IF NOT EXISTS clients (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(190) NOT NULL UNIQUE,
    mot_de_passe  VARCHAR(255) NOT NULL,
    prenom        VARCHAR(100) NULL,
    nom           VARCHAR(100) NOT NULL,
    telephone     VARCHAR(30) NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vehicules (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug             VARCHAR(191) NOT NULL UNIQUE,
    etat             ENUM('neuf','occasion') NOT NULL,
    marque           VARCHAR(60) NOT NULL,
    modele           VARCHAR(80) NOT NULL,
    version          VARCHAR(150) NULL,
    forme      VARCHAR(30) NULL,
    annee            SMALLINT UNSIGNED NOT NULL,
    date_mise_circulation DATE NULL,
    km               INT UNSIGNED NOT NULL DEFAULT 0,
    prix             INT UNSIGNED NOT NULL,
    energie        VARCHAR(30) NOT NULL,
    boite            VARCHAR(20) NOT NULL,
    puissance_ch     SMALLINT UNSIGNED NULL,
    cv SMALLINT UNSIGNED NULL,
    couleur          VARCHAR(40) NULL,
    portes           TINYINT UNSIGNED NULL,
    places           TINYINT UNSIGNED NULL,
    critair          VARCHAR(2) NULL,
    garantie    SMALLINT UNSIGNED NULL,
    description      TEXT NULL,
    equipements      JSON NOT NULL,
    photos           JSON NOT NULL,
    recherche        VARCHAR(400) NULL,
    statut           ENUM('disponible','reserve','vendu','brouillon') NOT NULL DEFAULT 'disponible',
    mis_en_avant     TINYINT(1) NOT NULL DEFAULT 0,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_vehicules_recherche (statut, etat, marque, prix)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS demandes_contact (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    vehicule_id  INT UNSIGNED NULL,
    client_id    INT UNSIGNED NULL,
    type         ENUM('info','essai','reprise','financement') NOT NULL DEFAULT 'info',
    prenom       VARCHAR(100) NULL,
    nom          VARCHAR(100) NOT NULL,
    email        VARCHAR(190) NOT NULL,
    telephone    VARCHAR(30) NULL,
    date_essai   DATE NULL,
    message      TEXT NOT NULL,
    consentement TINYINT(1) NOT NULL DEFAULT 0,
    statut       ENUM('nouvelle','en_cours','traitee') NOT NULL DEFAULT 'nouvelle',
    note_interne TEXT NULL,
    ip_hash      CHAR(64) NULL,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_demandes_statut (statut, created_at),
    CONSTRAINT fk_demandes_vehicule FOREIGN KEY (vehicule_id) REFERENCES vehicules(id) ON DELETE SET NULL,
    CONSTRAINT fk_demandes_client FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS administrateurs (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(190) NOT NULL UNIQUE,
    mot_de_passe  VARCHAR(255) NOT NULL,
    prenom        VARCHAR(100) NULL,
    nom           VARCHAR(100) NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS favoris (
    client_id   INT UNSIGNED NOT NULL,
    vehicule_id INT UNSIGNED NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (client_id, vehicule_id),
    CONSTRAINT fk_favoris_client FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
    CONSTRAINT fk_favoris_vehicule FOREIGN KEY (vehicule_id) REFERENCES vehicules(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jetons (
    empreinte   CHAR(64) PRIMARY KEY,
    role        ENUM('admin','client') NOT NULL,
    compte_id   INT UNSIGNED NOT NULL,
    expire_le   DATETIME NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tentatives_connexion (
    ip_hash     CHAR(64) NOT NULL,
    created_at  DATETIME NOT NULL,
    INDEX (ip_hash, created_at)
) ENGINE=InnoDB;
