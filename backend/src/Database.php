<?php
declare(strict_types=1);

namespace App;

use PDO;

final class Database
{
    private static ?PDO $pdo = null;

    public static function get(): PDO
    {
        if (self::$pdo === null) {
            self::$pdo = self::connect();
        }
        return self::$pdo;
    }

    public static function driver(): string
    {
        return self::get()->getAttribute(PDO::ATTR_DRIVER_NAME);
    }

    private static function connect(): PDO
    {
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        if (env('DB_DRIVER', 'sqlite') === 'mysql') {
            $dsn = sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
                env('DB_HOST', '127.0.0.1'),
                env('DB_PORT', '3306'),
                env('DB_NAME', 'voitures')
            );
            return new PDO($dsn, env('DB_USER', 'root'), env('DB_PASSWORD', ''), $options);
        }

        $path = env('DB_SQLITE_PATH', 'data/voitures.sqlite');
        // Chemin relatif = relatif au dossier backend (absolu : /… sous Linux/macOS, C:\… sous Windows)
        if ($path !== ':memory:' && !preg_match('#^(/|\\\\|[A-Za-z]:[\\\\/])#', $path)) {
            $path = BASE_PATH . '/' . $path;
        }
        $isNew = $path === ':memory:' || !is_file($path);
        if ($path !== ':memory:' && !is_dir(dirname($path))) {
            mkdir(dirname($path), 0775, true);
        }
        $pdo = new PDO('sqlite:' . $path, null, null, $options);
        $pdo->exec('PRAGMA foreign_keys = ON');
        $pdo->exec('PRAGMA journal_mode = WAL');
        if ($isNew) {
            // Premier lancement : tables + données de démonstration, sans aucune commande à taper
            $pdo->exec((string) file_get_contents(BASE_PATH . '/database/schema.sqlite.sql'));
            if (env('AUTO_SEED', '1') === '1') {
                Installation::comptes($pdo);
                Installation::vehicules($pdo);
            }
        }
        return $pdo;
    }
}
