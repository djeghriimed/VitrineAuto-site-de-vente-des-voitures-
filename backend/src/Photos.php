<?php
declare(strict_types=1);

namespace App;

/** Envoi de photos d'annonces (JPEG, PNG, WebP ; 8 Mo max). */
final class Photos
{
    private const TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    private const TAILLE_MAX = 8 * 1024 * 1024;

    /** @return string[] URL publiques des fichiers enregistrés */
    public static function recevoir(int $vehiculeId): array
    {
        $fichiers = $_FILES['photos'] ?? $_FILES['photo'] ?? null;
        if (!$fichiers) {
            throw new HttpError(422, 'Aucun fichier reçu (champ "photos[]").');
        }
        // Normalise un envoi simple ou multiple
        $liste = [];
        if (is_array($fichiers['name'])) {
            foreach ($fichiers['name'] as $i => $_) {
                $liste[] = ['tmp' => $fichiers['tmp_name'][$i], 'err' => $fichiers['error'][$i], 'size' => $fichiers['size'][$i]];
            }
        } else {
            $liste[] = ['tmp' => $fichiers['tmp_name'], 'err' => $fichiers['error'], 'size' => $fichiers['size']];
        }

        $dossier = BASE_PATH . '/public/uploads/vehicules/' . $vehiculeId;
        if (!is_dir($dossier)) {
            mkdir($dossier, 0775, true);
        }
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $urls = [];
        foreach ($liste as $f) {
            if ($f['err'] !== UPLOAD_ERR_OK) {
                throw new HttpError(422, 'Échec de l\'envoi d\'un fichier.');
            }
            if ($f['size'] > self::TAILLE_MAX) {
                throw new HttpError(413, 'Photo trop lourde (8 Mo maximum).');
            }
            $mime = $finfo->file($f['tmp']);
            if (!isset(self::TYPES[$mime]) || @getimagesize($f['tmp']) === false) {
                throw new HttpError(415, 'Format accepté : JPEG, PNG ou WebP.');
            }
            $nom = bin2hex(random_bytes(8)) . '.' . self::TYPES[$mime];
            if (!move_uploaded_file($f['tmp'], "$dossier/$nom")) {
                throw new HttpError(500, 'Impossible d\'enregistrer la photo.');
            }
            $urls[] = "/uploads/vehicules/$vehiculeId/$nom";
        }
        return $urls;
    }

    /** Supprime le fichier d'une photo envoyée sur ce serveur (les URL externes sont ignorées). */
    public static function supprimerFichier(string $url): void
    {
        if (preg_match('#^/uploads/vehicules/\d+/[a-f0-9]{16}\.(jpg|png|webp)$#', $url)) {
            @unlink(BASE_PATH . '/public' . $url);
        }
    }
}
