<?php
declare(strict_types=1);

namespace App;

/**
 * API externes gratuites et sans clé, appelées côté serveur avec un cache fichier de 24 h.
 *  - Géoplateforme IGN (ex-API Adresse data.gouv.fr) : autocomplétion d'adresses et de villes françaises.
 *  - NHTSA vPIC : décodage d'un numéro VIN (marque, année, motorisation) et liste des modèles d'une marque,
 *    pour pré-remplir les annonces dans l'espace admin.
 */
final class Externes
{
    private const DUREE_CACHE = 86400;

    public function adresses(string $q, int $limite = 5): array
    {
        $q = trim($q);
        if (mb_strlen($q) < 3) {
            throw new HttpError(422, 'Saisissez au moins 3 caractères.');
        }
        $json = $this->appeler('https://data.geopf.fr/geocodage/search?' . http_build_query([
            'q' => $q, 'limit' => max(1, min(10, $limite)), 'index' => 'address',
        ]));
        return array_map(fn($f) => [
            'libelle' => $f['properties']['label'] ?? '',
            'code_postal' => $f['properties']['postcode'] ?? null,
            'ville' => $f['properties']['city'] ?? null,
            'longitude' => $f['geometry']['coordinates'][0] ?? null,
            'latitude' => $f['geometry']['coordinates'][1] ?? null,
        ], $json['features'] ?? []);
    }

    public function decoderVin(string $vin): array
    {
        $vin = strtoupper(trim($vin));
        if (!preg_match('/^[A-HJ-NPR-Z0-9]{17}$/', $vin)) {
            throw new HttpError(422, 'Numéro VIN invalide (17 caractères, sans I, O ni Q).');
        }
        $json = $this->appeler("https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/$vin?format=json");
        $r = $json['Results'][0] ?? [];
        $val = fn(string $k) => ($r[$k] ?? '') !== '' ? $r[$k] : null;
        $energies = [
            'Gasoline' => 'Essence', 'Diesel' => 'Diesel', 'Electric' => 'Électrique',
            'Flexible Fuel Vehicle (FFV)' => 'Éthanol', 'Liquefied Petroleum Gas (propane or LPG)' => 'GPL',
        ];
        $carbu = $val('FuelTypePrimary');
        $energie = $energies[$carbu] ?? null;
        if ($val('ElectrificationLevel') && $energie !== 'Électrique') {
            $energie = str_contains((string) $val('ElectrificationLevel'), 'PHEV') ? 'Hybride rechargeable' : 'Hybride';
        }
        return [
            'vin' => $vin,
            'marque' => $val('Make') ? mb_convert_case(mb_strtolower($val('Make')), MB_CASE_TITLE) : null,
            'modele' => $val('Model'),
            'annee' => $val('ModelYear') ? (int) $val('ModelYear') : null,
            'energie' => $energie,
            'puissance_ch' => $val('EngineHP') ? (int) round((float) $val('EngineHP') * 1.01387) : null,
            'portes' => $val('Doors') ? (int) $val('Doors') : null,
            'constructeur' => $val('Manufacturer'),
            'remarque' => 'Données indicatives (base américaine NHTSA) : vérifiez-les avec la carte grise.',
        ];
    }

    public function modeles(string $marque): array
    {
        $marque = trim($marque);
        if ($marque === '') {
            throw new HttpError(422, 'Paramètre "marque" obligatoire.');
        }
        $json = $this->appeler('https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMake/' . rawurlencode($marque) . '?format=json');
        $noms = array_unique(array_map(fn($m) => trim($m['Model_Name']), $json['Results'] ?? []));
        sort($noms, SORT_NATURAL | SORT_FLAG_CASE);
        return array_values($noms);
    }

    private function appeler(string $url): array
    {
        $cache = BASE_PATH . '/data/cache/' . sha1($url) . '.json';
        if (is_file($cache) && filemtime($cache) > time() - self::DUREE_CACHE) {
            return json_decode((string) file_get_contents($cache), true) ?: [];
        }
        $ctx = stream_context_create(['http' => [
            'timeout' => 8,
            'header' => "Accept: application/json\r\nUser-Agent: site-voitures/1.0\r\n",
            'ignore_errors' => true,
        ]]);
        $corps = @file_get_contents($url, false, $ctx);
        $statut = isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m) ? (int) $m[1] : 0;
        $json = $corps !== false ? json_decode($corps, true) : null;
        if ($statut !== 200 || !is_array($json)) {
            throw new HttpError(502, 'Service externe indisponible, réessayez plus tard.');
        }
        if (!is_dir(dirname($cache))) {
            mkdir(dirname($cache), 0775, true);
        }
        file_put_contents($cache, $corps);
        return $json;
    }
}
