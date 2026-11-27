<?php
declare(strict_types=1);

/*
 * Tests de bout en bout de l'API (serveur PHP intégré + base SQLite temporaire).
 * Usage : php tests/api_test.php
 */

$racine = dirname(__DIR__);
$base = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'voitures_test_' . getmypid() . '.sqlite';
$port = 8765;
$nul = PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null';

foreach (['pdo_sqlite', 'mbstring', 'fileinfo'] as $ext) {
    if (!extension_loaded($ext)) {
        fwrite(STDERR, "Extension PHP manquante : $ext (activez « extension=$ext » dans php.ini)\n");
        exit(1);
    }
}

// Serveur PHP intégré sur une base temporaire (fonctionne sous Windows, macOS et Linux).
// Pas de seed : la base doit se créer et se remplir toute seule au premier appel.
$variables = array_merge(getenv(), [
    'DB_SQLITE_PATH' => $base, 'ADMIN_EMAIL' => 'admin@test.fr', 'ADMIN_PASSWORD' => 'motdepasse-admin', 'APP_ENV' => 'dev',
]);
$serveur = proc_open(
    [PHP_BINARY, '-S', "127.0.0.1:$port", '-t', "$racine/public", "$racine/public/index.php"],
    [0 => ['file', $nul, 'r'], 1 => ['file', $nul, 'w'], 2 => ['file', $nul, 'w']],
    $pipes,
    $racine,
    $variables
);
$pret = false;
for ($i = 0; $i < 100 && !$pret; $i++) {
    usleep(100000);
    $f = @fsockopen('127.0.0.1', $port, $errno, $errstr, 0.2);
    if ($f) { fclose($f); $pret = true; }
}
if (!$pret) {
    fwrite(STDERR, "Le serveur de test n'a pas démarré sur le port $port.\n");
    proc_terminate($serveur);
    exit(1);
}

$ok = 0;
$ko = 0;
function verifier(string $nom, bool $cond, mixed $info = null): void
{
    global $ok, $ko;
    if ($cond) { $ok++; echo "  ✓ $nom\n"; }
    else { $ko++; echo "  ✗ $nom\n"; if ($info !== null) echo '    ' . json_encode($info, JSON_UNESCAPED_UNICODE) . "\n"; }
}

/** Requête HTTP sans l'extension curl. Retourne [statut, corps JSON décodé, en-têtes]. */
function requete(string $methode, string $chemin, array $entetes = [], ?string $contenu = null): array
{
    global $port;
    $ctx = stream_context_create(['http' => [
        'method' => $methode, 'header' => implode("\r\n", $entetes), 'content' => $contenu ?? '',
        'ignore_errors' => true, 'timeout' => 10,
    ]]);
    $rep = @file_get_contents("http://127.0.0.1:$port$chemin", false, $ctx);
    $h = $http_response_header ?? [];
    $statut = isset($h[0]) && preg_match('/\s(\d{3})/', $h[0], $m) ? (int) $m[1] : 0;
    return [$statut, json_decode((string) $rep, true), $h];
}

/** $fichier = [champ, chemin, type MIME, nom] pour un envoi multipart. */
function api(string $methode, string $chemin, ?array $corps = null, ?string $jeton = null, ?array $fichier = null): array
{
    $h = [];
    $contenu = null;
    if ($jeton) $h[] = "Authorization: Bearer $jeton";
    if ($fichier) {
        [$champ, $fichierChemin, $type, $nom] = $fichier;
        $limite = 'limite' . bin2hex(random_bytes(8));
        $h[] = "Content-Type: multipart/form-data; boundary=$limite";
        $contenu = "--$limite\r\nContent-Disposition: form-data; name=\"$champ\"; filename=\"$nom\"\r\nContent-Type: $type\r\n\r\n"
            . file_get_contents($fichierChemin) . "\r\n--$limite--\r\n";
    } elseif ($corps !== null) {
        $h[] = 'Content-Type: application/json';
        $contenu = json_encode($corps);
    }
    [$statut, $json] = requete($methode, $chemin, $h, $contenu);
    return [$statut, $json];
}

