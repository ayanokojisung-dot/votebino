<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Méthode non autorisée.',
    ]);
    exit;
}

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

if (!is_array($data) || empty($data['votes']) || !is_array($data['votes'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Aucun vote valide reçu.',
    ]);
    exit;
}

$ipVotant = $_SERVER['REMOTE_ADDR'] ?? null;

try {
    // Anti-rafale léger : bloque un renvoi trop rapide depuis la même IP (< 10 secondes)
    if ($ipVotant !== null && $ipVotant !== '') {
        $stmtCooldown = $pdo->prepare("
            SELECT COUNT(*)
            FROM votes
            WHERE ip_votant = :ip
              AND date_heure_vote >= (NOW() - INTERVAL 10 SECOND)
        ");
        $stmtCooldown->execute(['ip' => $ipVotant]);
        if ((int) $stmtCooldown->fetchColumn() > 0) {
            http_response_code(429);
            echo json_encode([
                'success' => false,
                'message' => 'Patientez quelques secondes avant de soumettre à nouveau.',
            ]);
            exit;
        }
    }

    $stmtCheck = $pdo->prepare("
        SELECT cand.id_candidat
        FROM candidats cand
        INNER JOIN categories cat ON cat.id_categorie = cand.id_categorie
        WHERE cand.id_candidat = :id_candidat
          AND cand.id_categorie = :id_categorie
          AND cand.est_actif = 1
          AND cat.votes_ouverts = 1
        LIMIT 1
    ");

    $stmtInsert = $pdo->prepare("
        INSERT INTO votes (id_candidat, id_categorie, ip_votant)
        VALUES (:id_candidat, :id_categorie, :ip_votant)
    ");

    $votesValides = [];
    foreach ($data['votes'] as $item) {
        if (!isset($item['id_categorie'], $item['id_candidat'])) {
            continue;
        }

        $idCategorie = filter_var($item['id_categorie'], FILTER_VALIDATE_INT);
        $idCandidat  = filter_var($item['id_candidat'], FILTER_VALIDATE_INT);

        if ($idCategorie === false || $idCandidat === false || $idCategorie <= 0 || $idCandidat <= 0) {
            continue;
        }

        $stmtCheck->execute([
            'id_candidat'  => $idCandidat,
            'id_categorie' => $idCategorie,
        ]);

        if ($stmtCheck->fetchColumn() !== false) {
            // Évite les doublons pour la même catégorie dans une même soumission
            $votesValides[$idCategorie] = $idCandidat;
        }
    }

    if (empty($votesValides)) {
        http_response_code(422);
        echo json_encode([
            'success' => false,
            'message' => 'Les choix sélectionnés ne sont pas disponibles ou les votes sont fermés.',
        ]);
        exit;
    }

    $pdo->beginTransaction();
    foreach ($votesValides as $idCat => $idCand) {
        $stmtInsert->execute([
            'id_candidat'  => $idCand,
            'id_categorie' => $idCat,
            'ip_votant'    => $ipVotant,
        ]);
    }
    $pdo->commit();

    echo json_encode([
        'success'        => true,
        'message'        => 'Vote enregistré avec succès.',
        'nb_votes_enreg' => count($votesValides),
        'redirect'       => 'merci.html',
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Erreur lors de l’enregistrement des votes.',
    ]);
}