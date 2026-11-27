<?php
declare(strict_types=1);

namespace App;

use PDO;

/** Demandes de contact (renseignement, essai, reprise, financement). */
final class Contact
{
    public const TYPES = ['info', 'essai', 'reprise', 'financement'];
    public const STATUTS = ['nouvelle', 'en_cours', 'traitee'];
    private const LIMITE_PAR_HEURE = 5;

    public function __construct(private PDO $db) {}

    public function enregistrer(array $in, string $ipHash, ?int $clientId = null): array
    {
        // Pot de miel anti-robot : champ caché "site_web" qui doit rester vide
        if (!empty($in['site_web'])) {
            return ['id' => 0];
        }

        $err = [];
        $type = (string) ($in['type'] ?? 'info');
        if (!in_array($type, self::TYPES, true)) {
            $err['type'] = 'Valeur attendue : ' . implode(', ', self::TYPES) . '.';
        }
        $nom = trim((string) ($in['nom'] ?? ''));
        $prenom = trim((string) ($in['prenom'] ?? ''));
        $email = trim((string) ($in['email'] ?? ''));
        $tel = preg_replace('/[\s.\-]/', '', (string) ($in['telephone'] ?? ''));
        $message = trim((string) ($in['message'] ?? ''));
        $dateEssai = trim((string) ($in['date_essai'] ?? ''));

        if ($nom === '' || mb_strlen($nom) > 100) {
            $err['nom'] = 'Nom obligatoire (100 caractères maximum).';
        }
        if (mb_strlen($prenom) > 100) {
            $err['prenom'] = '100 caractères maximum.';
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
            $err['email'] = 'Adresse e-mail invalide.';
        }
        // Numéro français : 0X XX XX XX XX ou +33 X XX XX XX XX
        if ($tel !== '' && !preg_match('/^(?:0|\+33|0033)[1-9]\d{8}$/', $tel)) {
            $err['telephone'] = 'Numéro de téléphone français invalide.';
        }
        if ($type === 'essai' && $tel === '') {
            $err['telephone'] = 'Téléphone obligatoire pour une demande d\'essai.';
        }
        if ($message === '' && $type !== 'essai') {
            $err['message'] = 'Message obligatoire.';
        } elseif (mb_strlen($message) > 5000) {
            $err['message'] = '5000 caractères maximum.';
        }
        if ($dateEssai !== '') {
            $d = \DateTimeImmutable::createFromFormat('!Y-m-d', $dateEssai);
            if (!$d || $d->format('Y-m-d') !== $dateEssai) {
                $err['date_essai'] = 'Format AAAA-MM-JJ attendu.';
            } elseif ($d < new \DateTimeImmutable('today')) {
                $err['date_essai'] = 'La date d\'essai doit être aujourd\'hui ou plus tard.';
            }
        } elseif ($type === 'essai') {
            $err['date_essai'] = 'Date souhaitée obligatoire pour un essai.';
        }
        if (!filter_var($in['consentement'] ?? false, FILTER_VALIDATE_BOOL)) {
            $err['consentement'] = 'Votre accord est nécessaire pour que nous puissions vous recontacter.';
        }
        $vehiculeId = null;
        if (isset($in['vehicule_id']) && $in['vehicule_id'] !== '' && $in['vehicule_id'] !== null) {
            $stmt = $this->db->prepare('SELECT id FROM vehicules WHERE id = :id');
            $stmt->execute(['id' => (int) $in['vehicule_id']]);
            $vehiculeId = $stmt->fetchColumn() ?: null;
            if ($vehiculeId === null) {
                $err['vehicule_id'] = 'Véhicule introuvable.';
            }
        }
        if ($err) {
            throw new HttpError(422, 'Certains champs sont invalides.', $err);
        }

        $stmt = $this->db->prepare('SELECT COUNT(*) FROM demandes_contact WHERE ip_hash = :ip AND created_at >= :depuis');
        $stmt->execute(['ip' => $ipHash, 'depuis' => gmdate('Y-m-d H:i:s', time() - 3600)]);
        if ((int) $stmt->fetchColumn() >= self::LIMITE_PAR_HEURE) {
            throw new HttpError(429, 'Trop de demandes envoyées. Merci de réessayer dans une heure ou de nous appeler.');
        }

        $this->db->prepare(
            'INSERT INTO demandes_contact (vehicule_id, client_id, type, prenom, nom, email, telephone, date_essai, message, consentement, ip_hash, created_at)
             VALUES (:vehicule_id, :client_id, :type, :prenom, :nom, :email, :telephone, :date_essai, :message, 1, :ip, :created_at)'
        )->execute([
            'vehicule_id' => $vehiculeId, 'client_id' => $clientId, 'type' => $type, 'prenom' => $prenom ?: null, 'nom' => $nom,
            'email' => $email, 'telephone' => $tel ?: null, 'date_essai' => $dateEssai ?: null,
            'message' => $message, 'ip' => $ipHash, 'created_at' => gmdate('Y-m-d H:i:s'),
        ]);
        $id = (int) $this->db->lastInsertId();
        $this->notifier($id);
        return ['id' => $id];
    }

