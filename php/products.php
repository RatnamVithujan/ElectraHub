<?php
require_once __DIR__ . '/helpers.php';

$where = [];
$args  = [];

if (isset($_GET['id'])) {
    $st = db()->prepare(PRODUCT_SELECT . ' WHERE p.product_id = ?');
    $st->execute([(int)$_GET['id']]);
    $row = $st->fetch();
    if (!$row) fail('Product not found.', 404);
    json_out(['product' => format_product($row)]);
}

if (!empty($_GET['ids'])) {
    $ids = array_values(array_filter(array_map('intval', explode(',', (string)$_GET['ids'])), fn($v) => $v > 0));
    $ids = array_slice($ids, 0, 50);
    if (!$ids) json_out(['products' => []]);
    $where[] = 'p.product_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')';
    array_push($args, ...$ids);
}
if (!empty($_GET['category']) && ctype_digit((string)$_GET['category'])) {
    $where[] = 'p.category_id = ?';
    $args[]  = (int)$_GET['category'];
}
if (!empty($_GET['featured'])) {
    $where[] = 'p.is_featured = 1';
}
if (!empty($_GET['deals'])) {
    $where[] = 'p.old_price IS NOT NULL AND p.old_price > p.price';
}
if (!empty($_GET['q'])) {
    $where[] = '(p.name LIKE ? OR p.brand LIKE ?)';
    $like = '%' . $_GET['q'] . '%';
    $args[] = $like;
    $args[] = $like;
}
if (!empty($_GET['exclude']) && ctype_digit((string)$_GET['exclude'])) {
    $where[] = 'p.product_id <> ?';
    $args[]  = (int)$_GET['exclude'];
}

$sorts = [
    'newest'     => 'p.created_at DESC, p.product_id DESC',
    'price_asc'  => 'p.price ASC',
    'price_desc' => 'p.price DESC',
    'name_asc'   => 'p.name ASC',
    'name_desc'  => 'p.name DESC',
    'discount'   => '(p.old_price - p.price) DESC',
];
$order = $sorts[$_GET['sort'] ?? 'newest'] ?? $sorts['newest'];

$limit = isset($_GET['limit']) ? max(1, min(100, (int)$_GET['limit'])) : 100;

$sql = PRODUCT_SELECT
     . ($where ? ' WHERE ' . implode(' AND ', $where) : '')
     . " ORDER BY $order LIMIT $limit";

$st = db()->prepare($sql);
$st->execute($args);

json_out(['products' => array_map('format_product', $st->fetchAll())]);
