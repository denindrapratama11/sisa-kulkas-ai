<?php
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/../backend/db.php';
require __DIR__.'/../backend/catalog.php';
$file=__DIR__.'/../backend/recipes.json';
$bytes=file_get_contents($file);
$rows=validateCatalog($bytes);
$ids=array_column($rows,'id');
$expected=array_merge(range(1,12),array_map(fn($id)=>'demo-'.$id,range(13,18)));
if (array_diff($expected,$ids)) throw new RuntimeException('Missing legacy recipe IDs');
$dir=dirname($file).'/.catalog-backups';
if (!is_dir($dir) && !mkdir($dir,0700,true)) throw new RuntimeException('Backup directory unavailable');
$backup=$dir.'/before-mysql-'.bin2hex(random_bytes(8)).'.json';
if (file_put_contents($backup,$bytes)!==strlen($bytes)) throw new RuntimeException('Backup failed');
$pdo->exec('CREATE TABLE IF NOT EXISTS recipe_catalog (id TINYINT PRIMARY KEY, payload JSON NOT NULL) ENGINE=InnoDB');
$pdo->prepare('INSERT INTO recipe_catalog (id,payload) VALUES (1,?) ON DUPLICATE KEY UPDATE id=id')->execute([$bytes]);
echo count(catalogRows($file))." recipes in MySQL\n";
