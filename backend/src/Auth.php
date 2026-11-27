<?php
declare(strict_types=1);

namespace App;

use PDO;

/**
 * Connexion sécurisée pour deux rôles : "admin" (table administrateurs) et "client" (table clients).
 * Jeton Bearer aléatoire (en-tête Authorization), valable 7 jours ; seule son empreinte SHA-256 est stockée.
 * Pas de cookie, donc pas de risque CSRF pour le frontend Angular.
 */
final class Auth
{
    private const TABLES = ['admin' => 'administrateurs', 'client' => 'clients'];
    private const DUREE_JETON = 7 * 24 * 3600;

    private ?array $compteCourant = null;
    private bool $lu = false;

    public function __construct(private PDO $db) {}

    /** Connexion : cherche d'abord un administrateur, puis un client. */
    public function connecter(string $email, string $motDePasse): array
    {
        $ip = Http::clientIpHash();
        $depuis = gmdate('Y-m-d H:i:s', time() - 900);
        $this->db->prepare('DELETE FROM tentatives_connexion WHERE created_at < :d')->execute(['d' => $depuis]);
        $stmt = $this->db->prepare('SELECT COUNT(*) FROM tentatives_connexion WHERE ip_hash = :ip');
        $stmt->execute(['ip' => $ip]);
        if ((int) $stmt->fetchColumn() >= 10) {
            throw new HttpError(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
        }
        $email = mb_strtolower(trim($email));
        foreach (self::TABLES as $role => $table) {
            $stmt = $this->db->prepare("SELECT * FROM $table WHERE email = :e");
            $stmt->execute(['e' => $email]);
            $compte = $stmt->fetch();
            if ($compte && password_verify($motDePasse, $compte['mot_de_passe'])) {
                if (password_needs_rehash($compte['mot_de_passe'], PASSWORD_DEFAULT)) {
                    $this->db->prepare("UPDATE $table SET mot_de_passe = :h WHERE id = :id")
                        ->execute(['h' => password_hash($motDePasse, PASSWORD_DEFAULT), 'id' => $compte['id']]);
                }
                return $this->emettreJeton($role, $compte);
            }
        }
        $this->db->prepare('INSERT INTO tentatives_connexion (ip_hash, created_at) VALUES (:ip, :t)')
            ->execute(['ip' => $ip, 't' => gmdate('Y-m-d H:i:s')]);
        throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
    }

    private function emettreJeton(string $role, array $compte): array
    {
        $jeton = bin2hex(random_bytes(32));
        $this->db->prepare('DELETE FROM jetons WHERE expire_le < :n')->execute(['n' => gmdate('Y-m-d H:i:s')]);
        $this->db->prepare('INSERT INTO jetons (empreinte, role, compte_id, expire_le) VALUES (:h, :r, :id, :exp)')->execute([
            'h' => hash('sha256', $jeton), 'r' => $role, 'id' => $compte['id'],
            'exp' => gmdate('Y-m-d H:i:s', time() + self::DUREE_JETON),
        ]);
        return ['token' => $jeton, 'expire_dans' => self::DUREE_JETON, 'utilisateur' => $this->profil($role, $compte)];
    }

    private static function jetonRequete(): ?string
    {
        $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        return preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim($h), $m) ? strtolower($m[1]) : null;
    }

