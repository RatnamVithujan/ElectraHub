<?php
require_once __DIR__ . '/helpers.php';
require_admin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Method not allowed.', 405);

$pdo    = db();
$action = $_POST['action'] ?? '';
$name   = trim((string)($_POST['name'] ?? ''));
$id     = (int)($_POST['category_id'] ?? 0);
$hasImg = isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE;

function name_taken(PDO $pdo, string $name, int $exceptId): bool {
    $st = $pdo->prepare('SELECT 1 FROM categories WHERE name = ? AND category_id <> ?');
    $st->execute([$name, $exceptId]);
    return (bool)$st->fetch();
}

if ($action === 'add') {
    if ($name === '' || mb_strlen($name) > 100) fail('Category name is required.');
    if (!$hasImg) fail('Please choose a category image.');
    if (name_taken($pdo, $name, 0)) fail('A category with that name already exists.', 409);

    $file = save_image($_FILES['image'], 'category', 'cat');
    $st = $pdo->prepare('INSERT INTO categories (name, image) VALUES (?, ?)');
    $st->execute([$name, $file]);
    json_out(['ok' => true, 'category_id' => (int)$pdo->lastInsertId()], 201);
}

if ($action === 'update') {
    $st = $pdo->prepare('SELECT image FROM categories WHERE category_id = ?');
    $st->execute([$id]);
    $old = $st->fetch();
    if (!$old) fail('Category not found.', 404);
    if ($name === '' || mb_strlen($name) > 100) fail('Category name is required.');
    if (name_taken($pdo, $name, $id)) fail('A category with that name already exists.', 409);

    $file = $old['image'];
    if ($hasImg) $file = save_image($_FILES['image'], 'category', 'cat');

    $st = $pdo->prepare('UPDATE categories SET name = ?, image = ? WHERE category_id = ?');
    $st->execute([$name, $file, $id]);
    if ($hasImg) delete_image('category', $old['image']);
    json_out(['ok' => true]);
}

if ($action === 'delete') {
    $st = $pdo->prepare('SELECT image FROM categories WHERE category_id = ?');
    $st->execute([$id]);
    $old = $st->fetch();
    if (!$old) fail('Category not found.', 404);

    $st = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
    $st->execute([$id]);
    if ((int)$st->fetchColumn() > 0) fail('This category still has products. Move or delete them first.', 409);

    $pdo->prepare('DELETE FROM categories WHERE category_id = ?')->execute([$id]);
    delete_image('category', $old['image']);
    json_out(['ok' => true]);
}

fail('Unknown action.', 404);