echo "Catalogue public\n";
[$s, $r] = api('GET', '/api/vehicules');
verifier('liste 14 véhicules', $s === 200 && $r['total'] === 14, [$s, $r['total'] ?? $r]);
verifier('champs de la maquette présents', isset($r['data'][0]['energie'], $r['data'][0]['cv'], $r['data'][0]['forme'], $r['data'][0]['garantie']));
[$s, $r] = api('GET', '/api/vehicules?etat=neuf&energie=' . urlencode('Électrique,Hybride') . '&tri=prix-asc');
verifier('filtre neuf + énergies + tri', $r['total'] === 3 && $r['data'][0]['prix'] <= $r['data'][1]['prix'], $r['total'] ?? $r);
[$s, $r] = api('GET', '/api/vehicules?prix_max=18000&km_max=50000');
verifier('filtre prix et km', $r['total'] > 0 && !array_filter($r['data'], fn($v) => $v['prix'] > 18000 || $v['km'] > 50000));
[$s, $r] = api('GET', '/api/vehicules?q=clio%20hybrid');
verifier('recherche texte', $r['total'] === 1 && $r['data'][0]['modele'] === 'Clio V', $r['total'] ?? $r);
[$s, $r] = api('GET', '/api/vehicules?marque=renault&par_page=2&page=2');
verifier('pagination', $r['page'] === 2 && count($r['data']) === 1 && $r['pages'] === 2, $r);
[$s, $r] = api('GET', '/api/vehicules?q=megane');
verifier('recherche sans accent', $r['total'] === 1 && $r['data'][0]['modele'] === 'Mégane E-Tech', $r['total'] ?? $r);
[$s, $r] = api('GET', '/api/vehicules/1');
verifier('détail par id', $s === 200 && $r['marque'] === 'Peugeot');
[$s, $r2] = api('GET', '/api/vehicules/' . $r['slug']);
verifier('détail par slug', $s === 200 && $r2['id'] === 1, $r['slug']);
[$s] = api('GET', '/api/vehicules/9999');
verifier('404 véhicule inconnu', $s === 404);
[$s, $r] = api('GET', '/api/filtres');
verifier('filtres', $s === 200 && count($r['marques']) === 11 && $r['bornes']['prix_max'] === 41990, $r['bornes'] ?? $r);

echo "Contact\n";
$demande = ['type' => 'essai', 'vehicule_id' => 2, 'prenom' => 'Marie', 'nom' => 'Durand', 'email' => 'marie@example.fr',
    'telephone' => '06 12 34 56 78', 'date_essai' => date('Y-m-d', strtotime('+3 days')), 'message' => 'Bonjour', 'consentement' => true];
[$s, $r] = api('POST', '/api/contact', $demande);
verifier('demande valide acceptée', $s === 201 && $r['ok'] === true, $r);
[$s, $r] = api('POST', '/api/contact', ['nom' => '', 'email' => 'x', 'telephone' => '123', 'message' => '', 'consentement' => false]);
verifier('demande invalide refusée (422)', $s === 422 && isset($r['champs']['email'], $r['champs']['nom'], $r['champs']['consentement'], $r['champs']['telephone']), $r);

echo "Authentification\n";
[$s, $r] = api('POST', '/api/auth/connexion', ['email' => 'client@demo.fr', 'mot_de_passe' => 'client123']);
verifier('compte client démo', $s === 200 && $r['utilisateur']['role'] === 'client', $r);
[$s, $r] = api('GET', '/api/client/demandes', null, $r['token'] ?? '');
verifier('demande d\'exemple du client démo', $s === 200 && count($r) === 1 && $r[0]['vehicule'] !== null, $r);
[$s] = api('GET', '/api/admin/stats');
verifier('admin sans jeton : 401', $s === 401);
[$s, $r] = api('POST', '/api/auth/connexion', ['email' => 'admin@test.fr', 'mot_de_passe' => 'faux']);
verifier('mauvais mot de passe : 401', $s === 401);
[$s, $r] = api('POST', '/api/auth/connexion', ['email' => 'admin@test.fr', 'mot_de_passe' => 'motdepasse-admin']);
$admin = $r['token'] ?? '';
verifier('connexion admin', $s === 200 && $r['utilisateur']['role'] === 'admin', $r);
[$s, $r] = api('POST', '/api/auth/inscription', ['prenom' => 'Paul', 'nom' => 'Martin', 'email' => 'paul@example.fr', 'telephone' => '0612345678', 'mot_de_passe' => 'unmotdepasse', 'consentement' => true]);
$client = $r['token'] ?? '';
verifier('inscription client', $s === 201 && $r['utilisateur']['role'] === 'client', $r);
[$s, $r] = api('POST', '/api/auth/inscription', ['nom' => 'Paul', 'email' => 'paul@example.fr', 'mot_de_passe' => 'unmotdepasse', 'consentement' => true]);
verifier('e-mail déjà utilisé : 422', $s === 422);
[$s, $r] = api('GET', '/api/auth/moi', null, $client);
verifier('moi (client)', $s === 200 && $r['email'] === 'paul@example.fr');
[$s] = api('GET', '/api/admin/stats', null, $client);
verifier('client sur route admin : 403', $s === 403);