    public function inscrireClient(array $in): array
    {
        $err = [];
        $email = mb_strtolower(trim((string) ($in['email'] ?? '')));
        $mdp = (string) ($in['mot_de_passe'] ?? '');
        $nom = trim((string) ($in['nom'] ?? ''));
        $prenom = trim((string) ($in['prenom'] ?? ''));
        $tel = preg_replace('/[\s.\-]/', '', (string) ($in['telephone'] ?? ''));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $err['email'] = 'Adresse e-mail invalide.';
        }
        if (mb_strlen($mdp) < 10) {
            $err['mot_de_passe'] = '10 caractères minimum.';
        }
        if ($nom === '' || mb_strlen($nom) > 100) {
            $err['nom'] = 'Nom obligatoire.';
        }
        if ($tel !== '' && !preg_match('/^(?:0|\+33|0033)[1-9]\d{8}$/', $tel)) {
            $err['telephone'] = 'Numéro de téléphone français invalide.';
        }
        if (!filter_var($in['consentement'] ?? false, FILTER_VALIDATE_BOOL)) {
            $err['consentement'] = 'Vous devez accepter la politique de confidentialité.';
        }
        if (!$err) {
            $stmt = $this->db->prepare('SELECT 1 FROM clients WHERE email = :e');
            $stmt->execute(['e' => $email]);
            if ($stmt->fetchColumn()) {
                $err['email'] = 'Un compte existe déjà avec cette adresse.';
            }
        }
        if ($err) {
            throw new HttpError(422, 'Certains champs sont invalides.', $err);
        }
        $this->db->prepare('INSERT INTO clients (email, mot_de_passe, prenom, nom, telephone) VALUES (:e, :h, :p, :n, :t)')
            ->execute(['e' => $email, 'h' => password_hash($mdp, PASSWORD_DEFAULT), 'p' => $prenom ?: null, 'n' => $nom, 't' => $tel ?: null]);
        return $this->connecter($email, $mdp);
    }

    public function modifierClient(int $id, array $in): array
    {
        $sets = [];
        $p = ['id' => $id];
        $err = [];
        foreach (['prenom', 'nom'] as $c) {
            if (array_key_exists($c, $in)) {
                $v = trim((string) $in[$c]);
                if ($c === 'nom' && $v === '') {
                    $err['nom'] = 'Nom obligatoire.';
                }
                $sets[] = "$c = :$c";
                $p[$c] = mb_substr($v, 0, 100) ?: null;
            }
        }
        if (array_key_exists('telephone', $in)) {
            $tel = preg_replace('/[\s.\-]/', '', (string) $in['telephone']);
            if ($tel !== '' && !preg_match('/^(?:0|\+33|0033)[1-9]\d{8}$/', $tel)) {
                $err['telephone'] = 'Numéro de téléphone français invalide.';
            }
            $sets[] = 'telephone = :telephone';
            $p['telephone'] = $tel ?: null;
        }
        if (!empty($in['nouveau_mot_de_passe'])) {
            $stmt = $this->db->prepare('SELECT mot_de_passe FROM clients WHERE id = :id');
            $stmt->execute(['id' => $id]);
            if (!password_verify((string) ($in['mot_de_passe_actuel'] ?? ''), (string) $stmt->fetchColumn())) {
                $err['mot_de_passe_actuel'] = 'Mot de passe actuel incorrect.';
            } elseif (mb_strlen((string) $in['nouveau_mot_de_passe']) < 10) {
                $err['nouveau_mot_de_passe'] = '10 caractères minimum.';
            }
            $sets[] = 'mot_de_passe = :h';
            $p['h'] = password_hash((string) $in['nouveau_mot_de_passe'], PASSWORD_DEFAULT);
        }
        if ($err) {
            throw new HttpError(422, 'Certains champs sont invalides.', $err);
        }
        if ($sets) {
            $this->db->prepare('UPDATE clients SET ' . implode(', ', $sets) . ' WHERE id = :id')->execute($p);
        }
        $this->lu = false;
        return $this->courant();
    }

    public function supprimerClient(int $id): void
    {
        // Droit à l'effacement (RGPD) : favoris supprimés en cascade, demandes détachées
        $this->db->prepare('DELETE FROM clients WHERE id = :id')->execute(['id' => $id]);
        $this->db->prepare("DELETE FROM jetons WHERE role = 'client' AND compte_id = :id")->execute(['id' => $id]);
    }

    public function deconnecter(): void
    {
        if ($j = self::jetonRequete()) {
            $this->db->prepare('DELETE FROM jetons WHERE empreinte = :h')->execute(['h' => hash('sha256', $j)]);
        }
    }

    /** Compte connecté (tous rôles), ou null. */
    public function courant(): ?array
    {
        if ($this->lu) {
            return $this->compteCourant;
        }
        $this->lu = true;
        $j = self::jetonRequete();
        if (!$j) {
            return null;
        }
        $stmt = $this->db->prepare('SELECT role, compte_id FROM jetons WHERE empreinte = :h AND expire_le > :n');
        $stmt->execute(['h' => hash('sha256', $j), 'n' => gmdate('Y-m-d H:i:s')]);
        $t = $stmt->fetch();
        if (!$t) {
            return null;
        }
        $stmt = $this->db->prepare('SELECT * FROM ' . self::TABLES[$t['role']] . ' WHERE id = :id');
        $stmt->execute(['id' => $t['compte_id']]);
        $compte = $stmt->fetch();
        return $this->compteCourant = $compte ? $this->profil($t['role'], $compte) : null;
    }

    /** Exige un compte connecté ; avec $role, exige aussi ce rôle. */
    public function exiger(?string $role = null): array
    {
        $compte = $this->courant();
        if (!$compte) {
            throw new HttpError(401, 'Veuillez vous connecter.');
        }
        if ($role !== null && $compte['role'] !== $role) {
            throw new HttpError(403, $role === 'admin' ? 'Accès réservé aux administrateurs.' : 'Accès réservé aux clients.');
        }
        return $compte;
    }

    public static function creerAdmin(PDO $db, string $email, string $motDePasse, ?string $nom = null): void
    {
        $hash = password_hash($motDePasse, PASSWORD_DEFAULT);
        $email = mb_strtolower(trim($email));
        $stmt = $db->prepare('SELECT id FROM administrateurs WHERE email = :e');
        $stmt->execute(['e' => $email]);
        if ($id = $stmt->fetchColumn()) {
            $db->prepare('UPDATE administrateurs SET mot_de_passe = :h WHERE id = :id')->execute(['h' => $hash, 'id' => $id]);
        } else {
            $db->prepare('INSERT INTO administrateurs (email, mot_de_passe, nom) VALUES (:e, :h, :n)')
               ->execute(['e' => $email, 'h' => $hash, 'n' => $nom]);
        }
    }

    private function profil(string $role, array $c): array
    {
        return [
            'id' => (int) $c['id'],
            'role' => $role,
            'prenom' => $c['prenom'] ?? null,
            'nom' => $c['nom'],
            'email' => $c['email'],
            'telephone' => $c['telephone'] ?? null,
        ];
    }
}
