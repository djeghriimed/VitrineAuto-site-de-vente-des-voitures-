-- Schéma SQLite (base par défaut en développement)
CREATE TABLE IF NOT EXISTS clients (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT NOT NULL UNIQUE,
    mot_de_passe  TEXT NOT NULL,
    prenom        TEXT,
    nom           TEXT NOT NULL,
    telephone     TEXT,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS vehicules (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    slug             TEXT NOT NULL UNIQUE,
    etat             TEXT NOT NULL CHECK (etat IN ('neuf','occasion')),
    marque           TEXT NOT NULL,
    modele           TEXT NOT NULL,
    version          TEXT,
    forme      TEXT,
    annee            INTEGER NOT NULL,
    date_mise_circulation TEXT,
    km               INTEGER NOT NULL DEFAULT 0,
    prix             INTEGER NOT NULL,           -- euros TTC
    energie        TEXT NOT NULL,
    boite            TEXT NOT NULL,
    puissance_ch     INTEGER,
    cv INTEGER,                   -- CV
    couleur          TEXT,
    portes           INTEGER,
    places           INTEGER,
    critair          TEXT,                       -- '0' (électrique), '1'..'5'
    garantie    INTEGER,
    description      TEXT,
    equipements      TEXT NOT NULL DEFAULT '[]', -- JSON
    photos           TEXT NOT NULL DEFAULT '[]', -- JSON
    recherche        TEXT,                       -- marque/modèle/version normalisés pour la recherche
    statut           TEXT NOT NULL DEFAULT 'disponible' CHECK (statut IN ('disponible','reserve','vendu','brouillon')),
    mis_en_avant     INTEGER NOT NULL DEFAULT 0,
    created_at       TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vehicules_recherche ON vehicules (statut, etat, marque, prix);

CREATE TABLE IF NOT EXISTS demandes_contact (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicule_id  INTEGER REFERENCES vehicules(id) ON DELETE SET NULL,
    client_id    INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    type         TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info','essai','reprise','financement')),
    prenom       TEXT,
    nom          TEXT NOT NULL,
    email        TEXT NOT NULL,
    telephone    TEXT,
    date_essai   TEXT,
    message      TEXT NOT NULL,
    consentement INTEGER NOT NULL DEFAULT 0,
    statut       TEXT NOT NULL DEFAULT 'nouvelle' CHECK (statut IN ('nouvelle','en_cours','traitee')),
    note_interne TEXT,
    ip_hash      TEXT,
    created_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_demandes_statut ON demandes_contact (statut, created_at);

CREATE TABLE IF NOT EXISTS administrateurs (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT NOT NULL UNIQUE,
    mot_de_passe  TEXT NOT NULL,
    prenom        TEXT,
    nom           TEXT,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS favoris (
    client_id   INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    vehicule_id INTEGER NOT NULL REFERENCES vehicules(id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (client_id, vehicule_id)
);

-- Jetons de connexion (Bearer). Seule l'empreinte SHA-256 est stockée.
CREATE TABLE IF NOT EXISTS jetons (
    empreinte   TEXT PRIMARY KEY,
    role        TEXT NOT NULL CHECK (role IN ('admin','client')),
    compte_id   INTEGER NOT NULL,
    expire_le   TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tentatives_connexion (
    ip_hash     TEXT NOT NULL,
    created_at  TEXT NOT NULL
);
