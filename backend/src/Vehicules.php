<?php
declare(strict_types=1);

namespace App;

use PDO;

/** Accès aux véhicules : recherche, lecture, validation et écriture. */
final class Vehicules
{
    public const ETATS = ['neuf', 'occasion'];
    // Valeurs alignées sur la maquette (libellés affichables directement)
    public const ENERGIES = ['Essence', 'Diesel', 'Hybride', 'Hybride rechargeable', 'Électrique', 'GPL', 'Éthanol'];
    public const BOITES = ['Manuelle', 'Automatique'];
    public const FORMES = ['citadine', 'berline', 'break', 'suv', 'monospace', 'coupe', 'cabriolet', 'utilitaire', 'pick-up'];
    public const CRITAIR = ['0', '1', '2', '3', '4', '5'];
    public const STATUTS = ['disponible', 'reserve', 'vendu', 'brouillon'];

    private const TRIS = [
        'recent'    => 'mis_en_avant DESC, annee DESC, km ASC, id DESC',
        'prix-asc'  => 'prix ASC, id ASC',
        'prix-desc' => 'prix DESC, id DESC',
        'km-asc'    => 'km ASC, id ASC',
        'annee-desc'=> 'annee DESC, id DESC',
    ];

    public function __construct(private PDO $db) {}

    /**
     * Recherche paginée.
     * @param bool $admin  true = toutes les annonces (brouillons, vendues) ; false = vitrine publique
     */
    public function rechercher(array $q, bool $admin = false): array
    {
        $where = [];
        $p = [];

        if (!$admin) {
            $where[] = "statut IN ('disponible','reserve')";
        } elseif (!empty($q['statut']) && in_array($q['statut'], self::STATUTS, true)) {
            $where[] = 'statut = :statut';
            $p['statut'] = $q['statut'];
        }

        foreach (['etat' => self::ETATS, 'energie' => self::ENERGIES, 'boite' => self::BOITES, 'forme' => self::FORMES] as $champ => $valeurs) {
            if (!empty($q[$champ])) {
                $liste = array_values(array_intersect(explode(',', (string) $q[$champ]), $valeurs));
                if ($liste) {
                    $ph = [];
                    foreach ($liste as $i => $v) {
                        $ph[] = ":{$champ}{$i}";
                        $p["{$champ}{$i}"] = $v;
                    }
                    $where[] = "$champ IN (" . implode(',', $ph) . ')';
                }
            }
        }
        foreach (['marque', 'modele'] as $champ) {
            if (!empty($q[$champ])) {
                $where[] = "LOWER($champ) = LOWER(:$champ)";
                $p[$champ] = trim((string) $q[$champ]);
            }
        }
        $bornes = [
            'prix_min' => 'prix >= ', 'prix_max' => 'prix <= ',
            'km_max' => 'km <= ', 'annee_min' => 'annee >= ', 'annee_max' => 'annee <= ',
        ];
        foreach ($bornes as $cle => $sql) {
            if (isset($q[$cle]) && $q[$cle] !== '' && is_numeric($q[$cle])) {
                $where[] = $sql . ":$cle";
                $p[$cle] = (int) $q[$cle];
            }
        }
        if (!empty($q['critair'])) {
            $liste = array_values(array_intersect(explode(',', (string) $q['critair']), self::CRITAIR));
            if ($liste) {
                $where[] = 'critair IN (' . implode(',', array_map(fn($v) => $this->db->quote($v), $liste)) . ')';
            }
        }
        if (!empty($q['q'])) {
            $mots = preg_split('/\s+/', trim((string) $q['q'])) ?: [];
            foreach (array_slice($mots, 0, 5) as $i => $mot) {
                // Colonne "recherche" normalisée : "megane" trouve "Mégane"
                $where[] = "recherche LIKE :q{$i}";
                $p["q{$i}"] = '%' . self::slugifier($mot) . '%';
            }
        }
        if (!empty($q['mis_en_avant'])) {
            $where[] = 'mis_en_avant = 1';
        }

        $sqlWhere = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $tri = self::TRIS[$q['tri'] ?? 'recent'] ?? self::TRIS['recent'];
        $parPage = max(1, min(100, (int) ($q['par_page'] ?? 12)));
        $page = max(1, (int) ($q['page'] ?? 1));

        $stmt = $this->db->prepare("SELECT COUNT(*) FROM vehicules $sqlWhere");
        $stmt->execute($p);
        $total = (int) $stmt->fetchColumn();

        $stmt = $this->db->prepare("SELECT * FROM vehicules $sqlWhere ORDER BY $tri LIMIT $parPage OFFSET " . (($page - 1) * $parPage));
        $stmt->execute($p);
        $data = array_map([$this, 'formater'], $stmt->fetchAll());

        return [
            'data' => $data,
            'total' => $total,
            'page' => $page,
            'par_page' => $parPage,
            'pages' => (int) ceil($total / $parPage),
        ];
    }