    public function lister(array $q): array
    {
        $where = '';
        $p = [];
        $conds = [];
        if (!empty($q['statut']) && in_array($q['statut'], self::STATUTS, true)) {
            $conds[] = 'd.statut = :statut';
            $p['statut'] = $q['statut'];
        }
        if (!empty($q['client_id'])) {
            $conds[] = 'd.client_id = :client_id';
            $p['client_id'] = (int) $q['client_id'];
        }
        $where = $conds ? 'WHERE ' . implode(' AND ', $conds) : '';
        $parPage = max(1, min(100, (int) ($q['par_page'] ?? 25)));
        $page = max(1, (int) ($q['page'] ?? 1));
        $stmt = $this->db->prepare("SELECT COUNT(*) FROM demandes_contact d $where");
        $stmt->execute($p);
        $total = (int) $stmt->fetchColumn();
        $stmt = $this->db->prepare(
            "SELECT d.id, d.vehicule_id, d.client_id, d.type, d.prenom, d.nom, d.email, d.telephone, d.date_essai, d.message,
                    d.statut, d.note_interne, d.created_at AS cree_le, v.marque, v.modele, v.version
             FROM demandes_contact d LEFT JOIN vehicules v ON v.id = d.vehicule_id
             $where ORDER BY d.created_at DESC, d.id DESC LIMIT $parPage OFFSET " . (($page - 1) * $parPage)
        );
        $stmt->execute($p);
        $rows = array_map(function ($r) {
            $r['id'] = (int) $r['id'];
            $r['vehicule_id'] = $r['vehicule_id'] === null ? null : (int) $r['vehicule_id'];
            $r['client_id'] = $r['client_id'] === null ? null : (int) $r['client_id'];
            $r['vehicule'] = $r['marque'] ? trim("{$r['marque']} {$r['modele']} {$r['version']}") : null;
            unset($r['marque'], $r['modele'], $r['version']);
            return $r;
        }, $stmt->fetchAll());
        return ['data' => $rows, 'total' => $total, 'page' => $page, 'par_page' => $parPage, 'pages' => (int) ceil($total / $parPage)];
    }

    public function modifier(int $id, array $in): bool
    {
        $sets = [];
        $p = ['id' => $id];
        if (array_key_exists('statut', $in)) {
            if (!in_array($in['statut'], self::STATUTS, true)) {
                throw new HttpError(422, 'Certains champs sont invalides.', ['statut' => 'Valeur attendue : ' . implode(', ', self::STATUTS) . '.']);
            }
            $sets[] = 'statut = :statut';
            $p['statut'] = $in['statut'];
        }
        if (array_key_exists('note_interne', $in)) {
            $sets[] = 'note_interne = :note';
            $p['note'] = mb_substr(trim((string) $in['note_interne']), 0, 5000) ?: null;
        }
        if (!$sets) {
            throw new HttpError(422, 'Rien à modifier (statut ou note_interne attendus).');
        }
        $stmt = $this->db->prepare('UPDATE demandes_contact SET ' . implode(', ', $sets) . ' WHERE id = :id');
        $stmt->execute($p);
        return $stmt->rowCount() > 0 || $this->existe($id);
    }

    public function supprimer(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM demandes_contact WHERE id = :id');
        $stmt->execute(['id' => $id]);
        return $stmt->rowCount() > 0;
    }

    private function existe(int $id): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM demandes_contact WHERE id = :id');
        $stmt->execute(['id' => $id]);
        return (bool) $stmt->fetchColumn();
    }

    /** E-mail au garage si NOTIFY_EMAIL est défini (fonction mail() de l'hébergeur). */
    private function notifier(int $id): void
    {
        $dest = env('NOTIFY_EMAIL');
        if (!$dest) {
            return;
        }
        $sujet = '=?UTF-8?B?' . base64_encode("Nouvelle demande de contact n°$id") . '?=';
        $corps = "Une nouvelle demande est arrivée sur le site.\nConsultez-la dans l'espace d'administration.";
        @mail($dest, $sujet, $corps, "Content-Type: text/plain; charset=UTF-8\r\n");
    }
}
