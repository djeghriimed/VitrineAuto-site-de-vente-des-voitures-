<?php
declare(strict_types=1);

/*
 * Initialise la base : schéma, comptes démo et 14 véhicules d'exemple (ceux de la maquette).
 * Avec SQLite, c'est fait automatiquement au premier appel de l'API : ce script sert surtout pour MySQL.
 * Usage : php scripts/seed.php            (n'ajoute les véhicules que si la table est vide)
 *         php scripts/seed.php --reset    (vide véhicules, favoris et demandes puis recharge)
 */

require dirname(__DIR__) . '/src/bootstrap.php';

use App\{Database, Installation};

$db = Database::get();

if (Database::driver() === 'mysql') {
    $db->exec((string) file_get_contents(BASE_PATH . '/database/schema.mysql.sql'));
}

if (in_array('--reset', $argv, true)) {
    $db->exec('DELETE FROM favoris');
    $db->exec('DELETE FROM demandes_contact');
    $db->exec('DELETE FROM vehicules');
    echo "Véhicules, favoris et demandes supprimés.\n";
}

$comptes = Installation::comptes($db);
echo "Compte administrateur : {$comptes['admin']}\n";
if ($comptes['client']) {
    echo "Compte client démo : {$comptes['client']}\n";
}
$n = Installation::vehicules($db);
echo $n ? "$n véhicules ajoutés.\n" : "Des véhicules existent déjà : rien à ajouter (utilisez --reset pour recharger).\n";
