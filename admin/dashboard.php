<?php
declare(strict_types=1);

require_once __DIR__ . '/auth_check.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/includes/admin_common.php';

$csrfToken = adminCsrfToken();

$flashSuccess = '';
$flashError = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!adminVerifyCsrf($_POST['csrf_token'] ?? null)) {
        $flashError = 'Jeton de sécurité invalide. Veuillez recharger la page.';
    } else {
        $action = $_POST['action'] ?? '';

        try {
            if ($action === 'toggle_category') {
                $idCategorie = filter_input(INPUT_POST, 'id_categorie', FILTER_VALIDATE_INT);
                if (!$idCategorie) {
                    throw new RuntimeException('Catégorie invalide.');
                }

                $stmt = $pdo->prepare("
                    UPDATE categories
                    SET votes_ouverts = CASE WHEN votes_ouverts = 1 THEN 0 ELSE 1 END
                    WHERE id_categorie = :id
                ");
                $stmt->execute(['id' => $idCategorie]);
                if ($stmt->rowCount() === 0) {
                    throw new RuntimeException('Catégorie introuvable.');
                }

                $flashSuccess = 'État des votes mis à jour pour cette catégorie.';
            } elseif ($action === 'open_all' || $action === 'close_all') {
                $etat = $action === 'open_all' ? 1 : 0;
                $stmt = $pdo->prepare("UPDATE categories SET votes_ouverts = :etat");
                $stmt->execute(['etat' => $etat]);
                $flashSuccess = $etat === 1
                    ? 'Tous les concours sont désormais ouverts aux votes.'
                    : 'Tous les concours sont désormais clôturés.';
            } else {
                $flashError = 'Action non reconnue.';
            }
        } catch (Throwable $e) {
            $flashError = $e->getMessage();
        }
    }
}

