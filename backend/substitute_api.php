<?php
// backend/substitute_api.php - REST API Substitusi Bahan Cerdas (Zero Food Waste)
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Kamus Pengetahuan Substitusi Bahan Kuliner Nusantara
$substitutions = json_decode(file_get_contents(__DIR__.'/substitutions.json'), true, 32, JSON_THROW_ON_ERROR);

// Ambil input pencarian substitusi
$input = json_decode(file_get_contents('php://input'), true) ?? [];
$query = strtolower(trim($_GET['ingredient'] ?? $input['ingredient'] ?? ''));

// Jika query kosong, kembalikan daftar semua bahan yang punya panduan substitusi
if (empty($query)) {
    $availableKeys = array_keys($substitutions);
    echo json_encode([
        'success'             => true,
        'message'             => 'Ketik nama bahan untuk mencari alternatif substitusi pintarnya.',
        'available_materials' => $availableKeys,
        'catalog'             => $substitutions
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// Cari kecocokan bahan
$result = null;
foreach ($substitutions as $key => $val) {
    if (str_contains($key, $query) || str_contains($query, $key)) {
        $result = $val;
        break;
    }
}

if ($result) {
    echo json_encode([
        'success'      => true,
        'query'        => $query,
        'substitution' => $result
    ], JSON_UNESCAPED_UNICODE);
} else {
    echo json_encode([
        'success' => false,
        'query'   => $query,
        'message' => "Belum ada panduan substitusi khusus untuk '$query'. Anda dapat menanyakannya langsung ke Chef Kulkas Chatbot AI!"
    ], JSON_UNESCAPED_UNICODE);
}
