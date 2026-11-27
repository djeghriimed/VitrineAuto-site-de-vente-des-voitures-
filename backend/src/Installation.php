<?php
declare(strict_types=1);

namespace App;

use PDO;

/**
 * Données de démonstration : comptes démo, 14 véhicules (ceux de la maquette) et une demande de contact.
 * Appelé automatiquement à la création de la base SQLite, ou par scripts/seed.php.
 */
final class Installation
{
    public static function comptes(PDO $db): array
    {
        $admin = [env('ADMIN_EMAIL', 'admin@demo.fr'), env('ADMIN_PASSWORD', 'admin123')];
        Auth::creerAdmin($db, $admin[0], $admin[1], 'Administrateur');
        $client = null;
        if (env('DEMO_CLIENT', '1') === '1') {
            $client = ['client@demo.fr', 'client123'];
            $stmt = $db->prepare('SELECT id FROM clients WHERE email = :e');
            $stmt->execute(['e' => $client[0]]);
            if (!$stmt->fetchColumn()) {
                $db->prepare('INSERT INTO clients (email, mot_de_passe, prenom, nom, telephone) VALUES (:e, :h, :p, :n, :t)')->execute([
                    'e' => $client[0], 'h' => password_hash($client[1], PASSWORD_DEFAULT),
                    'p' => 'Camille', 'n' => 'Martin', 't' => '0612345678',
                ]);
            }
        }
        return ['admin' => $admin[0], 'client' => $client[0] ?? null];
    }

