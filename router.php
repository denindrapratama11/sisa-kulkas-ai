<?php
// Development only: php -S 127.0.0.1:8184 router.php
if (PHP_SAPI !== 'cli-server') {
    http_response_code(404);
    exit;
}
$path=rawurldecode(explode('?',$_SERVER['REQUEST_URI'],2)[0]);
$routes=[
    '~^/public/images/recipes/[a-z0-9-]+\.webp$~D',
    '~^/(?:index\.php)?$~D',
    '~^/backend/(?:login|register|logout|check_email|forgot_password|user_session|profile|csrf|admin_api|recipes_api|favorites_api|scan_api|chat_api|substitute_api)\.php$~D',
    '~^/frontend/views/(?:admin\.php|dashboard\.php|[a-z_-]+\.html)$~D',
    '~^/frontend/(?:services|components)/[a-zA-Z0-9_-]+\.(?:js|html|json)$~D',
    '~^/(?:public/images|frontend/assets(?:/css)?)/[a-zA-Z0-9_-]+\.(?:css|woff2|ttf|png|jpg|jpeg|webp|svg)$~D',
];
foreach ($routes as $pattern) {
    if (preg_match($pattern,$path)) {
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: same-origin');
        return false;
    }
}
http_response_code(404);
echo 'Halaman tidak ditemukan.';
