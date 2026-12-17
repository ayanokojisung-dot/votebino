<?php
declare(strict_types=1);

require_once __DIR__ . '/auth_check.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/includes/admin_common.php';

const MAX_ADMINS = 3;
const ALLOWED_ADMIN_ROLES = ['admin', 'superadmin'];

$csrfToken = adminCsrfToken();
$currentAdminId = (int) ($_SESSION['admin_id'] ?? 0);

$flashSuccess = '';
$flashError = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!adminVerifyCsrf($_POST['csrf_token'] ?? null)) {
        $flashError = 'Jeton de sécurité invalide. Veuillez recharger la page.';
    } else {
        $action = $_POST['action'] ?? '';

        try {
            if ($action === 'create') {
                $identifiant = trim((string) ($_POST['identifiant_connexion'] ?? ''));
                $motDePasse  = (string) ($_POST['mot_de_passe'] ?? '');
                $confirm     = (string) ($_POST['mot_de_passe_confirm'] ?? '');
                $role        = trim((string) ($_POST['role_admin'] ?? 'admin'));

                if (!in_array($role, ALLOWED_ADMIN_ROLES, true)) {
                    $role = 'admin';
                }

                if ($identifiant === '' || mb_strlen($identifiant) < 3 || mb_strlen($identifiant) > 60) {
                    throw new RuntimeException('L’identifiant doit contenir entre 3 et 60 caractères.');
                }
                if (!preg_match('/^[a-zA-Z0-9._-]+$/', $identifiant)) {
                    throw new RuntimeException('L’identifiant ne doit contenir que des lettres, chiffres, points, tirets ou underscores.');
                }
                if (mb_strlen($motDePasse) < 6) {
                    throw new RuntimeException('Le mot de passe doit contenir au moins 6 caractères.');
                }
                if ($motDePasse !== $confirm) {
                    throw new RuntimeException('Les deux mots de passe ne correspondent pas.');
                }

                $nbAdmins = (int) $pdo->query("SELECT COUNT(*) FROM administrateurs")->fetchColumn();
                if ($nbAdmins >= MAX_ADMINS) {
                    throw new RuntimeException('Limite atteinte (RG-13) : maximum 3 comptes administrateurs autorisés.');
                }

                $stmtExists = $pdo->prepare("SELECT id_admin FROM administrateurs WHERE identifiant_connexion = :login LIMIT 1");
                $stmtExists->execute(['login' => $identifiant]);
                if ($stmtExists->fetchColumn() !== false) {
                    throw new RuntimeException('Cet identifiant administrateur existe déjà.');
                }

                $hash = password_hash($motDePasse, PASSWORD_DEFAULT);
                $stmtInsert = $pdo->prepare("
                    INSERT INTO administrateurs (identifiant_connexion, mot_de_passe_hash, role_admin)
                    VALUES (:login, :hash, :role)
                ");
                $stmtInsert->execute([
                    'login' => $identifiant,
                    'hash'  => $hash,
                    'role'  => $role,
                ]);

                $flashSuccess = 'Compte administrateur créé avec succès.';
            } elseif ($action === 'delete') {
                $targetId = filter_input(INPUT_POST, 'id_admin', FILTER_VALIDATE_INT);
                if (!$targetId) {
                    throw new RuntimeException('Compte administrateur introuvable.');
                }
                if ($targetId === $currentAdminId) {
                    throw new RuntimeException('Vous ne pouvez pas supprimer votre propre compte connecté.');
                }

                $nbAdmins = (int) $pdo->query("SELECT COUNT(*) FROM administrateurs")->fetchColumn();
                if ($nbAdmins <= 1) {
                    throw new RuntimeException('Impossible de supprimer le dernier compte administrateur.');
                }

                $stmtDel = $pdo->prepare("DELETE FROM administrateurs WHERE id_admin = :id LIMIT 1");
                $stmtDel->execute(['id' => $targetId]);

                if ($stmtDel->rowCount() === 0) {
                    throw new RuntimeException('Compte administrateur introuvable.');
                }

                $flashSuccess = 'Compte administrateur supprimé.';
            } else {
                $flashError = 'Action non reconnue.';
            }
        } catch (PDOException $e) {
            if ($e->getCode() === '45000') {
                $flashError = 'Limite atteinte (RG-13) : 3 comptes administrateurs maximum.';
            } else {
                $flashError = 'Erreur base de données lors de l’opération.';
            }
        } catch (Throwable $e) {
            $flashError = $e->getMessage();
        }
    }
}

