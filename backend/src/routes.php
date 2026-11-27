<?php
declare(strict_types=1);

use App\{Auth, Contact, Database, Externes, Favoris, Http, HttpError, Photos, Router, Vehicules};

$db = Database::get();
$vehicules = new Vehicules($db);
$contact = new Contact($db);
$auth = new Auth($db);
$favoris = new Favoris($db, $vehicules);
$externes = new Externes();
$r = new Router();

// Enveloppe : exige un rôle avant d'exécuter la route
$role = fn(string $role, callable $h) => function (...$args) use ($auth, $role, $h) {
    $h($auth->exiger($role), ...$args);
};

/* =========================================================
 * Public
 * ========================================================= */

$r->add('GET', '/api', fn() => Http::json(['nom' => 'API site de vente de voitures', 'version' => '1.0']));

$r->add('GET', '/api/vehicules', fn() => Http::json($vehicules->rechercher($_GET)));

$r->add('GET', '/api/vehicules/{id}', function (string $id) use ($vehicules) {
    Http::json($vehicules->trouver($id) ?? throw new HttpError(404, 'Véhicule introuvable.'));
});

$r->add('GET', '/api/filtres', fn() => Http::json($vehicules->filtres()));

// Si un client est connecté, la demande est rattachée à son compte
$r->add('POST', '/api/contact', function () use ($contact, $auth) {
    $compte = $auth->courant();
    $clientId = ($compte && $compte['role'] === 'client') ? $compte['id'] : null;
    $res = $contact->enregistrer(Http::body(), Http::clientIpHash(), $clientId);
    Http::json(['ok' => true, 'id' => $res['id'], 'message' => 'Merci, votre demande a bien été envoyée. Nous vous recontactons rapidement.'], 201);
});

// Autocomplétion d'adresse (Géoplateforme IGN), utile pour le formulaire de reprise ou l'inscription
$r->add('GET', '/api/externe/adresses', fn() => Http::json($externes->adresses((string) ($_GET['q'] ?? ''), (int) ($_GET['limite'] ?? 5))));

/* =========================================================
 * Authentification (admin et client)
 * ========================================================= */

$r->add('POST', '/api/auth/connexion', function () use ($auth) {
    $b = Http::body();
    Http::json($auth->connecter((string) ($b['email'] ?? ''), (string) ($b['mot_de_passe'] ?? '')));
});

$r->add('POST', '/api/auth/inscription', fn() => Http::json($auth->inscrireClient(Http::body()), 201));

$r->add('POST', '/api/auth/deconnexion', function () use ($auth) {
    $auth->deconnecter();
    Http::json(['ok' => true]);
});

$r->add('GET', '/api/auth/moi', fn() => Http::json($auth->exiger()));

/* =========================================================
 * Espace client
 * ========================================================= */

$r->add('PATCH', '/api/client/profil', $role('client', fn($c) => Http::json($auth->modifierClient($c['id'], Http::body()))));

$r->add('DELETE', '/api/client/profil', $role('client', function ($c) use ($auth) {
    $auth->supprimerClient($c['id']);
    Http::json(['ok' => true]);
}));

$r->add('GET', '/api/client/favoris', $role('client', fn($c) => Http::json($favoris->lister($c['id']))));

$r->add('POST', '/api/client/favoris', $role('client', function ($c) use ($favoris) {
    $favoris->ajouter($c['id'], Http::body()['vehicule_id'] ?? null);
    Http::json($favoris->lister($c['id']), 201);
}));

$r->add('DELETE', '/api/client/favoris/{id}', $role('client', function ($c, string $id) use ($favoris) {
    $favoris->retirer($c['id'], (int) $id);
    Http::json($favoris->lister($c['id']));
}));

$r->add('GET', '/api/client/demandes', $role('client', function ($c) use ($contact) {
    $res = $contact->lister(['client_id' => $c['id'], 'par_page' => 100]);
    // Le client ne voit pas les notes internes du garage
    Http::json(array_map(function ($d) {
        unset($d['note_interne'], $d['client_id']);
        return $d;
    }, $res['data']));
}));

/* =========================================================
 * Espace administrateur
 * ========================================================= */

