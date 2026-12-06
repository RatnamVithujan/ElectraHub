<?php
require_once __DIR__ . '/helpers.php';

$action = $_GET['action'] ?? '';

if ($action === 'me') {
    json_out(['user' => current_user()]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Method not allowed.', 405);

if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    json_out(['ok' => true]);
}

$d = body_json();

if ($action === 'register') {
    $name  = trim((string)($d['full_name'] ?? ''));
    $email = strtolower(trim((string)($d['email'] ?? '')));
    $phone = trim((string)($d['phone'] ?? ''));
    $pass  = (string)($d['password'] ?? '');

    if ($name === '' || strlen($name) > 100)            fail('Please enter your full name.');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL))     fail('Please enter a valid email address.');
    if (!preg_match('/^[0-9+\-\s]{9,20}$/', $phone))    fail('Please enter a valid phone number.');
    if (strlen($pass) < 6)                              fail('Password must be at least 6 characters.');

    $st = db()->prepare('SELECT 1 FROM users WHERE email = ?');
    $st->execute([$email]);
    if ($st->fetch()) fail('That email is already registered. Try signing in.', 409);

    $st = db()->prepare("INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')");
    $st->execute([$name, $email, $phone, password_hash($pass, PASSWORD_DEFAULT)]);

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)db()->lastInsertId();
    json_out(['ok' => true, 'user' => current_user()], 201);
}

if ($action === 'login') {
    $email = strtolower(trim((string)($d['email'] ?? '')));
    $pass  = (string)($d['password'] ?? '');

    $st = db()->prepare('SELECT user_id, password_hash FROM users WHERE email = ?');
    $st->execute([$email]);
    $row = $st->fetch();

    if (!$row || !password_verify($pass, $row['password_hash'])) fail('Incorrect email or password.', 401);

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$row['user_id'];
    json_out(['ok' => true, 'user' => current_user()]);
}

fail('Unknown action.', 404);