echo "Espace client\n";
[$s, $r] = api('POST', '/api/client/favoris', ['vehicule_id' => 3], $client);
verifier('ajout favori', $s === 201 && $r[0]['id'] === 3, $r);
api('POST', '/api/client/favoris', ['vehicule_id' => 3], $client);
[$s, $r] = api('GET', '/api/client/favoris', null, $client);
verifier('favori non dupliqué', count($r) === 1);
[$s, $r] = api('DELETE', '/api/client/favoris/3', null, $client);
verifier('retrait favori', $s === 200 && $r === []);
$demande['email'] = 'paul@example.fr';
api('POST', '/api/contact', $demande, $client);
[$s, $r] = api('GET', '/api/client/demandes', null, $client);
verifier('mes demandes (rattachée au compte)', $s === 200 && count($r) === 1 && isset($r[0]['cree_le']) && !isset($r[0]['note_interne']), $r);
[$s, $r] = api('PATCH', '/api/client/profil', ['telephone' => '0701020304'], $client);
verifier('modifier profil', $s === 200 && $r['telephone'] === '0701020304', $r);

echo "Espace admin\n";
[$s, $r] = api('GET', '/api/admin/stats', null, $admin);
verifier('stats', $s === 200 && $r['vehicules_total'] === 14 && $r['demandes_nouvelles'] === 3 && $r['valeur_stock'] > 0, $r);
$nouveau = ['marque' => 'Opel', 'modele' => 'Corsa', 'version' => '1.2 75 Edition', 'etat' => 'occasion', 'annee' => 2021, 'km' => 35000,
    'prix' => 11990, 'energie' => 'Essence', 'boite' => 'Manuelle', 'forme' => 'citadine', 'critair' => 1, 'statut' => 'brouillon'];
[$s, $v] = api('POST', '/api/admin/vehicules', $nouveau, $admin);
verifier('créer annonce', $s === 201 && $v['slug'] === 'opel-corsa-1-2-75-edition-2021' && $v['critair'] === 1, $v);
[$s] = api('GET', '/api/vehicules/' . $v['id']);
verifier('brouillon invisible au public', $s === 404);
[$s, $r] = api('POST', '/api/admin/vehicules', ['marque' => 'X', 'energie' => 'Charbon'], $admin);
verifier('annonce invalide : 422', $s === 422 && isset($r['champs']['energie'], $r['champs']['prix']), $r);
[$s, $r] = api('PUT', '/api/admin/vehicules/' . $v['id'], ['statut' => 'disponible', 'prix' => 11490], $admin);
verifier('modifier annonce', $s === 200 && $r['prix'] === 11490 && $r['statut'] === 'disponible');
$img = tempnam(sys_get_temp_dir(), 'img') . '.png';
// PNG 1×1 pixel (pas besoin de l'extension gd)
file_put_contents($img, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='));
[$s, $r] = api('POST', '/api/admin/vehicules/' . $v['id'] . '/photos', null, $admin, ['photo', $img, 'image/png', 'a.png']);
verifier('envoi photo', $s === 201 && count($r['photos']) === 1 && is_file("$racine/public" . $r['photos'][0]), $r);
$faux = tempnam(sys_get_temp_dir(), 'txt');
file_put_contents($faux, '<?php echo 1;');
[$s] = api('POST', '/api/admin/vehicules/' . $v['id'] . '/photos', null, $admin, ['photo', $faux, 'image/png', 'x.php']);
verifier('fichier non image refusé', $s === 415);
$chemin = "$racine/public" . $r['photos'][0];
[$s, $r] = api('DELETE', '/api/admin/vehicules/' . $v['id'] . '/photos/0', null, $admin);
clearstatcache();
verifier('suppression photo', $s === 200 && $r['photos'] === [] && !is_file($chemin), [$s, $r]);
[$s, $r] = api('GET', '/api/admin/demandes?statut=nouvelle', null, $admin);
verifier('liste demandes', $s === 200 && $r['total'] === 3 && $r['data'][0]['vehicule'] !== null, $r);
[$s] = api('PATCH', '/api/admin/demandes/' . $r['data'][0]['id'], ['statut' => 'traitee', 'note_interne' => 'Rappelé'], $admin);
verifier('changer statut demande', $s === 200);
[$s] = api('DELETE', '/api/admin/vehicules/' . $v['id'], null, $admin);
verifier('supprimer annonce', $s === 200);
[$s] = api('POST', '/api/auth/deconnexion', null, $admin);
[$s] = api('GET', '/api/admin/stats', null, $admin);
verifier('jeton invalide après déconnexion', $s === 401);

echo "Divers\n";
[, , $entetes] = requete('OPTIONS', '/api/vehicules', ['Origin: http://localhost:4200']);
$rep = implode("\n", $entetes);
verifier('CORS pour Angular (localhost:4200)', str_contains($rep, 'Access-Control-Allow-Origin: http://localhost:4200') && str_contains($rep, 'Authorization'));
[$s] = api('GET', '/api/inexistant');
verifier('route inconnue : 404', $s === 404);

proc_terminate($serveur);
proc_close($serveur);
usleep(200000);
foreach ([$base, "$base-wal", "$base-shm", $img, $faux] as $f) {
    @unlink($f);
}
echo "\n$ok réussis, $ko échoués\n";
exit($ko ? 1 : 0);
