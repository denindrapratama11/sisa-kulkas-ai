<?php
// backend/db.php - Koneksi Database MySQL phpMyAdmin
$host     = getenv('SK_DB_HOST') ?: '127.0.0.1';
$dbname   = getenv('SK_DB_NAME') ?: 'sisa_kulkas';
$username = 'root';
$password = '';

// Keep existing localhost defaults only for local development.
if (!preg_match('/^[a-zA-Z0-9_.:-]+$/D', $host) || !preg_match('/^[a-zA-Z0-9_-]+$/D', $dbname)
    || (getenv('APP_ENV') === 'production' && (!getenv('SK_DB_USER') || !getenv('SK_DB_PASSWORD')
        || strtolower(trim(getenv('SK_DB_USER'))) === 'root'))) {
    http_response_code(503);
    exit;
}
$username = getenv('SK_DB_USER') ?: $username;
$password = getenv('SK_DB_PASSWORD') ?: $password;
try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
    unset($password);
} catch (PDOException $e) {
    if (defined('PUBLIC_CATALOG_READ')) throw $e;
    http_response_code(503);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Database belum tersedia.']);
    exit;
}
