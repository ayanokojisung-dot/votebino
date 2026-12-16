<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/db.php';

try {
    $sqlCategories = "
        SELECT id_categorie, nom_categorie, votes_ouverts
        FROM categories
        ORDER BY id_categorie ASC
    ";
    $categories = $pdo->query($sqlCategories)->fetchAll();

    $sqlCandidats = "
        SELECT id_candidat, id_categorie, nom_affiche, info_complementaire, photo_url
        FROM candidats
        WHERE est_actif = 1
        ORDER BY id_candidat ASC
    ";
    $candidats = $pdo->query($sqlCandidats)->fetchAll();

    $candidatsParCategorie = [];
    foreach ($candidats as $candidat) {
        $catId = (int) $candidat['id_categorie'];
        $candidatsParCategorie[$catId][] = [
            'id_candidat'         => (int) $candidat['id_candidat'],
            'nom_affiche'         => $candidat['nom_affiche'],
            'info_complementaire' => $candidat['info_complementaire'],
            'photo_url'           => $candidat['photo_url'],
        ];
    }

    $resultat = [];
    foreach ($categories as $cat) {
        $catId = (int) $cat['id_categorie'];
        $resultat[] = [
            'id_categorie'  => $catId,
            'nom_categorie' => $cat['nom_categorie'],
            'votes_ouverts' => (bool) $cat['votes_ouverts'],
            'candidats'     => $candidatsParCategorie[$catId] ?? [],
        ];
    }

    echo json_encode([
        'success'    => true,
        'categories' => $resultat,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Impossible de charger les concours et candidats.',
    ]);
}