$admins = $pdo->query("
    SELECT id_admin, identifiant_connexion, role_admin
    FROM administrateurs
    ORDER BY id_admin ASC
")->fetchAll();
$nbAdmins = count($admins);
$limiteAtteinte = $nbAdmins >= MAX_ADMINS;
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/png" href="../public/assets/aistudio/Gemini_Generated_Image_khc73akhc73akhc7_576df0ee.png" />
    <title>Administrateurs — Administration IGL</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Alata&family=Instrument+Sans:wght@400;500;600;700&family=Red+Hat+Mono:wght@500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="../public/assets/css/style.css" />
    <style>
        .admin-nav-links { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
        .alert-box { padding: 14px 18px; border-radius: 16px; margin-bottom: 20px; font-size: 14px; font-weight: 500; }
        .alert-success { background: #e8f5e9; color: #1b5e20; border: 1px solid #a5d6a7; }
        .alert-error { background: #fdecea; color: #8c1d18; border: 1px solid #f5c2c0; }
        .alert-info { background: #fff8e1; color: #7a5200; border: 1px solid #ffe082; }
        .role-pill { display: inline-flex; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; background: #f3ece7; color: #4b0b17; }
    </style>
</head>
<body>
<div class="app-shell admin-shell">
    <?php renderAdminHeader('admins', 'Administrateurs'); ?>

    <section class="section-header-block">
        <div class="hero-title-row">
            <h1 class="display-title">Comptes<br />administrateurs</h1>
            <p class="hero-subtitle">Gérez l’accès au back-office (limite stricte de <?= MAX_ADMINS ?> comptes maximum — RG-13).</p>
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
                    <h2 class="panel-title">Créer un administrateur</h2>
                    <span class="panel-subtitle">Comptes utilisés : <strong class="tabular-nums"><?= $nbAdmins ?> / <?= MAX_ADMINS ?></strong></span>
                </div>
            </div>

            <?php if ($limiteAtteinte): ?>
                <div class="alert-box alert-info" role="note">
                    Le nombre maximum de <?= MAX_ADMINS ?> administrateurs est atteint (RG-13). Supprimez un compte existant avant d’en créer un nouveau.
                </div>
            <?php else: ?>
                <form method="POST" action="./admins.php" class="admin-candidate-form">
                    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                    <input type="hidden" name="action" value="create" />

                    <label class="field-label">
                        <span class="field-caption">Identifiant de connexion</span>
                        <input
                            type="text"
                            name="identifiant_connexion"
                            class="text-input"
                            minlength="3"
                            maxlength="60"
                            pattern="[A-Za-z0-9._-]+"
                            required
                            placeholder="Ex. ykaa_admin"
                        />
                    </label>

                    <label class="field-label">
                        <span class="field-caption">Rôle</span>
                        <select name="role_admin" class="select-input">
                            <option value="admin">Admin</option>
                            <option value="superadmin">Superadmin</option>
                        </select>
                    </label>

                    <label class="field-label">
                        <span class="field-caption">Mot de passe (6 caractères min.)</span>
                        <input
                            type="password"
                            name="mot_de_passe"
                            class="text-input"
                            minlength="6"
                            required
                            autocomplete="new-password"
                        />
                    </label>

                    <label class="field-label">
                        <span class="field-caption">Confirmer le mot de passe</span>
                        <input
                            type="password"
                            name="mot_de_passe_confirm"
                            class="text-input"
                            minlength="6"
                            required
                            autocomplete="new-password"
                        />
                    </label>

                    <button type="submit" class="btn-primary-pill">Créer le compte</button>
                </form>
            <?php endif; ?>
        </section>

        <section class="surface-panel admin-table-panel">
            <div class="panel-header admin-panel-header">
                <div>
                    <h2 class="panel-title">Administrateurs enregistrés (<?= $nbAdmins ?> / <?= MAX_ADMINS ?>)</h2>
                    <span class="panel-subtitle">Votre compte actuellement connecté ne peut pas être supprimé depuis cette session.</span>
                </div>
            </div>

            <div class="admin-table-scroll">
                <table class="admin-vote-table">
                    <thead>
                    <tr>
                        <th>ID</th>
                        <th>Identifiant</th>
                        <th>Rôle</th>
                        <th>Action</th>
                    </tr>
                    </thead>
                    <tbody>
                    <?php foreach ($admins as $adm): ?>
                        <?php $isSelf = (int) $adm['id_admin'] === $currentAdminId; ?>
                        <tr>
                            <td class="tabular-nums">#<?= (int) $adm['id_admin'] ?></td>
                            <td>
                                <strong><?= htmlspecialchars($adm['identifiant_connexion'], ENT_QUOTES, 'UTF-8') ?></strong>
                                <?php if ($isSelf): ?>
                                    <small>(Session actuelle)</small>
                                <?php endif; ?>
                            </td>
                            <td><span class="role-pill"><?= htmlspecialchars($adm['role_admin'], ENT_QUOTES, 'UTF-8') ?></span></td>
                            <td>
                                <?php if ($isSelf || $nbAdmins <= 1): ?>
                                    <span class="panel-subtitle">—</span>
                                <?php else: ?>
                                    <form method="POST" action="./admins.php" style="margin: 0;" onsubmit="return confirm('Supprimer ce compte administrateur ?');">
                                        <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                                        <input type="hidden" name="action" value="delete" />
                                        <input type="hidden" name="id_admin" value="<?= (int) $adm['id_admin'] ?>" />
                                        <button type="submit" class="btn-outline-pill btn-danger-outline">Supprimer</button>
                                    </form>
                                <?php endif; ?>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        </section>
    </main>
</div>
</body>
</html>