    /** Ajoute les véhicules et une demande d'exemple si le stock est vide. Retourne le nombre ajouté. */
    public static function vehicules(PDO $db): int
    {
        if ((int) $db->query('SELECT COUNT(*) FROM vehicules')->fetchColumn() > 0) {
            return 0;
        }
        $repo = new Vehicules($db);
        $equipements = [
            'citadine' => ['Climatisation', 'Régulateur de vitesse', 'Écran tactile avec Apple CarPlay et Android Auto', 'Radar de recul', 'Bluetooth'],
            'berline'  => ['Climatisation automatique bizone', 'Régulateur adaptatif', 'Navigation GPS', 'Caméra de recul', 'Sièges chauffants', 'Jantes alliage 17"'],
            'suv'      => ['Climatisation automatique', 'Navigation GPS', 'Caméra de recul', 'Hayon électrique', 'Aide au maintien dans la voie', 'Jantes alliage 18"'],
            'break'    => ['Climatisation automatique tri-zone', 'Navigation GPS', 'Barres de toit', 'Caméra de recul', 'Régulateur adaptatif', 'Hayon électrique'],
        ];

        // Mêmes données que la maquette (maquette/index.html), plus la puissance en ch
        $vehicules = [
            ['Peugeot', '208', '1.2 PureTech 100 Allure', 'occasion', 2022, 28500, 17490, 'Essence', 'Manuelle', 5, 1, 5, '#c8102e', 'citadine', 5, 12, 100],
            ['Renault', 'Clio V', 'E-Tech full hybrid 145 Techno', 'neuf', 2026, 10, 24990, 'Hybride', 'Automatique', 4, 1, 5, '#2f5d9e', 'citadine', 5, 24, 145],
            ['Renault', 'Mégane E-Tech', 'EV60 220 ch Techno', 'occasion', 2023, 19800, 26900, 'Électrique', 'Automatique', 3, 0, 5, '#6b7280', 'suv', 5, 12, 220],
            ['Citroën', 'C3', 'PureTech 83 Feel', 'occasion', 2020, 61200, 10990, 'Essence', 'Manuelle', 4, 1, 5, '#e7e2d8', 'citadine', 5, 12, 83],
            ['Toyota', 'Yaris', 'Hybride 116h Design', 'occasion', 2021, 42300, 16990, 'Hybride', 'Automatique', 4, 1, 5, '#1f2937', 'citadine', 5, 12, 116],
            ['Dacia', 'Sandero', 'TCe 90 Expression', 'neuf', 2026, 0, 15490, 'Essence', 'Manuelle', 5, 1, 5, '#a3a9b0', 'citadine', 5, 36, 90],
            ['Volkswagen', 'Golf 8', '2.0 TDI 115 Life', 'occasion', 2020, 98400, 18490, 'Diesel', 'Manuelle', 6, 2, 5, '#f3f4f6', 'berline', 5, 12, 115],
            ['Tesla', 'Model 3', 'Propulsion', 'occasion', 2022, 51000, 27990, 'Électrique', 'Automatique', 3, 0, 5, '#7f1d1d', 'berline', 4, 12, 283],
            ['Peugeot', '3008', 'Hybrid 136 e-DCS6 Allure', 'neuf', 2026, 15, 38990, 'Hybride', 'Automatique', 7, 1, 5, '#3f6b5a', 'suv', 5, 24, 136],
            ['Renault', 'Captur', 'TCe 90 Evolution', 'occasion', 2023, 14600, 19990, 'Essence', 'Manuelle', 5, 1, 5, '#d97706', 'suv', 5, 12, 90],
            ['Kia', 'Niro', 'EV 204 ch Active', 'neuf', 2026, 0, 41990, 'Électrique', 'Automatique', 3, 0, 5, '#e5e7eb', 'suv', 5, 84, 204],
            ['BMW', 'Série 1', '118d 150 M Sport', 'occasion', 2019, 112000, 19900, 'Diesel', 'Automatique', 8, 2, 5, '#1e3a8a', 'berline', 5, 12, 150],
            ['Fiat', '500e', '42 kWh La Prima', 'occasion', 2022, 23700, 17900, 'Électrique', 'Automatique', 3, 0, 4, '#5eead4', 'citadine', 3, 12, 118],
            ['Skoda', 'Octavia Combi', '2.0 TDI 150 DSG Style', 'neuf', 2026, 5, 39490, 'Diesel', 'Automatique', 8, 2, 5, '#374151', 'break', 5, 24, 150],
        ];

    foreach ($vehicules as $i => [$marque, $modele, $version, $etat, $annee, $km, $prix, $energie, $boite, $cv, $critair, $places, $couleur, $forme, $portes, $garantie, $ch]) {
        $description = $etat === 'neuf'
            ? "$marque $modele $version neuve, disponible rapidement. Garantie constructeur de $garantie mois."
            : "$marque $modele $version de $annee, " . number_format($km, 0, ',', ' ') . " km, entretien suivi. Garantie $garantie mois incluse.";
        $repo->creer([
            'marque' => $marque, 'modele' => $modele, 'version' => $version, 'etat' => $etat, 'annee' => $annee,
            'km' => $km, 'prix' => $prix, 'energie' => $energie, 'boite' => $boite, 'cv' => $cv,
            'critair' => (string) $critair, 'places' => $places, 'couleur' => $couleur, 'forme' => $forme,
            'portes' => $portes, 'garantie' => $garantie, 'puissance_ch' => $ch, 'description' => $description,
            'equipements' => $equipements[$forme], 'photos' => [], 'mis_en_avant' => in_array($i, [1, 8, 10], true),
        ]);
    }

        // Une demande d'essai du client démo, pour que l'espace admin et l'espace client ne soient pas vides
        $stmt = $db->prepare('SELECT id FROM clients WHERE email = :e');
        $stmt->execute(['e' => 'client@demo.fr']);
        $vehiculeId = $db->query("SELECT id FROM vehicules WHERE modele = 'Mégane E-Tech'")->fetchColumn();
        if (($clientId = $stmt->fetchColumn()) && $vehiculeId) {
            $db->prepare(
                "INSERT INTO demandes_contact (vehicule_id, client_id, type, prenom, nom, email, telephone, message, consentement, created_at)
                 VALUES (:v, :c, 'essai', 'Camille', 'Martin', 'client@demo.fr', '0612345678', 'Disponible samedi matin pour un essai.', 1, :t)"
            )->execute(['v' => $vehiculeId, 'c' => $clientId, 't' => gmdate('Y-m-d H:i:s', time() - 3600)]);
        }
        return count($vehicules);
    }
}
