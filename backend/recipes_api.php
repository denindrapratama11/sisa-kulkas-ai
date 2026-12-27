<?php
// backend/recipes_api.php - REST API Katalog Resep & Smart Combo Matching
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$recipesFile = __DIR__ . '/recipes.json';
require_once __DIR__.'/catalog.php';
define('PUBLIC_CATALOG_READ', true);
try {
    require_once __DIR__.'/db.php';
    $recipes = catalogRows($recipesFile);
} catch (PDOException $e) {
    error_log('Katalog publik memakai JSON darurat karena MySQL tidak tersedia.');
    $recipes = validateCatalog(file_get_contents($recipesFile));
}

// 1. ENDPOINT: GET SINGLE RECIPE BY ID
// Contoh: /backend/recipes_api.php?id=2
if (isset($_GET['id'])) {
    $id = recipeId($_GET['id']);
    $found = null;
    foreach ($recipes as $r) {
        if ((string)$r['id'] === $id) {
            $found = $r;
            break;
        }
    }

    if ($found) {
        echo json_encode([
            'success' => true,
            'recipe'  => $found
        ], JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'message' => 'Resep dengan ID tersebut tidak ditemukan.'
        ]);
    }
    exit;
}

// 2. ENDPOINT: LIST SEMUA KATEGORI & TOTAL PER KATEGORI
// Contoh: /backend/recipes_api.php?action=categories
if (isset($_GET['action']) && $_GET['action'] === 'categories') {
    $catCounts = [];
    foreach ($recipes as $r) {
        $c = $r['category'] ?? 'Lainnya';
        $catCounts[$c] = ($catCounts[$c] ?? 0) + 1;
    }

    $categoryList = [
        ['name' => 'Semua', 'count' => count($recipes)]
    ];
    foreach ($catCounts as $catName => $count) {
        $categoryList[] = ['name' => $catName, 'count' => $count];
    }

    echo json_encode([
        'success'    => true,
        'categories' => $categoryList
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// 3. ENDPOINT: SMART COMBO MATCHING (Pencocokan Bahan Kulkas)
// Contoh GET:  /backend/recipes_api.php?match_ingredients=telur,wortel,kubis
// Contoh POST: /backend/recipes_api.php dengan body JSON {"ingredients": ["telur", "ayam"]}
$input = json_decode(file_get_contents('php://input'), true) ?? [];
$matchIngredientsRaw = $_GET['match_ingredients'] ?? $input['ingredients'] ?? null;

if ($matchIngredientsRaw !== null) {
    if (is_string($matchIngredientsRaw)) {
        $userIngredients = array_filter(array_map('trim', explode(',', strtolower($matchIngredientsRaw))));
    } elseif (is_array($matchIngredientsRaw)) {
        $userIngredients = array_filter(array_map('trim', array_map('strtolower', $matchIngredientsRaw)));
    } else {
        $userIngredients = [];
    }

    $key=static fn($name)=>preg_replace_callback('/\b(toge|kubis|cabe|daging ayam|telur ayam|mie)\b/',
        static fn($m)=>['toge'=>'tauge','kubis'=>'kol','cabe'=>'cabai','daging ayam'=>'ayam','telur ayam'=>'telur','mie'=>'mi'][$m[0]],
        strtolower(trim(preg_replace('/\s+/', ' ', $name))));
    $available=array_map($key,$userIngredients);
    $scoredRecipes = [];
    foreach ($recipes as $recipe) {
        $recipeIngredients = array_unique(array_map($key,$recipe['ingredient_tags']));
        $totalRequired = count($recipeIngredients);
        $matched = array_values(array_intersect($recipeIngredients,$available));
        $missing = array_values(array_diff($recipeIngredients,$available));
        if (!$matched) continue;
        $matchCount = count($matched);
        $matchPercentage = $totalRequired > 0 ? round(($matchCount / $totalRequired) * 100) : 0;

        $recipeCopy = $recipe;
        $recipeCopy['match_score'] = [
            'percentage' => $matchPercentage,
            'matched_count' => $matchCount,
            'total_required' => $totalRequired,
            'matched_ingredients' => $matched,
            'missing_ingredients' => $missing
        ];

        $scoredRecipes[] = $recipeCopy;
    }

    // Dahulukan kombinasi terbanyak, lalu bahan tambahan paling sedikit.
    usort($scoredRecipes, function($a, $b) {
        return ($b['match_score']['matched_count'] <=> $a['match_score']['matched_count'])
            ?: ($a['match_score']['total_required'] <=> $b['match_score']['total_required']);
    });

    echo json_encode([
        'success'           => true,
        'input_ingredients' => $userIngredients,
        'total'             => count($scoredRecipes),
        'recipes'           => $scoredRecipes
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// 4. ENDPOINT STANDAR: SEARCH & CATEGORY FILTER
// Contoh: /backend/recipes_api.php?category=Aneka+Tumisan&search=kangkung
$search = strtolower(trim(preg_replace('/\s+/', ' ', $_GET['search'] ?? '')));
$category = trim($_GET['category'] ?? 'Semua');

$filtered = array_filter($recipes, function ($item) use ($search, $category) {
    // A. Filter Kategori
    $matchCategory = ($category === 'Semua' || $category === '' || strcasecmp($item['category'], $category) === 0);

    // B. Filter Pencarian (Mencari di judul, bahan utama, atau bumbu)
    $matchSearch = true;
    if (!empty($search)) {
        $titleMatch = str_contains(strtolower($item['title']), $search);

        $ingredientMatch = false;
        foreach ($item['main_ingredients'] as $ing) {
            if (str_contains(strtolower($ing), $search)) {
                $ingredientMatch = true;
                break;
            }
        }

        $seasoningMatch = false;
        if (isset($item['seasonings']) && is_array($item['seasonings'])) {
            foreach ($item['seasonings'] as $s) {
                if (str_contains(strtolower($s), $search)) {
                    $seasoningMatch = true;
                    break;
                }
            }
        }

        $matchSearch = $titleMatch || $ingredientMatch || $seasoningMatch;
    }

    return $matchCategory && $matchSearch;
});

// Compress the public list only when PHP isn't already compressing responses.
if (function_exists('ob_gzhandler') && !ini_get('zlib.output_compression')
    && !in_array('ob_gzhandler', ob_list_handlers(), true)) {
    ob_start('ob_gzhandler');
}
echo json_encode([
    'success' => true,
    'total'   => count($filtered),
    'recipes' => array_values($filtered)
], JSON_UNESCAPED_UNICODE);