$categories = $pdo->query("
    SELECT id_categorie, nom_categorie, votes_ouverts
    FROM categories
    ORDER BY id_categorie ASC
")->fetchAll();

$sqlClassement = "
    SELECT c.id_candidat, c.id_categorie, c.nom_affiche, c.info_complementaire, c.photo_url, c.est_actif,
           COUNT(v.id_vote) AS nb_votes
    FROM candidats c
    LEFT JOIN votes v ON v.id_candidat = c.id_candidat AND v.id_categorie = c.id_categorie
    GROUP BY c.id_candidat, c.id_categorie, c.nom_affiche, c.info_complementaire, c.photo_url, c.est_actif
    ORDER BY c.id_categorie ASC, nb_votes DESC, c.id_candidat ASC
";
$rowsClassement = $pdo->query($sqlClassement)->fetchAll();

$candidatsParCategorie = [];
$votesParCategorie = [];
$totalVotes = 0;
$totalCandidatsActifs = 0;

foreach ($rowsClassement as $row) {
    $catId = (int) $row['id_categorie'];
    $nbVotes = (int) $row['nb_votes'];
    $candidatsParCategorie[$catId][] = $row;
    $votesParCategorie[$catId] = ($votesParCategorie[$catId] ?? 0) + $nbVotes;
    $totalVotes += $nbVotes;
    if ((int) $row['est_actif'] === 1) {
        $totalCandidatsActifs += 1;
    }
}

$nbCategoriesOuvertes = 0;
foreach ($categories as $cat) {
    if ((int) $cat['votes_ouverts'] === 1) {
        $nbCategoriesOuvertes += 1;
    }
}
$nbAdmins = (int) $pdo->query("SELECT COUNT(*) FROM administrateurs")->fetchColumn();
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/png" href="../public/assets/aistudio/Gemini_Generated_Image_khc73akhc73akhc7_576df0ee.png" />
    <title>Tableau de bord — Administration IGL</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Alata&family=Instrument+Sans:wght@400;500;600;700&family=Red+Hat+Mono:wght@500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="../public/assets/css/style.css" />
    <style>
        .admin-nav-links { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
        .alert-box { padding: 14px 18px; border-radius: 16px; margin-bottom: 20px; font-size: 14px; font-weight: 500; }
        .alert-success { background: #e8f5e9; color: #1b5e20; border: 1px solid #a5d6a7; }
        .alert-error { background: #fdecea; color: #8c1d18; border: 1px solid #f5c2c0; }
        .category-controls-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin-top: 18px; }
        .category-control-card { border: 1px solid var(--border-subtle); border-radius: 16px; padding: 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; background: var(--bg-container); color: var(--text-main); }
        .category-control-card small { color: var(--text-muted); }
        .status-badge { display: inline-flex; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
        .status-open { background: #e8f5e9; color: #1b5e20; }
        .status-closed { background: #fdecea; color: #8c1d18; }
        .candidat-mini-cell { display: flex; align-items: center; gap: 10px; }
        .candidat-mini-img { width: 38px; height: 38px; border-radius: 10px; object-fit: cover; border: 1px solid var(--border-subtle); flex-shrink: 0; }
    </style>
</head>
<body>
<div class="app-shell admin-shell">
    <?php renderAdminHeader('dashboard', 'Tableau de bord'); ?>

    <section class="section-header-block">
        <div class="hero-title-row">
            <h1 class="display-title">Tableau de<br />bord</h1>
            <p class="hero-subtitle">Pilotez l’ouverture des 5 concours et suivez le classement en direct depuis la base de données.</p>
        </div>
    </section>

    <?php if ($flashSuccess !== ''): ?>
        <div class="alert-box alert-success" role="status"><?= htmlspecialchars($flashSuccess, ENT_QUOTES, 'UTF-8') ?></div>
    <?php endif; ?>
    <?php if ($flashError !== ''): ?>
        <div class="alert-box alert-error" role="alert"><?= htmlspecialchars($flashError, ENT_QUOTES, 'UTF-8') ?></div>
    <?php endif; ?>

    <section class="kpi-grid" aria-label="Indicateurs clés">
        <div class="kpi-card">
            <span class="field-caption">Votes enregistrés</span>
            <strong class="kpi-value tabular-nums"><?= number_format($totalVotes, 0, ',', ' ') ?></strong>
        </div>
        <div class="kpi-card">
            <span class="field-caption">Concours ouverts</span>
            <strong class="kpi-value tabular-nums"><?= $nbCategoriesOuvertes ?> / <?= count($categories) ?></strong>
        </div>
        <div class="kpi-card">
            <span class="field-caption">Candidats actifs</span>
            <strong class="kpi-value tabular-nums"><?= $totalCandidatsActifs ?></strong>
        </div>
        <div class="kpi-card">
            <span class="field-caption">Administrateurs</span>
            <strong class="kpi-value tabular-nums"><?= $nbAdmins ?> / 3</strong>
        </div>
    </section>

    <main class="admin-dashboard">
        <section class="surface-panel admin-manage-panel">
            <div class="panel-header admin-panel-header">
                <div>
                    <h2 class="panel-title">Ouverture / Fermeture des votes</h2>
                    <span class="panel-subtitle">Contrôlez en direct quels concours acceptent de nouveaux suffrages</span>
                </div>
                <div class="admin-nav-links">
                    <form method="POST" action="./dashboard.php" style="margin: 0;">
                        <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                        <input type="hidden" name="action" value="open_all" />
                        <button type="submit" class="btn-outline-pill">Tout ouvrir</button>
                    </form>
                    <form method="POST" action="./dashboard.php" style="margin: 0;">
                        <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                        <input type="hidden" name="action" value="close_all" />
                        <button type="submit" class="btn-outline-pill btn-danger-outline">Tout fermer</button>
                    </form>
                </div>
            </div>

            <div class="category-controls-grid">
                <?php foreach ($categories as $cat): ?>
                    <?php
                    $catId = (int) $cat['id_categorie'];
                    $ouvert = (int) $cat['votes_ouverts'] === 1;
                    $catVotes = $votesParCategorie[$catId] ?? 0;
                    ?>
                    <div class="category-control-card">
                        <div>
                            <strong><?= htmlspecialchars($cat['nom_categorie'], ENT_QUOTES, 'UTF-8') ?></strong>
                            <div style="margin-top: 6px; display: flex; gap: 8px; align-items: center;">
                                <span class="status-badge <?= $ouvert ? 'status-open' : 'status-closed' ?>">
                                    <?= $ouvert ? 'Ouvert' : 'Fermé' ?>
                                </span>
                                <small class="tabular-nums"><?= $catVotes ?> vote<?= $catVotes > 1 ? 's' : '' ?></small>
                            </div>
                        </div>
                        <form method="POST" action="./dashboard.php" style="margin: 0;">
                            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                            <input type="hidden" name="action" value="toggle_category" />
                            <input type="hidden" name="id_categorie" value="<?= $catId ?>" />
                            <button type="submit" class="<?= $ouvert ? 'btn-outline-pill btn-danger-outline' : 'btn-primary-pill' ?>">
                                <?= $ouvert ? 'Fermer' : 'Ouvrir' ?>
                            </button>
                        </form>
                    </div>
                <?php endforeach; ?>
            </div>
        </section>

        <section class="surface-panel admin-table-panel">
            <div class="panel-header admin-panel-header">
                <div>
                    <h2 class="panel-title">Classement en direct (BDD)</h2>
                    <span class="panel-subtitle">Résultats calculés à partir de la table votes</span>
                </div>
                <a href="./dashboard.php" class="btn-outline-pill">Actualiser</a>
            </div>

            <div class="admin-results-tables">
                <?php foreach ($categories as $cat): ?>
                    <?php
                    $catId = (int) $cat['id_categorie'];
                    $liste = $candidatsParCategorie[$catId] ?? [];
                    $catTotal = $votesParCategorie[$catId] ?? 0;
                    ?>
                    <section class="admin-vote-category">
                        <h3><?= htmlspecialchars($cat['nom_categorie'], ENT_QUOTES, 'UTF-8') ?> (<?= $catTotal ?> votes)</h3>
                        <?php if (empty($liste)): ?>
                            <p class="panel-subtitle">Aucun candidat dans cette catégorie. <a href="./candidats.php?categorie=<?= $catId ?>">Ajouter un candidat</a></p>
                        <?php else: ?>
                            <div class="admin-table-scroll">
                                <table class="admin-vote-table">
                                    <thead>
                                    <tr>
                                        <th>Rang</th>
                                        <th>Candidat</th>
                                        <th>Votes</th>
                                        <th>Part</th>
                                        <th></th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    <?php foreach ($liste as $idx => $cand): ?>
                                        <?php
                                        $votes = (int) $cand['nb_votes'];
                                        $part = $catTotal > 0 ? round(($votes / $catTotal) * 100, 1) : 0.0;
                                        $inactif = (int) $cand['est_actif'] === 0;
                                        ?>
                                        <tr>
                                            <td class="tabular-nums">#<?= $idx + 1 ?></td>
                                            <td>
                                                <div class="candidat-mini-cell">
                                                    <img
                                                        src="<?= htmlspecialchars(adminPhotoSrc((string) $cand['photo_url']), ENT_QUOTES, 'UTF-8') ?>"
                                                        alt="<?= htmlspecialchars($cand['nom_affiche'], ENT_QUOTES, 'UTF-8') ?>"
                                                        class="candidat-mini-img"
                                                    />
                                                    <div>
                                                        <strong><?= htmlspecialchars($cand['nom_affiche'], ENT_QUOTES, 'UTF-8') ?></strong>
                                                        <?php if ($inactif): ?>
                                                            <small>(Désactivé)</small>
                                                        <?php elseif (!empty($cand['info_complementaire'])): ?>
                                                            <small><?= htmlspecialchars((string) $cand['info_complementaire'], ENT_QUOTES, 'UTF-8') ?></small>
                                                        <?php endif; ?>
                                                    </div>
                                                </div>
                                            </td>
                                            <td class="tabular-nums"><?= number_format($votes, 0, ',', ' ') ?></td>
                                            <td class="tabular-nums"><?= $part ?>%</td>
                                            <td>
                                                <div class="admin-vote-bar"><i style="width: <?= $part ?>%"></i></div>
                                            </td>
                                        </tr>
                                    <?php endforeach; ?>
                                    </tbody>
                                </table>
                            </div>
                        <?php endif; ?>
                    </section>
                <?php endforeach; ?>
            </div>
        </section>
    </main>
</div>
</body>
</html>
