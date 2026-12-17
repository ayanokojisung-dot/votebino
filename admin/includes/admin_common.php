<?php
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'admin_common.php') {
    http_response_code(403);
    exit;
}

/**
 * Retourne (et initialise si besoin) le jeton CSRF de la session admin.
 */
function adminCsrfToken(): string
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

/**
 * Vérifie le jeton CSRF soumis en POST.
 */
function adminVerifyCsrf(?string $token): bool
{
    return is_string($token) && hash_equals(adminCsrfToken(), $token);
}

/**
 * Formate l'URL d'une photo stockée en BDD pour un affichage depuis /admin/.
 */
function adminPhotoSrc(string $photoUrl): string
{
    $trimmed = trim($photoUrl);
    if ($trimmed === '') {
        return '../public/assets/images/duo_orange_fallback_1797385810862.jpg';
    }
    if (preg_match('#^(https?://|data:|/)#i', $trimmed) === 1) {
        return $trimmed;
    }
    if (stripos($trimmed, 'public/') === 0) {
        return '../' . $trimmed;
    }
    return '../public/' . ltrim($trimmed, './');
}

/**
 * Affiche l'en-tête commun du back-office.
 */
function renderAdminHeader(string $activePage, string $sectionLabel): void
{
    $navItems = [
        'dashboard' => ['href' => './dashboard.php', 'label' => 'Tableau de bord'],
        'candidats' => ['href' => './candidats.php', 'label' => 'Candidats'],
        'admins'    => ['href' => './admins.php', 'label' => 'Administrateurs'],
    ];
    $loginName = htmlspecialchars((string) ($_SESSION['admin_login'] ?? 'Admin'), ENT_QUOTES, 'UTF-8');
    ?>
    <header class="header-desktop admin-header">
        <a href="./dashboard.php" class="brand-btn">
            <img src="../public/assets/aistudio/Gemini_Generated_Image_khc73akhc73akhc7_576df0ee.png" alt="Logo Binomage" class="brand-logo" />
            <span class="brand-title">Administration · <?= htmlspecialchars($sectionLabel, ENT_QUOTES, 'UTF-8') ?></span>
        </a>
        <nav class="admin-nav-links" aria-label="Navigation administration">
            <?php foreach ($navItems as $key => $item): ?>
                <a
                    href="<?= $item['href'] ?>"
                    class="<?= $activePage === $key ? 'btn-primary-pill' : 'btn-outline-pill' ?>"
                ><?= htmlspecialchars($item['label'], ENT_QUOTES, 'UTF-8') ?></a>
            <?php endforeach; ?>
            <a href="../public/index.html" class="btn-outline-pill">Voir le vote</a>
            <a href="./logout.php" class="btn-outline-pill btn-danger-outline" title="Connecté en tant que <?= $loginName ?>">Déconnexion</a>
        </nav>
    </header>
    <?php
}
