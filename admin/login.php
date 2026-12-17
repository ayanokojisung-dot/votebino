<?php
declare(strict_types=1);

session_start();
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/includes/admin_common.php';

if (!empty($_SESSION['admin_id'])) {
    header('Location: dashboard.php');
    exit;
}

$csrfToken = adminCsrfToken();
$erreur = '';

$nbAdmins = (int) $pdo->query("SELECT COUNT(*) FROM administrateurs")->fetchColumn();
$isFirstSetup = $nbAdmins === 0;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!adminVerifyCsrf($_POST['csrf_token'] ?? null)) {
        $erreur = 'Jeton de sécurité invalide. Veuillez recharger la page.';
    } elseif ($isFirstSetup && ($_POST['action'] ?? '') === 'setup_first_admin') {
        $identifiant = trim((string) ($_POST['identifiant'] ?? ''));
        $motDePasse  = (string) ($_POST['mot_de_passe'] ?? '');
        $confirm     = (string) ($_POST['mot_de_passe_confirm'] ?? '');

        if ($identifiant === '' || mb_strlen($identifiant) < 3 || mb_strlen($identifiant) > 60) {
            $erreur = 'L’identifiant doit contenir entre 3 et 60 caractères.';
        } elseif (!preg_match('/^[a-zA-Z0-9._-]+$/', $identifiant)) {
            $erreur = 'L’identifiant ne doit contenir que des lettres, chiffres, points, tirets ou underscores.';
        } elseif (mb_strlen($motDePasse) < 6) {
            $erreur = 'Le mot de passe doit contenir au moins 6 caractères.';
        } elseif ($motDePasse !== $confirm) {
            $erreur = 'Les deux mots de passe ne correspondent pas.';
        } else {
            $stmtInsert = $pdo->prepare("
                INSERT INTO administrateurs (identifiant_connexion, mot_de_passe_hash, role_admin)
                VALUES (:identifiant, :hash, 'superadmin')
            ");
            $stmtInsert->execute([
                'identifiant' => $identifiant,
                'hash'        => password_hash($motDePasse, PASSWORD_DEFAULT),
            ]);

            session_regenerate_id(true);
            $_SESSION['admin_id']    = (int) $pdo->lastInsertId();
            $_SESSION['admin_login'] = $identifiant;
            $_SESSION['admin_role']  = 'superadmin';

            header('Location: dashboard.php');
            exit;
        }
    } else {
        $identifiant = trim($_POST['identifiant'] ?? '');
        $motDePasse  = $_POST['mot_de_passe'] ?? '';

        if ($identifiant === '' || $motDePasse === '') {
            $erreur = 'Veuillez renseigner votre identifiant et votre mot de passe.';
        } else {
            $stmt = $pdo->prepare("
                SELECT id_admin, identifiant_connexion, mot_de_passe_hash, role_admin
                FROM administrateurs
                WHERE identifiant_connexion = :identifiant
                LIMIT 1
            ");
            $stmt->execute(['identifiant' => $identifiant]);
            $admin = $stmt->fetch();

            if ($admin && password_verify($motDePasse, $admin['mot_de_passe_hash'])) {
                session_regenerate_id(true);
                $_SESSION['admin_id']    = (int) $admin['id_admin'];
                $_SESSION['admin_login'] = $admin['identifiant_connexion'];
                $_SESSION['admin_role']  = $admin['role_admin'];

                header('Location: dashboard.php');
                exit;
            }

            $erreur = 'Identifiant ou mot de passe incorrect.';
        }
    }
}
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/png" href="../public/assets/aistudio/Gemini_Generated_Image_khc73akhc73akhc7_576df0ee.png" />
    <title><?= $isFirstSetup ? 'Configuration initiale' : 'Connexion Admin' ?> — Concours IGL</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Alata&family=Instrument+Sans:wght@400;500;600;700&family=Red+Hat+Mono:wght@500;600&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="../public/assets/css/style.css" />
    <style>
        .login-wrap { max-width: 460px; margin: 48px auto; padding: 0 16px; }
        .login-card { padding: 28px; }
        .login-form { display: flex; flex-direction: column; gap: 16px; margin-top: 20px; }
        .alert-error { padding: 12px 16px; border-radius: 14px; background: #fdecea; color: #8c1d18; border: 1px solid #f5c2c0; font-size: 14px; margin-top: 16px; }
        .alert-info { padding: 12px 16px; border-radius: 14px; background: #fff8e1; color: #7a5200; border: 1px solid #ffe082; font-size: 14px; margin-top: 16px; }
    </style>
</head>
<body>
<div class="app-shell">
    <header class="header-desktop admin-header">
        <a href="../public/index.html" class="brand-btn">
            <img src="../public/assets/aistudio/Gemini_Generated_Image_khc73akhc73akhc7_576df0ee.png" alt="Logo Binomage" class="brand-logo" />
            <span class="brand-title">Parrainage 2026 · Organisation</span>
        </a>
        <div class="header-actions">
            <a href="../public/index.html" class="btn-outline-pill">Retour au vote</a>
        </div>
    </header>

    <main class="login-wrap">
        <section class="surface-panel login-card">
            <h1 class="panel-title" style="font-size: 26px;">
                <?= $isFirstSetup ? 'Créer le premier administrateur' : 'Connexion Administrateur' ?>
            </h1>
            <p class="panel-subtitle">
                <?= $isFirstSetup
                    ? 'Aucun administrateur n’est encore enregistré. Créez le premier compte pour accéder au back-office.'
                    : 'Accédez à la gestion des concours, candidats et résultats.' ?>
            </p>

            <?php if ($isFirstSetup): ?>
                <div class="alert-info">Configuration initiale unique (limite maximale de 3 administrateurs ensuite).</div>
            <?php endif; ?>

            <?php if ($erreur !== ''): ?>
                <div class="alert-error" role="alert"><?= htmlspecialchars($erreur, ENT_QUOTES, 'UTF-8') ?></div>
            <?php endif; ?>

            <form method="POST" action="./login.php" class="login-form">
                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8') ?>" />
                <?php if ($isFirstSetup): ?>
                    <input type="hidden" name="action" value="setup_first_admin" />
                <?php endif; ?>

                <label class="field-label">
                    <span class="field-caption">Identifiant de connexion</span>
                    <input type="text" id="identifiant" name="identifiant" class="text-input" required autocomplete="username" />
                </label>

                <label class="field-label">
                    <span class="field-caption">Mot de passe</span>
                    <input type="password" id="mot_de_passe" name="mot_de_passe" class="text-input" required autocomplete="<?= $isFirstSetup ? 'new-password' : 'current-password' ?>" />
                </label>

                <?php if ($isFirstSetup): ?>
                    <label class="field-label">
                        <span class="field-caption">Confirmer le mot de passe</span>
                        <input type="password" id="mot_de_passe_confirm" name="mot_de_passe_confirm" class="text-input" required autocomplete="new-password" />
                    </label>
                <?php endif; ?>

                <button type="submit" class="btn-primary-pill" style="justify-content: center; margin-top: 4px;">
                    <?= $isFirstSetup ? 'Créer le compte et entrer' : 'Se connecter' ?>
                </button>
            </form>
        </section>
    </main>
</div>
</body>
</html>
