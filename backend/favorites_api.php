<?php
require_once __DIR__.'/security.php';
requireAccount();
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD']==='POST') requirePost();
elseif ($_SERVER['REQUEST_METHOD']!=='GET') reject(405);
$userId=(int)$_SESSION['user_id'];
// Older local installations provision favorites on first use. GET stays read-only.
if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql' &&
    !$pdo->query("SHOW TABLES LIKE 'favorites'")->fetchColumn()) {
    if ($_SERVER['REQUEST_METHOD']==='GET') {
        respond(200,['success'=>true,'user_id'=>$userId,'recipes'=>[],'total'=>0,'is_favorite'=>false]);
    }
    $pdo->exec("CREATE TABLE IF NOT EXISTS favorites (
        id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, recipe_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_recipe (user_id, recipe_id)
    )");
}
$recipesFile = __DIR__ . '/recipes.json';
require_once __DIR__.'/catalog.php';
$allRecipes = catalogRows($recipesFile);

// ============================================================
// 2. ENDPOINT: CEK STATUS FAVORIT (GET ?check_id=X)
// ============================================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['check_id'])) {
    $recipeId = (int)recipeId($_GET['check_id']);
    $isFav = false;

    if ($pdo) {
        $stmt = $pdo->prepare("SELECT id FROM favorites WHERE user_id = ? AND recipe_id = ?");
        $stmt->execute([$userId, $recipeId]);
        $isFav = (bool)$stmt->fetch();
    } else {
        $isFav = in_array($recipeId, $_SESSION['favorites_fallback'][$userId] ?? []);
    }

    echo json_encode([
        'success'     => true,
        'recipe_id'   => $recipeId,
        'is_favorite' => $isFav
    ]);
    exit;
}

// ============================================================
// 3. ENDPOINT: TOGGLE FAVORIT (POST Body {"recipe_id": X})
// ============================================================
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = requestData();
    $merge = array_key_exists('merge', $input);
    if ($merge && (string)($input['user_id'] ?? '') !== (string)$userId) reject(409);
    $items = $merge ? $input['merge'] : [$input['recipe_id'] ?? null];
    if (!is_array($items) || !$items || count($items)>count($allRecipes)) reject(422);
    $ids = array_unique(array_map('recipeId', $items));

    $pdo->beginTransaction();
    try {
        if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql') {
            $allRecipes = validateCatalog($pdo->query('SELECT payload FROM recipe_catalog WHERE id=1 FOR UPDATE')->fetchColumn());
        }
        if (array_diff($ids, array_column($allRecipes,'id'))) {
            $pdo->rollBack();
            reject(422,'Resep tidak tersedia.');
        }
        $check = $pdo->prepare('SELECT id FROM favorites WHERE user_id=? AND recipe_id=?');
        foreach ($ids as $id) {
            $recipeId = (int)$id;
            $params = [$userId, $recipeId];
            $check->execute($params);
            $exists = (bool)$check->fetchColumn();
            $isFavNow = $merge || !$exists;
            if (!$exists) {
                $pdo->prepare('INSERT INTO favorites(user_id,recipe_id) VALUES(?,?)')->execute($params);
            } elseif (!$merge) {
                $pdo->prepare('DELETE FROM favorites WHERE user_id=? AND recipe_id=?')->execute($params);
            }
        }
        $pdo->commit();
    } finally {
        if ($pdo->inTransaction()) $pdo->rollBack();
    }
    if ($merge) respond(200,['success'=>true,'merged'=>array_values($ids)]);
    $actionMsg = $isFavNow ? 'Resep berhasil disimpan ke koleksi favorit!' : 'Resep berhasil dihapus dari koleksi favorit.';

    echo json_encode([
        'success'     => true,
        'recipe_id'   => $recipeId,
        'is_favorite' => $isFavNow,
        'message'     => $actionMsg
    ]);
    exit;
}

// ============================================================
// 4. ENDPOINT: LIST SELURUH RESEP FAVORIT PENGGUNA (GET)
// ============================================================
$favoriteIds = [];
if ($pdo) {
    $stmt = $pdo->prepare("SELECT recipe_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC");
    $stmt->execute([$userId]);
    $favoriteIds = $stmt->fetchAll(PDO::FETCH_COLUMN);
} else {
    $favoriteIds = $_SESSION['favorites_fallback'][$userId] ?? [];
}

$favRecipes = [];
foreach ($allRecipes as $r) {
    if (in_array((int)$r['id'], $favoriteIds)) {
        $favRecipes[] = $r;
    }
}

echo json_encode([
    'success'  => true,
    'user_id'  => $userId,
    'total'    => count($favRecipes),
    'recipes'  => $favRecipes
], JSON_UNESCAPED_UNICODE);
