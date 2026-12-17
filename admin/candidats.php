<?php
declare(strict_types=1);

require_once __DIR__ . '/auth_check.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/includes/admin_common.php';

$csrfToken = adminCsrfToken();

const UPLOAD_DIR = __DIR__ . '/../public/uploads/candidats';
const UPLOAD_WEB_PREFIX = 'uploads/candidats/';
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 Mo
const ALLOWED_MIME_TYPES = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp',
];

/**
 * Valide et enregistre une photo uploadée de manière sécurisée (RG-04).
 *
 * @throws RuntimeException Si le fichier est invalide ou ne peut pas être enregistré.
 */
function handleSecurePhotoUpload(array $file): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        $errorMessages = [
            UPLOAD_ERR_INI_SIZE   => 'La photo dépasse la taille maximale autorisée par le serveur.',
            UPLOAD_ERR_FORM_SIZE  => 'La photo dépasse la taille maximale autorisée.',
            UPLOAD_ERR_PARTIAL    => 'Le téléversement de la photo a été interrompu.',
            UPLOAD_ERR_NO_FILE    => 'Veuillez sélectionner une photo pour le candidat.',
            UPLOAD_ERR_NO_TMP_DIR => 'Dossier temporaire manquant sur le serveur.',
            UPLOAD_ERR_CANT_WRITE => 'Impossible d’écrire le fichier sur le disque.',
        ];
        $code = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        throw new RuntimeException($errorMessages[$code] ?? 'Erreur lors du téléversement de la photo.');
    }

    $tmpName = $file['tmp_name'] ?? '';
    if ($tmpName === '' || !is_uploaded_file($tmpName)) {
        throw new RuntimeException('Fichier téléversé invalide.');
    }

    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > MAX_FILE_SIZE) {
        throw new RuntimeException('La photo doit peser au maximum 2 Mo.');
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeType = $finfo->file($tmpName);
    if ($mimeType === false || !isset(ALLOWED_MIME_TYPES[$mimeType])) {
        throw new RuntimeException('Format non autorisé. Utilisez uniquement JPG, PNG ou WebP.');
    }

    if (@getimagesize($tmpName) === false) {
        throw new RuntimeException('Le fichier fourni n’est pas une image valide.');
    }

    if (!is_dir(UPLOAD_DIR) && !mkdir(UPLOAD_DIR, 0755, true) && !is_dir(UPLOAD_DIR)) {
        throw new RuntimeException('Impossible de créer le dossier de destination des photos.');
    }

    $extension = ALLOWED_MIME_TYPES[$mimeType];
    $filename = bin2hex(random_bytes(16)) . '.' . $extension;
    $destination = UPLOAD_DIR . DIRECTORY_SEPARATOR . $filename;

    if (!move_uploaded_file($tmpName, $destination)) {
        throw new RuntimeException('Échec de l’enregistrement de la photo.');
    }

    return UPLOAD_WEB_PREFIX . $filename;
}

/**
 * Supprime une ancienne photo locale du dossier d'uploads si applicable.
 */
function deleteLocalPhotoIfOwned(string $photoUrl): void
{
    if (strpos($photoUrl, UPLOAD_WEB_PREFIX) !== 0) {
        return;
    }
    $basename = basename($photoUrl);
    if ($basename === '' || $basename === '.' || $basename === '..') {
        return;
    }
    $fullPath = UPLOAD_DIR . DIRECTORY_SEPARATOR . $basename;
    if (is_file($fullPath)) {
        @unlink($fullPath);
    }
}

