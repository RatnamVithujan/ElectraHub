<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');

// Fallbacks in case the mbstring extension is switched off (it is on by default in XAMPP).
if (!function_exists('mb_strlen')) {
    function mb_strlen(string $s): int { return strlen($s); }
}
if (!function_exists('mb_substr')) {
    function mb_substr(string $s, int $start, ?int $length = null): string { return substr($s, $start, $length); }
}

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

function json_out(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $status = 400): void {
    json_out(['error' => $message], $status);
}

set_exception_handler(function (Throwable $e) {
    error_log($e->getMessage());
    fail('Server error. Please try again.', 500);
});

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $pdo = new PDO(
                'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
                DB_USER, DB_PASS,
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
        } catch (PDOException $e) {
            fail('Cannot connect to the database. Start MySQL in XAMPP and import database/electrahub.sql.', 500);
        }
    }
    return $pdo;
}

function body_json(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);
    return is_array($data) ? $data : [];
}

/* ---------- auth ---------- */
function current_user(): ?array {
    if (empty($_SESSION['user_id'])) return null;
    $st = db()->prepare('SELECT user_id, full_name, email, phone, role FROM users WHERE user_id = ?');
    $st->execute([$_SESSION['user_id']]);
    return $st->fetch() ?: null;
}

function require_login(): array {
    $u = current_user();
    if (!$u) fail('Please sign in first.', 401);
    return $u;
}

function require_admin(): array {
    $u = require_login();
    if ($u['role'] !== 'admin') fail('Admin access only.', 403);
    return $u;
}

/* ---------- images ---------- */
function img_dir(string $folder): string {
    return dirname(__DIR__) . '/images/data/' . $folder . '/';
}

function img_url(string $folder, ?string $file): ?string {
    return $file ? '../images/data/' . $folder . '/' . rawurlencode($file) : null;
}

/** Validates and stores an uploaded image. Returns the saved file name. */
function save_image(array $file, string $folder, string $prefix): string {
    if ($file['error'] !== UPLOAD_ERR_OK) fail('Image upload failed. Please try again.');
    if ($file['size'] > MAX_UPLOAD_BYTES) fail('Image is too large (max 2 MB).');

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($allowed[$mime])) fail('Only JPG, PNG or WEBP images are allowed.');

    $dir = img_dir($folder);
    if (!is_dir($dir)) mkdir($dir, 0775, true);

    $name = $prefix . '_' . bin2hex(random_bytes(6)) . '.' . $allowed[$mime];
    if (!move_uploaded_file($file['tmp_name'], $dir . $name)) fail('Could not save the image on the server.', 500);
    return $name;
}

function delete_image(string $folder, ?string $file): void {
    if (!$file) return;
    $path = img_dir($folder) . basename($file);
    if (is_file($path)) @unlink($path);
}

/* ---------- products ---------- */
const PRODUCT_SELECT = "SELECT p.*, c.name AS category_name, c.image AS category_image,
    (p.stock - COALESCE((SELECT SUM(ri.quantity) FROM reservation_items ri
                         JOIN reservations r ON r.reservation_id = ri.reservation_id
                         WHERE ri.product_id = p.product_id AND r.expires_at > NOW()), 0)) AS available
  FROM products p JOIN categories c ON c.category_id = p.category_id";

function format_product(array $r): array {
    return [
        'product_id'         => (int)$r['product_id'],
        'category_id'        => (int)$r['category_id'],
        'category_name'      => $r['category_name'],
        'name'               => $r['name'],
        'brand'              => $r['brand'],
        'description'        => $r['description'],
        'price'              => (float)$r['price'],
        'old_price'          => $r['old_price'] !== null ? (float)$r['old_price'] : null,
        'stock'              => (int)$r['stock'],
        'available'          => max(0, (int)$r['available']),
        'is_featured'        => (int)$r['is_featured'],
        'image'              => $r['image'],
        'image_url'          => img_url('product', $r['image']),
        'category_image_url' => img_url('category', $r['category_image']),
    ];
}
