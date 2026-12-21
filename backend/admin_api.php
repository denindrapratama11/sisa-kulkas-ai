<?php
require_once __DIR__.'/security.php';
requireAccount(true);
header('Content-Type: application/json');
$recipesFile = __DIR__.'/recipes.json';
if (!in_array($_SERVER['REQUEST_METHOD'],['GET','POST'],true)) reject(405);

require_once __DIR__.'/catalog.php';
if ($_SERVER['REQUEST_METHOD']==='POST') {
    requirePost();
    catalogUpdate($recipesFile,requestData());
    respond(200,['success'=>true]);
}
// B. MENANGANI METHOD GET (AMBIL SEMUA DATA ADMIN)
// ==========================================
// 1. Ambil data pengguna dari MySQL
$stmtCount = $pdo->query("SELECT COUNT(*) as total FROM users");
$totalUsers = $stmtCount->fetch()['total'];

$stmtUsers = $pdo->query("SELECT id, name, email, role, created_at FROM users ORDER BY id DESC");
$allUsers = $stmtUsers->fetchAll();

// 2. Ambil katalog aktif
$recipes = catalogRows($recipesFile);

// 3. Cek Status AI Service (Port 8001)
$port = (int)(getenv('SK_AI_PORT') ?: 8001);
$probe=curl_init("http://127.0.0.1:$port/health");
curl_setopt_array($probe,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT_MS=>800,CURLOPT_PROXY=>'']);
$health=json_decode(curl_exec($probe) ?: '{}',true);
curl_close($probe);
$aiOnline=($health['status']??'')==='online';

// 4. Balas dengan JSON
echo json_encode([
    'success' => true,
    'admin_name' => $_SESSION['user_name'],
    'total_users' => $totalUsers,
    'total_recipes' => count($recipes),
    'providers' => $health['providers']??null,
    'model_loaded' => $health['model_loaded']??null,
    'ai_status' => $aiOnline ? 'Aktif (Online :8001)' : 'Mati (Offline)',
    'users' => $allUsers,
    'recipes' => $recipes
]);
