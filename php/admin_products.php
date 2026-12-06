<?php
require_once __DIR__ . '/helpers.php';
require_admin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Method not allowed.', 405);

$pdo    = db();
$action = $_POST['action'] ?? '';
$id     = (int)($_POST['product_id'] ?? 0);
$hasImg = isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE;

/** Reads + validates the shared product form fields. */
function read_fields(PDO $pdo): array {
    $name  = trim((string)($_POST['name'] ?? ''));
    $brand = trim((string)($_POST['brand'] ?? ''));
    $desc  = trim((string)($_POST['description'] ?? ''));
    $cat   = (int)($_POST['category_id'] ?? 0);
    $price = $_POST['price'] ?? '';
    $oldP  = trim((string)($_POST['old_price'] ?? ''));
    $stock = $_POST['stock'] ?? '';
    $feat  = !empty($_POST['is_featured']) ? 1 : 0;

    if ($name === '' || mb_strlen($name) > 150)         fail('Product name is required.');
    if (mb_strlen($brand) > 80)                         fail('Brand is too long.');
    if (!is_numeric($price) || (float)$price <= 0)      fail('Enter a valid price.');
    if ($oldP !== '' && (!is_numeric($oldP) || (float)$oldP <= (float)$price)) fail('Old price must be higher than the price (or leave it empty).');
    if (!ctype_digit((string)$stock))                   fail('Stock must be a whole number (0 or more).');

    $st = $pdo->prepare('SELECT 1 FROM categories WHERE category_id = ?');
    $st->execute([$cat]);
    if (!$st->fetch()) fail('Please choose a category.');

    return [$cat, $name, $brand !== '' ? $brand : null, $desc !== '' ? $desc : null,
            (float)$price, $oldP !== '' ? (float)$oldP : null, (int)$stock, $feat];
}

if ($action === 'add') {
    if (!$hasImg) fail('Please choose a product image.');
    $f    = read_fields($pdo);
    $file = save_image($_FILES['image'], 'product', 'prod');
    $st = $pdo->prepare('INSERT INTO products (category_id, name, brand, description, price, old_price, stock, is_featured, image)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $st->execute([...$f, $file]);
    json_out(['ok' => true, 'product_id' => (int)$pdo->lastInsertId()], 201);
}

if ($action === 'update') {
    $st = $pdo->prepare('SELECT image FROM products WHERE product_id = ?');
    $st->execute([$id]);
    $old = $st->fetch();
    if (!$old) fail('Product not found.', 404);

    $f    = read_fields($pdo);
    $file = $old['image'];
    if ($hasImg) $file = save_image($_FILES['image'], 'product', 'prod');

    $st = $pdo->prepare('UPDATE products SET category_id=?, name=?, brand=?, description=?, price=?, old_price=?, stock=?, is_featured=?, image=?
                         WHERE product_id = ?');
    $st->execute([...$f, $file, $id]);
    if ($hasImg) delete_image('product', $old['image']);
    json_out(['ok' => true]);
}

if ($action === 'delete') {
    $st = $pdo->prepare('SELECT image FROM products WHERE product_id = ?');
    $st->execute([$id]);
    $old = $st->fetch();
    if (!$old) fail('Product not found.', 404);

    $pdo->prepare('DELETE FROM products WHERE product_id = ?')->execute([$id]);   // it is removed from any reservations too
    $pdo->exec('DELETE FROM reservations WHERE NOT EXISTS
                (SELECT 1 FROM reservation_items ri WHERE ri.reservation_id = reservations.reservation_id)');
    delete_image('product', $old['image']);
    json_out(['ok' => true]);
}

fail('Unknown action.', 404);