    public function trouver(string $idOuSlug, bool $admin = false): ?array
    {
        $col = ctype_digit($idOuSlug) ? 'id' : 'slug';
        $sql = "SELECT * FROM vehicules WHERE $col = :v";
        if (!$admin) {
            $sql .= " AND statut <> 'brouillon'";
        }
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['v' => $idOuSlug]);
        $row = $stmt->fetch();
        return $row ? $this->formater($row) : null;
    }

    /** Valeurs disponibles pour construire les menus de filtres côté frontend. */
    public function filtres(): array
    {
        $vis = "WHERE statut IN ('disponible','reserve')";
        $marques = $this->db->query("SELECT marque, modele, COUNT(*) n FROM vehicules $vis GROUP BY marque, modele ORDER BY marque, modele")->fetchAll();
        $parMarque = [];
        foreach ($marques as $r) {
            $parMarque[$r['marque']]['marque'] = $r['marque'];
            $parMarque[$r['marque']]['total'] = ($parMarque[$r['marque']]['total'] ?? 0) + (int) $r['n'];
            $parMarque[$r['marque']]['modeles'][] = ['modele' => $r['modele'], 'total' => (int) $r['n']];
        }
        $compter = function (string $col) use ($vis): array {
            $rows = $this->db->query("SELECT $col v, COUNT(*) n FROM vehicules $vis AND $col IS NOT NULL GROUP BY $col ORDER BY $col")->fetchAll();
            return array_map(fn($r) => ['valeur' => (string) $r['v'], 'total' => (int) $r['n']], $rows);
        };
        $bornes = $this->db->query("SELECT MIN(prix) prix_min, MAX(prix) prix_max, MIN(annee) annee_min, MAX(annee) annee_max, MAX(km) km_max FROM vehicules $vis")->fetch();

        return [
            'marques' => array_values($parMarque),
            'etats' => $compter('etat'),
            'energies' => $compter('energie'),
            'boites' => $compter('boite'),
            'formes' => $compter('forme'),
            'critair' => $compter('critair'),
            'bornes' => array_map(fn($v) => $v === null ? null : (int) $v, $bornes ?: []),
            'tris' => array_keys(self::TRIS),
        ];
    }

    /** Valide et normalise une annonce. $partiel = true pour une mise à jour partielle (PATCH). */
    public function valider(array $in, bool $partiel = false): array
    {
        $err = [];
        $out = [];
        $requis = ['etat', 'marque', 'modele', 'annee', 'prix', 'energie', 'boite'];
        foreach ($requis as $c) {
            if (!$partiel && (!isset($in[$c]) || $in[$c] === '')) {
                $err[$c] = 'Champ obligatoire.';
            }
        }

        $texte = ['marque' => 60, 'modele' => 80, 'version' => 150, 'couleur' => 40, 'description' => 10000];
        if (isset($in['critair']) && is_int($in['critair'])) {
            $in['critair'] = (string) $in['critair'];
        }
        foreach ($texte as $c => $max) {
            if (array_key_exists($c, $in)) {
                $v = $in[$c] === null ? null : trim((string) $in[$c]);
                if ($v !== null && mb_strlen($v) > $max) {
                    $err[$c] = "$max caractères maximum.";
                }
                $out[$c] = $v === '' ? null : $v;
            }
        }
        $entiers = [
            'annee' => [1950, (int) date('Y') + 1], 'km' => [0, 2000000], 'prix' => [0, 10000000],
            'puissance_ch' => [1, 2000], 'cv' => [1, 200], 'portes' => [1, 6],
            'places' => [1, 9], 'garantie' => [0, 120],
        ];
        foreach ($entiers as $c => [$min, $max]) {
            if (array_key_exists($c, $in)) {
                if ($in[$c] === null || $in[$c] === '') {
                    $out[$c] = null;
                    continue;
                }
                if (!is_numeric($in[$c]) || (int) $in[$c] != $in[$c] || $in[$c] < $min || $in[$c] > $max) {
                    $err[$c] = "Nombre entier entre $min et $max attendu.";
                } else {
                    $out[$c] = (int) $in[$c];
                }
            }
        }
        $listes = [
            'etat' => self::ETATS, 'energie' => self::ENERGIES, 'boite' => self::BOITES,
            'forme' => self::FORMES, 'critair' => self::CRITAIR, 'statut' => self::STATUTS,
        ];
        foreach ($listes as $c => $valeurs) {
            if (array_key_exists($c, $in)) {
                $v = $in[$c] === null || $in[$c] === '' ? null : (string) $in[$c];
                if ($v !== null && !in_array($v, $valeurs, true)) {
                    $err[$c] = 'Valeur attendue : ' . implode(', ', $valeurs) . '.';
                }
                $out[$c] = $v;
            }
        }
        if (array_key_exists('date_mise_circulation', $in)) {
            $v = $in['date_mise_circulation'];
            if ($v !== null && $v !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $v)) {
                $err['date_mise_circulation'] = 'Format AAAA-MM-JJ attendu.';
            }
            $out['date_mise_circulation'] = $v ?: null;
        }
        foreach (['equipements', 'photos'] as $c) {
            if (array_key_exists($c, $in)) {
                $v = $in[$c] ?? [];
                if (!is_array($v) || array_filter($v, fn($x) => !is_string($x))) {
                    $err[$c] = 'Tableau de textes attendu.';
                } else {
                    $out[$c] = array_values(array_filter(array_map('trim', $v), 'strlen'));
                }
            }
        }
        if (array_key_exists('mis_en_avant', $in)) {
            $out['mis_en_avant'] = filter_var($in['mis_en_avant'], FILTER_VALIDATE_BOOL) ? 1 : 0;
        }
        if (!$partiel && ($out['etat'] ?? null) === 'neuf' && !isset($in['km'])) {
            $out['km'] = 0;
        }

        if ($err) {
            throw new HttpError(422, 'Certains champs sont invalides.', $err);
        }
        return $out;
    }

    public function creer(array $in): array
    {
        $d = $this->valider($in);
        $d['slug'] = $this->slugUnique($d);
        $d['recherche'] = self::texteRecherche($d);
        $d['equipements'] = json_encode($d['equipements'] ?? [], JSON_UNESCAPED_UNICODE);
        $d['photos'] = json_encode($d['photos'] ?? [], JSON_UNESCAPED_SLASHES);
        $cols = array_keys($d);
        $stmt = $this->db->prepare(sprintf(
            'INSERT INTO vehicules (%s) VALUES (%s)',
            implode(',', $cols),
            implode(',', array_map(fn($c) => ":$c", $cols))
        ));
        $stmt->execute($d);
        return $this->trouver((string) $this->db->lastInsertId(), true);
    }

    public function modifier(int $id, array $in): ?array
    {
        $actuel = $this->trouver((string) $id, true);
        if (!$actuel) {
            return null;
        }
        $d = $this->valider($in, true);
        foreach (['equipements', 'photos'] as $c) {
            if (array_key_exists($c, $d)) {
                $d[$c] = json_encode($d[$c], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            }
        }
        foreach (['etat', 'marque', 'modele', 'annee', 'prix', 'energie', 'boite'] as $c) {
            if (array_key_exists($c, $d) && $d[$c] === null) {
                throw new HttpError(422, 'Certains champs sont invalides.', [$c => 'Champ obligatoire.']);
            }
        }
        if (!$d) {
            return $actuel;
        }
        if (array_intersect_key($d, ['marque' => 1, 'modele' => 1, 'version' => 1])) {
            $d['recherche'] = self::texteRecherche($d + $actuel);
        }
        $sets = implode(',', array_map(fn($c) => "$c = :$c", array_keys($d)));
        $d['id'] = $id;
        $this->db->prepare("UPDATE vehicules SET $sets, updated_at = CURRENT_TIMESTAMP WHERE id = :id")->execute($d);
        return $this->trouver((string) $id, true);
    }

    public function supprimer(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM vehicules WHERE id = :id');
        $stmt->execute(['id' => $id]);
        return $stmt->rowCount() > 0;
    }

    private function slugUnique(array $d): string
    {
        $base = self::slugifier(implode(' ', array_filter([$d['marque'], $d['modele'], $d['version'] ?? null, $d['annee']])));
        $slug = $base;
        $i = 2;
        $stmt = $this->db->prepare('SELECT 1 FROM vehicules WHERE slug = :s');
        while (true) {
            $stmt->execute(['s' => $slug]);
            if (!$stmt->fetchColumn()) {
                return $slug;
            }
            $slug = $base . '-' . $i++;
        }
    }

    private static function texteRecherche(array $d): string
    {
        return ' ' . str_replace('-', ' ', self::slugifier("{$d['marque']} {$d['modele']} " . ($d['version'] ?? ''))) . ' ';
    }

    public static function slugifier(string $s): string
    {
        // intl si disponible, sinon iconv (aucune extension obligatoire pour lancer le projet)
        $s = function_exists('transliterator_transliterate')
            ? (transliterator_transliterate('Any-Latin; Latin-ASCII; Lower()', $s) ?: $s)
            : (string) iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s);
        $s = strtolower($s);
        return trim(preg_replace('/[^a-z0-9]+/', '-', $s), '-') ?: 'vehicule';
    }

    /** Typage propre des colonnes pour la sortie JSON. */
    public function formater(array $r): array
    {
        foreach (['id', 'annee', 'km', 'prix', 'puissance_ch', 'cv', 'portes', 'places', 'garantie', 'critair'] as $c) {
            if ($r[$c] !== null) {
                $r[$c] = (int) $r[$c];
            }
        }
        $r['mis_en_avant'] = (bool) $r['mis_en_avant'];
        unset($r['recherche']);
        $r['equipements'] = json_decode((string) $r['equipements'], true) ?: [];
        $r['photos'] = json_decode((string) $r['photos'], true) ?: [];
        $r['titre'] = trim($r['marque'] . ' ' . $r['modele'] . ' ' . ($r['version'] ?? ''));
        return $r;
    }
}
