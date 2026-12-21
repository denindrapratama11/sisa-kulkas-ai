<?php
require_once __DIR__.'/../../backend/security.php';
requireAccount(true,true);
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Admin Portal · Sisa Kulkas AI</title>
  <link rel="icon" href="../assets/logo-sisa-kulkas.png">
  <link rel="preload" href="../assets/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../assets/css/admin.css">
  <script defer src="../services/session.js"></script>
  <script type="module" src="../services/admin.js"></script>
</head>
<body>
  <div id="portal" aria-busy="true">
    <p class="loading" role="status">Memuat portal admin…</p>
  </div>
</body>
</html>
