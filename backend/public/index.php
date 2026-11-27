<?php
declare(strict_types=1);

/*
 * Point d'entrée unique de l'API.
 * Développement : php -S localhost:8000 -t public public/index.php
 * Apache : voir public/.htaccess
 */

$chemin = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Avec le serveur intégré de PHP, laisser passer les fichiers statiques (photos, admin)
if (PHP_SAPI === 'cli-server') {
    if ($chemin === '/admin' ) {
        header('Location: /admin/');
        return true;
    }
    // Images partagées du projet (site-voitures/images), utilisées par le frontend via /images/...
    if (str_starts_with($chemin, '/images/')) {
        $dossier = realpath(dirname(__DIR__, 2) . '/images');
        $img = $dossier ? realpath($dossier . substr($chemin, 7)) : false;
        $types = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'svg' => 'image/svg+xml', 'avif' => 'image/avif'];
        $ext = strtolower(pathinfo((string) $img, PATHINFO_EXTENSION));
        if ($img && str_starts_with($img, $dossier . DIRECTORY_SEPARATOR) && is_file($img) && isset($types[$ext])) {
            header('Content-Type: ' . $types[$ext]);
            header('Cache-Control: public, max-age=86400');
            readfile($img);
            return true;
        }
        http_response_code(404);
        return true;
    }
    $fichier = __DIR__ . $chemin;
    if (is_file($fichier) || is_file(rtrim($fichier, '/') . '/index.html')) {
        return false;
    }
}

require dirname(__DIR__) . '/src/bootstrap.php';

use App\{Http, HttpError};

header('X-Content-Type-Options: nosniff');

// Message clair si une extension PHP requise n'est pas activée (fréquent avec PHP sous Windows)
$requises = ['mbstring', 'fileinfo', env('DB_DRIVER', 'sqlite') === 'mysql' ? 'pdo_mysql' : 'pdo_sqlite'];
if ($manquantes = array_values(array_filter($requises, fn($e) => !extension_loaded($e)))) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['erreur' => 'Extension(s) PHP à activer dans php.ini : ' . implode(', ', $manquantes)], JSON_UNESCAPED_UNICODE);
    exit;
}
Http::cors();

try {
    $routeur = require dirname(__DIR__) . '/src/routes.php';
    $routeur->dispatch($_SERVER['REQUEST_METHOD'], rtrim($chemin, '/') ?: '/');
} catch (HttpError $e) {
    $corps = ['erreur' => $e->getMessage()];
    if ($e->details) {
        $corps['champs'] = $e->details;
    }
    Http::json($corps, $e->status);
} catch (Throwable $e) {
    error_log((string) $e);
    Http::json(['erreur' => env('APP_ENV') === 'dev' ? $e->getMessage() : 'Erreur interne du serveur.'], 500);
}
