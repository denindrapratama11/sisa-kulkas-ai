<?php
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/../backend/db.php';
require __DIR__.'/../backend/catalog.php';
echo json_encode(catalogRows(__DIR__.'/../backend/recipes.json'),JSON_THROW_ON_ERROR);
