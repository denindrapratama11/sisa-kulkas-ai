<?php
require_once __DIR__.'/security.php';
if ($_SERVER['REQUEST_METHOD'] !== 'GET') reject(405);
respond(200,['csrf'=>csrfToken()]);
