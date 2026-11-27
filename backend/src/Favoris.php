<?php
declare(strict_types=1);

namespace App;

use PDO;

final class Favoris
{
    public function __construct(private PDO $db, private Vehicules $vehicules) {}

    /** Véhicules favoris du client (les annonces retirées en brouillon sont masquées). */
    public function lister(int $clientId): array
    {
        $stmt = $this->db->prepare(
            "SELECT v.* FROM favoris f JOIN vehicules v ON v.id = f.vehicule_id
             WHERE f.client_id = :c AND v.statut <> 'brouillon' ORDER BY f.created_at DESC"
        );
        $stmt->execute(['c' => $clientId]);
        return array_map([$this->vehicules, 'formater'], $stmt->fetchAll());
    }

    public function ajouter(int $clientId, mixed $vehiculeId): void
    {
        $v = is_numeric($vehiculeId) ? $this->vehicules->trouver((string) (int) $vehiculeId) : null;
        if (!$v) {
            throw new HttpError(422, 'Véhicule introuvable.', ['vehicule_id' => 'Véhicule introuvable.']);
        }
        $stmt = $this->db->prepare('SELECT 1 FROM favoris WHERE client_id = :c AND vehicule_id = :v');
        $stmt->execute(['c' => $clientId, 'v' => $v['id']]);
        if (!$stmt->fetchColumn()) {
            $this->db->prepare('INSERT INTO favoris (client_id, vehicule_id) VALUES (:c, :v)')->execute(['c' => $clientId, 'v' => $v['id']]);
        }
    }

    public function retirer(int $clientId, int $vehiculeId): void
    {
        $this->db->prepare('DELETE FROM favoris WHERE client_id = :c AND vehicule_id = :v')->execute(['c' => $clientId, 'v' => $vehiculeId]);
    }
}
