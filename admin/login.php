<?php
declare(strict_types=1);

session_start();
require_once __DIR__ . '/../config/db.php';

if (!empty($_SESSION['admin_id'])) {
    header('Location: dashboard.php');
    exit;
}

$erreur = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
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
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Connexion Admin — Concours IGL</title>
</head>
<body>
    <h1>Connexion Administrateur</h1>

    <?php if ($erreur !== ''): ?>
        <p style="color: red;"><?= htmlspecialchars($erreur, ENT_QUOTES, 'UTF-8') ?></p>
    <?php endif; ?>

    <form method="POST" action="">
        <label for="identifiant">Identifiant</label><br>
        <input type="text" id="identifiant" name="identifiant" required><br><br>

        <label for="mot_de_passe">Mot de passe</label><br>
        <input type="password" id="mot_de_passe" name="mot_de_passe" required><br><br>

        <button type="submit">Se connecter</button>
    </form>
</body>
</html>