$r->add('GET', '/api/admin/stats', $role('admin', function () use ($db) {
    $q = fn(string $sql) => (int) $db->query($sql)->fetchColumn();
    $enLigne = "statut IN ('disponible','reserve')";
    Http::json([
        'vehicules_total' => $q("SELECT COUNT(*) FROM vehicules WHERE $enLigne"),
        'vehicules_neufs' => $q("SELECT COUNT(*) FROM vehicules WHERE $enLigne AND etat = 'neuf'"),
        'vehicules_occasion' => $q("SELECT COUNT(*) FROM vehicules WHERE $enLigne AND etat = 'occasion'"),
        'vehicules_reserves' => $q("SELECT COUNT(*) FROM vehicules WHERE statut = 'reserve'"),
        'vehicules_vendus' => $q("SELECT COUNT(*) FROM vehicules WHERE statut = 'vendu'"),
        'brouillons' => $q("SELECT COUNT(*) FROM vehicules WHERE statut = 'brouillon'"),
        'demandes_nouvelles' => $q("SELECT COUNT(*) FROM demandes_contact WHERE statut = 'nouvelle'"),
        'demandes_total' => $q('SELECT COUNT(*) FROM demandes_contact'),
        'clients_total' => $q('SELECT COUNT(*) FROM clients'),
        'valeur_stock' => $q("SELECT COALESCE(SUM(prix), 0) FROM vehicules WHERE $enLigne"),
    ]);
}));

$r->add('GET', '/api/admin/referentiel', $role('admin', fn() => Http::json([
    'etats' => Vehicules::ETATS, 'energies' => Vehicules::ENERGIES, 'boites' => Vehicules::BOITES,
    'formes' => Vehicules::FORMES, 'critair' => Vehicules::CRITAIR, 'statuts' => Vehicules::STATUTS,
    'types_demande' => Contact::TYPES, 'statuts_demande' => Contact::STATUTS,
])));

$r->add('GET', '/api/admin/vehicules', $role('admin', fn() => Http::json($vehicules->rechercher($_GET, true))));

$r->add('GET', '/api/admin/vehicules/{id}', $role('admin', function ($a, string $id) use ($vehicules) {
    Http::json($vehicules->trouver($id, true) ?? throw new HttpError(404, 'Véhicule introuvable.'));
}));

$r->add('POST', '/api/admin/vehicules', $role('admin', fn() => Http::json($vehicules->creer(Http::body()), 201)));

$modifier = $role('admin', function ($a, string $id) use ($vehicules) {
    Http::json($vehicules->modifier((int) $id, Http::body()) ?? throw new HttpError(404, 'Véhicule introuvable.'));
});
$r->add('PUT', '/api/admin/vehicules/{id}', $modifier);
$r->add('PATCH', '/api/admin/vehicules/{id}', $modifier);

$r->add('DELETE', '/api/admin/vehicules/{id}', $role('admin', function ($a, string $id) use ($vehicules) {
    $v = $vehicules->trouver($id, true) ?? throw new HttpError(404, 'Véhicule introuvable.');
    foreach ($v['photos'] as $url) {
        Photos::supprimerFichier($url);
    }
    $vehicules->supprimer($v['id']);
    Http::json(['ok' => true]);
}));

// Envoi multipart : champ "photo" (un fichier) ou "photos[]" (plusieurs)
$r->add('POST', '/api/admin/vehicules/{id}/photos', $role('admin', function ($a, string $id) use ($vehicules) {
    $v = $vehicules->trouver($id, true) ?? throw new HttpError(404, 'Véhicule introuvable.');
    $urls = Photos::recevoir($v['id']);
    Http::json($vehicules->modifier($v['id'], ['photos' => array_merge($v['photos'], $urls)]), 201);
}));

$r->add('DELETE', '/api/admin/vehicules/{id}/photos/{index}', $role('admin', function ($a, string $id, string $index) use ($vehicules) {
    $v = $vehicules->trouver($id, true) ?? throw new HttpError(404, 'Véhicule introuvable.');
    $i = (int) $index;
    if (!ctype_digit($index) || !isset($v['photos'][$i])) {
        throw new HttpError(404, 'Photo introuvable.');
    }
    Photos::supprimerFichier($v['photos'][$i]);
    array_splice($v['photos'], $i, 1);
    Http::json($vehicules->modifier($v['id'], ['photos' => $v['photos']]));
}));

$r->add('GET', '/api/admin/demandes', $role('admin', fn() => Http::json($contact->lister($_GET))));

$r->add('PATCH', '/api/admin/demandes/{id}', $role('admin', function ($a, string $id) use ($contact) {
    $contact->modifier((int) $id, Http::body()) || throw new HttpError(404, 'Demande introuvable.');
    Http::json(['ok' => true]);
}));

$r->add('DELETE', '/api/admin/demandes/{id}', $role('admin', function ($a, string $id) use ($contact) {
    $contact->supprimer((int) $id) || throw new HttpError(404, 'Demande introuvable.');
    Http::json(['ok' => true]);
}));

// Aides à la saisie d'annonce (API NHTSA vPIC, gratuite)
$r->add('GET', '/api/admin/externe/vin/{vin}', $role('admin', fn($a, string $vin) => Http::json($externes->decoderVin($vin))));
$r->add('GET', '/api/admin/externe/modeles', $role('admin', fn() => Http::json($externes->modeles((string) ($_GET['marque'] ?? '')))));

return $r;
