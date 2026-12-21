<?php
require_once __DIR__.'/security.php';
$account = requireAccount();
header('Content-Type: application/json; charset=utf-8');
requirePost();
throttle('scan-user',(string)$account['id'],10,60);
throttle('scan-ip',$_SERVER['REMOTE_ADDR']??'',40,60);
session_write_close();

// 1. Cek unggahan file foto
if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Silakan unggah foto isi kulkas Anda (format JPG/PNG).'
    ]);
    exit;
}

$uploadedFile = $_FILES['image']['tmp_name'];
$fileName = basename($_FILES['image']['name']);
$format = mime_content_type($uploadedFile);
if ($_FILES['image']['size'] > 10*1024*1024 || !in_array($format,['image/jpeg','image/png','image/webp'],true)
    || !@getimagesize($uploadedFile)) {
    reject(422,'Gunakan gambar JPG, PNG atau WebP berukuran maksimal 10 MB.');
}

// 2. Hubungkan ke Microservice FastAPI YOLOv8 (Port 8001)
$port = (int)(getenv('SK_AI_PORT') ?: 8001);
$fastApiUrl = "http://127.0.0.1:$port/api/detect";
$detectedIngredients = [];
$aiServiceOnline = false;

$ch = curl_init($fastApiUrl);
$cfile = new CURLFile($uploadedFile, mime_content_type($uploadedFile) ?: 'image/jpeg', $fileName);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, ['file' => $cfile]);
curl_setopt($ch, CURLOPT_PROXY, '');
curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 2);
curl_setopt($ch, CURLOPT_TIMEOUT, 12);
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode === 200 && $response) {
    $resData = json_decode($response, true);
    if (($resData['success'] ?? false) === true && is_array($resData['detected_ingredients'] ?? null)) {
        $aiServiceOnline = true;
        $detectedIngredients = $resData['detected_ingredients'];
    }
}

if ($httpCode === 422) {
    reject(422, 'Coba foto yang jelas dengan resolusi maksimal 25 megapiksel.');
}
if (!$aiServiceOnline) {
    reject(503, 'Pemindai belum siap. Coba lagi sebentar atau pilih kombinasi bahan.');
}

$scoredRecipes=$resData['recommended_recipes'] ?? [];

// Kembalikan respon terstruktur
echo json_encode([
    'success'              => true,
    'ai_service_online'    => $aiServiceOnline,
    'detected_ingredients' => $detectedIngredients,
    'total_matches'        => count($scoredRecipes),
    'recommended_recipes'  => $scoredRecipes
], JSON_UNESCAPED_UNICODE);