$categories = $pdo->query("
    SELECT id_categorie, nom_categorie, votes_ouverts
    FROM categories
    ORDER BY id_categorie ASC
")->fetchAll();

$categoriesMap = [];
foreach ($categories as $cat) {
    $categoriesMap[(int) $cat['id_categorie']] = $cat;
}

$flashSuccess = '';
$flashError = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!adminVerifyCsrf($_POST['csrf_token'] ?? null)) {
        $flashError = 'Jeton de sécurité invalide. Veuillez recharger la page.';
    } else {
        $action = $_POST['action'] ?? '';

        try {
            if ($action === 'create') {
                $idCategorie = filter_input(INPUT_POST, 'id_categorie', FILTER_VALIDATE_INT);
                $nomAffiche = trim((string) ($_POST['nom_affiche'] ?? ''));
                $infoComp = trim((string) ($_POST['info_complementaire'] ?? ''));

                if (!$idCategorie || !isset($categoriesMap[$idCategorie])) {
                    throw new RuntimeException('Veuillez choisir une catégorie valide (RG-03).');
                }
                if ($nomAffiche === '' || mb_strlen($nomAffiche) > 120) {
                    throw new RuntimeException('Le nom du candidat est obligatoire (120 caractères maximum).');
                }
                if (mb_strlen($infoComp) > 150) {
                    throw new RuntimeException('L’information complémentaire ne doit pas dépasser 150 caractères.');
                }

                $photoPath = handleSecurePhotoUpload($_FILES['photo'] ?? []);

                $stmt = $pdo->prepare("
                    INSERT INTO candidats (id_categorie, nom_affiche, info_complementaire, photo_url, est_actif)
                    VALUES (:id_categorie, :nom_affiche, :info_complementaire, :photo_url, 1)
                ");
                $stmt->execute([
                    'id_categorie'        => $idCategorie,
                    'nom_affiche'         => $nomAffiche,
                    'info_complementaire' => $infoComp !== '' ? $infoComp : null,
                    'photo_url'           => $photoPath,
                ]);

                $flashSuccess = 'Candidat ajouté avec succès.';
            } elseif ($action === 'update') {
                $idCandidat = filter_input(INPUT_POST, 'id_candidat', FILTER_VALIDATE_INT);
                $idCategorie = filter_input(INPUT_POST, 'id_categorie', FILTER_VALIDATE_INT);
                $nomAffiche = trim((string) ($_POST['nom_affiche'] ?? ''));
                $infoComp = trim((string) ($_POST['info_complementaire'] ?? ''));

                if (!$idCandidat) {
                    throw new RuntimeException('Candidat introuvable.');
                }
                if (!$idCategorie || !isset($categoriesMap[$idCategorie])) {
                    throw new RuntimeException('Veuillez choisir une catégorie valide (RG-03).');
                }
                if ($nomAffiche === '' || mb_strlen($nomAffiche) > 120) {
                    throw new RuntimeException('Le nom du candidat est obligatoire (120 caractères maximum).');
                }
                if (mb_strlen($infoComp) > 150) {
                    throw new RuntimeException('L’information complémentaire ne doit pas dépasser 150 caractères.');
                }

                $stmtExisting = $pdo->prepare("SELECT photo_url FROM candidats WHERE id_candidat = :id LIMIT 1");
                $stmtExisting->execute(['id' => $idCandidat]);
                $existing = $stmtExisting->fetch();
                if (!$existing) {
                    throw new RuntimeException('Candidat introuvable.');
                }

                $newPhotoPath = $existing['photo_url'];
                $hasNewUpload = isset($_FILES['photo']) && ($_FILES['photo']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
                if ($hasNewUpload) {
                    $newPhotoPath = handleSecurePhotoUpload($_FILES['photo']);
                }

                $stmt = $pdo->prepare("
                    UPDATE candidats
                    SET id_categorie = :id_categorie,
                        nom_affiche = :nom_affiche,
                        info_complementaire = :info_complementaire,
                        photo_url = :photo_url
                    WHERE id_candidat = :id_candidat
                ");
                $stmt->execute([
                    'id_categorie'        => $idCategorie,
                    'nom_affiche'         => $nomAffiche,
                    'info_complementaire' => $infoComp !== '' ? $infoComp : null,
                    'photo_url'           => $newPhotoPath,
                    'id_candidat'         => $idCandidat,
                ]);

                if ($hasNewUpload && $newPhotoPath !== $existing['photo_url']) {
                    deleteLocalPhotoIfOwned((string) $existing['photo_url']);
                }

                $flashSuccess = 'Informations du candidat mises à jour.';
            } elseif ($action === 'toggle') {
                $idCandidat = filter_input(INPUT_POST, 'id_candidat', FILTER_VALIDATE_INT);
                if (!$idCandidat) {
                    throw new RuntimeException('Candidat introuvable.');
                }

                $stmt = $pdo->prepare("
                    UPDATE candidats
                    SET est_actif = CASE WHEN est_actif = 1 THEN 0 ELSE 1 END
                    WHERE id_candidat = :id_candidat
                ");
                $stmt->execute(['id_candidat' => $idCandidat]);

                if ($stmt->rowCount() === 0) {
                    throw new RuntimeException('Candidat introuvable.');
                }

                $flashSuccess = 'Statut du candidat mis à jour (RG-10).';
            } else {
                $flashError = 'Action non reconnue.';
            }
        } catch (Throwable $e) {
            $flashError = $e->getMessage();
        }
    }
}

$filterCategorie = filter_input(INPUT_GET, 'categorie', FILTER_VALIDATE_INT) ?: 0;
$editId = filter_input(INPUT_GET, 'edit', FILTER_VALIDATE_INT) ?: 0;
$editCandidat = null;

if ($editId > 0) {
    $stmtEdit = $pdo->prepare("SELECT * FROM candidats WHERE id_candidat = :id LIMIT 1");
    $stmtEdit->execute(['id' => $editId]);
    $editCandidat = $stmtEdit->fetch() ?: null;
}

$sqlList = "
    SELECT c.id_candidat, c.id_categorie, c.nom_affiche, c.info_complementaire, c.photo_url, c.est_actif,
           cat.nom_categorie,
           (SELECT COUNT(*) FROM votes v WHERE v.id_candidat = c.id_candidat) AS total_votes
    FROM candidats c
    INNER JOIN categories cat ON cat.id_categorie = c.id_categorie
";
$params = [];
if ($filterCategorie > 0 && isset($categoriesMap[$filterCategorie])) {
    $sqlList .= " WHERE c.id_categorie = :id_categorie";
    $params['id_categorie'] = $filterCategorie;
}
$sqlList .= " ORDER BY c.id_categorie ASC, c.est_actif DESC, c.id_candidat ASC";

$stmtList = $pdo->prepare($sqlList);
$stmtList->execute($params);
$candidats = $stmtList->fetchAll();
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/png" href="../public/assets/aistudio/Gemini_Generated_Image_khc73akhc73akhc7_576df0ee.png" />
    <title>Gestion des candidats — Administration IGL</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Alata&family=Instrument+Sans:wght@400;500;600;700&family=Red+Hat+Mono:wght@500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="../public/assets/css/style.css" />
    <style>
        .admin-nav-links { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
        .alert-box { padding: 14px 18px; border-radius: 16px; margin-bottom: 20px; font-size: 14px; font-weight: 500; }
        .alert-success { background: #e8f5e9; color: #1b5e20; border: 1px solid #a5d6a7; }
        .alert-error { background: #fdecea; color: #8c1d18; border: 1px solid #f5c2c0; }
        .candidat-thumb { width: 52px; height: 52px; border-radius: 12px; object-fit: cover; border: 1px solid var(--border-subtle); }
        .status-badge { display: inline-flex; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
        .status-active { background: #e8f5e9; color: #1b5e20; }
        .status-inactive { background: #f3ece7; color: #7b6f69; }
        .row-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .filter-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
        .filter-pill { padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border-subtle); text-decoration: none; color: inherit; font-size: 13px; }
        .filter-pill.is-active { background: var(--accent-primary, #6e1020); color: #fff; border-color: transparent; }
    </style>
</head>
<body>
<div class="app-shell admin-shell">
    <?php renderAdminHeader('candidats', 'Candidats'); ?>

    <section class="section-header-block">
        <div class="hero-title-row">
            <h1 class="display-title">Gestion des<br />candidats</h1>
            <p class="hero-subtitle">Ajoutez les candidats par concours, téléversez leur photo en sécurité et gérez leur visibilité.</p>
        </div>
    </section>

    <?php if ($flashSuccess !== ''): ?>
        <div class="alert-box alert-success" role="status"><?= htmlspecialchars($flashSuccess, ENT_QUOTES, 'UTF-8') ?></div>
    <?php endif; ?>
    <?php if ($flashError !== ''): ?>
        <div class="alert-box alert-error" role="alert"><?= htmlspecialchars($flashError, ENT_QUOTES, 'UTF-8') ?></div>
    <?php endif; ?>

    <main class="admin-dashboard">
        <section class="surface-panel admin-manage-panel">
            <div class="panel-header">
                <div>
                    <h2 class="panel-title"><?= $editCandidat ? 'Modifier le candidat' : 'Ajouter un candidat' ?></h2>
                    <span class="panel-subtitle">Formats acceptés : JPG, PNG, WebP (2 Mo maximum)</span>
                </div>
                <?php if ($editCandidat): ?>
                    <a href="./candidats.php<?= $filterCategorie > 0 ? '?categorie=' . $filterCategorie : '' ?>" class="btn-outline-pill">Annuler la modification</a>
                <?php endif; ?>
            </div>

            <form method="POST" action="./candidats.php<?= $filterCategorie > 0 ? '?categorie=' . $filterCategorie : '' ?>" enctype="multipart/form-data" class="admin-candidate-form">
                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                <input type="hidden" name="action" value="<?= $editCandidat ? 'update' : 'create' ?>" />
                <?php if ($editCandidat): ?>
                    <input type="hidden" name="id_candidat" value="<?= (int) $editCandidat['id_candidat'] ?>" />
                <?php endif; ?>

                <label class="field-label">
                    <span class="field-caption">Concours (catégorie)</span>
                    <select name="id_categorie" class="select-input" required>
                        <?php foreach ($categories as $cat): ?>
                            <?php
                            $selectedCat = $editCandidat
                                ? ((int) $editCandidat['id_categorie'] === (int) $cat['id_categorie'])
                                : ($filterCategorie === (int) $cat['id_categorie']);
                            ?>
                            <option value="<?= (int) $cat['id_categorie'] ?>" <?= $selectedCat ? 'selected' : '' ?>>
                                <?= htmlspecialchars($cat['nom_categorie'], ENT_QUOTES, 'UTF-8') ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                </label>

                <label class="field-label">
                    <span class="field-caption">Nom affiché</span>
                    <input
                        type="text"
                        name="nom_affiche"
                        class="text-input"
                        maxlength="120"
                        required
                        value="<?= htmlspecialchars((string) ($editCandidat['nom_affiche'] ?? ''), ENT_QUOTES, 'UTF-8') ?>"
                        placeholder="Ex. Yao Kouassi"
                    />
                </label>

                <label class="field-label">
                    <span class="field-caption">Info complémentaire (filière / niveau)</span>
                    <input
                        type="text"
                        name="info_complementaire"
                        class="text-input"
                        maxlength="150"
                        value="<?= htmlspecialchars((string) ($editCandidat['info_complementaire'] ?? ''), ENT_QUOTES, 'UTF-8') ?>"
                        placeholder="Ex. Génie logiciel · L3"
                    />
                </label>

                <label class="field-label">
                    <span class="field-caption">
                        <?= $editCandidat ? 'Nouvelle photo (laisser vide pour conserver l’actuelle)' : 'Photo du candidat' ?>
                    </span>
                    <input
                        type="file"
                        name="photo"
                        class="text-input"
                        accept="image/jpeg,image/png,image/webp"
                        <?= $editCandidat ? '' : 'required' ?>
                    />
                </label>

                <button type="submit" class="btn-primary-pill">
                    <?= $editCandidat ? 'Enregistrer les modifications' : 'Ajouter le candidat' ?>
                </button>
            </form>
        </section>

        <section class="surface-panel admin-table-panel">
            <div class="panel-header admin-panel-header">
                <div>
                    <h2 class="panel-title">Liste des candidats (<?= count($candidats) ?>)</h2>
                    <span class="panel-subtitle">Désactivez un candidat plutôt que de le supprimer pour préserver l’historique des votes (RG-10)</span>
                </div>
            </div>

            <div class="filter-bar" aria-label="Filtrer par catégorie">
                <a href="./candidats.php" class="filter-pill <?= $filterCategorie === 0 ? 'is-active' : '' ?>">Toutes</a>
                <?php foreach ($categories as $cat): ?>
                    <a
                        href="./candidats.php?categorie=<?= (int) $cat['id_categorie'] ?>"
                        class="filter-pill <?= $filterCategorie === (int) $cat['id_categorie'] ? 'is-active' : '' ?>"
                    >
                        <?= htmlspecialchars($cat['nom_categorie'], ENT_QUOTES, 'UTF-8') ?>
                    </a>
                <?php endforeach; ?>
            </div>

            <?php if (empty($candidats)): ?>
                <p class="panel-subtitle">Aucun candidat enregistré dans cette sélection.</p>
            <?php else: ?>
                <div class="admin-table-scroll">
                    <table class="admin-vote-table">
                        <thead>
                        <tr>
                            <th>Photo</th>
                            <th>Candidat</th>
                            <th>Catégorie</th>
                            <th>Votes</th>
                            <th>Statut</th>
                            <th>Actions</th>
                        </tr>
                        </thead>
                        <tbody>
                        <?php foreach ($candidats as $cand): ?>
                            <?php $estActif = (int) $cand['est_actif'] === 1; ?>
                            <tr>
                                <td>
                                    <img
                                        src="<?= htmlspecialchars(adminPhotoSrc((string) $cand['photo_url']), ENT_QUOTES, 'UTF-8') ?>"
                                        alt="<?= htmlspecialchars($cand['nom_affiche'], ENT_QUOTES, 'UTF-8') ?>"
                                        class="candidat-thumb"
                                    />
                                </td>
                                <td>
                                    <strong><?= htmlspecialchars($cand['nom_affiche'], ENT_QUOTES, 'UTF-8') ?></strong>
                                    <?php if (!empty($cand['info_complementaire'])): ?>
                                        <small><?= htmlspecialchars((string) $cand['info_complementaire'], ENT_QUOTES, 'UTF-8') ?></small>
                                    <?php endif; ?>
                                </td>
                                <td><?= htmlspecialchars($cand['nom_categorie'], ENT_QUOTES, 'UTF-8') ?></td>
                                <td class="tabular-nums"><?= (int) $cand['total_votes'] ?></td>
                                <td>
                                    <span class="status-badge <?= $estActif ? 'status-active' : 'status-inactive' ?>">
                                        <?= $estActif ? 'Actif' : 'Désactivé' ?>
                                    </span>
                                </td>
                                <td>
                                    <div class="row-actions">
                                        <a
                                            href="./candidats.php?edit=<?= (int) $cand['id_candidat'] ?><?= $filterCategorie > 0 ? '&categorie=' . $filterCategorie : '' ?>"
                                            class="btn-outline-pill"
                                        >Modifier</a>

                                        <form method="POST" action="./candidats.php<?= $filterCategorie > 0 ? '?categorie=' . $filterCategorie : '' ?>" style="margin: 0;">
                                            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                                            <input type="hidden" name="action" value="toggle" />
                                            <input type="hidden" name="id_candidat" value="<?= (int) $cand['id_candidat'] ?>" />
                                            <button type="submit" class="btn-outline-pill <?= $estActif ? 'btn-danger-outline' : '' ?>">
                                                <?= $estActif ? 'Désactiver' : 'Activer' ?>
                                            </button>
                                        </form>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </section>
    </main>
</div>
</body>
</html>
