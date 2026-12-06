<?php
require_once __DIR__ . '/helpers.php';
require_admin();

$rows = db()->query(
    "SELECT r.reservation_id, r.ref_no, r.note, r.created_at, r.expires_at,
            (r.expires_at > NOW()) AS is_active,
            u.full_name, u.email, u.phone,
            GROUP_CONCAT(CONCAT(p.name, ' x ', ri.quantity) ORDER BY ri.item_id SEPARATOR '||') AS items_text
     FROM reservations r
     JOIN users u              ON u.user_id = r.user_id
     LEFT JOIN reservation_items ri ON ri.reservation_id = r.reservation_id
     LEFT JOIN products p      ON p.product_id = ri.product_id
     GROUP BY r.reservation_id
     ORDER BY r.created_at DESC, r.reservation_id DESC
     LIMIT 300"
)->fetchAll();

json_out(['reservations' => array_map(fn($r) => [
    'ref_no'     => $r['ref_no'],
    'customer'   => $r['full_name'],
    'email'      => $r['email'],
    'phone'      => $r['phone'],
    'items'      => $r['items_text'] !== null ? explode('||', $r['items_text']) : [],
    'note'       => $r['note'],
    'created_at' => $r['created_at'],
    'expires_at' => $r['expires_at'],
    'is_active'  => (bool)$r['is_active'],
], $rows)]);
