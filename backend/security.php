<?php
// Shared by the server-rendered portal and session-based API endpoints.
ini_set('display_errors', '0');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');

function respond(int $status, array $data): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function reject(int $status, string $message = 'Permintaan tidak valid.'): void {
    respond($status, ['success'=>false, 'message'=>$message]);
}

set_exception_handler(function (Throwable $e) {
    error_log('Sisa Kulkas: '.get_class($e).' in '.basename($e->getFile()).':'.$e->getLine());
    reject(503, 'Layanan belum tersedia. Silakan coba lagi.');
});

$https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
$local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1','::1'], true);
if (!$https && (!$local || getenv('APP_ENV') === 'production')) {
    reject(403, 'Gunakan HTTPS.');
}
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.use_trans_sid', '0');
ini_set('session.gc_maxlifetime', '1800');
session_name('SKSESSION');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$https,'httponly'=>true,'samesite'=>'Lax']);
if (!session_start()) reject(503);
if (isset($_SESSION['user_id']) &&
    (time()-($_SESSION['active']??0)>1800 || time()-($_SESSION['issued']??0)>28800)) {
    rotateSession();
}
if (isset($_SESSION['user_id'])) $_SESSION['active']=time();

function rotateSession(): void {
    $_SESSION=[];
    if (!session_regenerate_id(true)) reject(503);
}

function csrfToken(): string {
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

function requirePost(): void {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        header('Allow: POST');
        reject(405);
    }
    $token=$_SERVER['HTTP_X_CSRF_TOKEN'] ?? $_POST['_csrf'] ?? null;
    if (!is_string($token) || !hash_equals(csrfToken(),$token) ||
        ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') === 'cross-site') {
        reject(403,'Permintaan kedaluwarsa. Silakan coba lagi.');
    }
}

function requestData(): array {
    if ((int)($_SERVER['CONTENT_LENGTH']??0)>65536) reject(413);
    if (stripos($_SERVER['CONTENT_TYPE']??'','application/json') !== 0) return $_POST;
    $data=json_decode(file_get_contents('php://input'),true,16);
    if (!is_array($data)) reject(400);
    return $data;
}

function field(array $input,string $name,int $limit=100): string {
    $value=$input[$name]??'';
    if (!is_string($value) || strlen($value)>$limit || str_contains($value,"\0") || !preg_match('//u',$value)) reject(422);
    return $value;
}

function emailField(array $input): string {
    $email=trim(field($input,'email'));
    if (!filter_var($email,FILTER_VALIDATE_EMAIL)) reject(422,'Periksa format email.');
    return $email;
}

function currentAccount(PDO $pdo): ?array {
    if (!isset($_SESSION['user_id'])) return null;
    $stmt=$pdo->prepare('SELECT id,name,email,role,password FROM users WHERE id=?');
    $stmt->execute([$_SESSION['user_id']]);
    $row=$stmt->fetch();
    if (!$row || !hash_equals($_SESSION['binding']??'',hash('sha256',$row['password'])) ||
        $row['role']!==($_SESSION['user_role']??null)) {
        rotateSession();
        return null;
    }
    unset($row['password']);
    $_SESSION['user_name']=$row['name'];
    $_SESSION['user_email']=$row['email'];
    return $row;
}

function requireAccount(bool $admin=false, bool $page=false): array {
    global $pdo;
    $account=null;
    if (isset($_SESSION['user_id'])) {
        require_once __DIR__.'/db.php';
        $account=currentAccount($pdo);
    }
    if (!$account || ($admin && $account['role']!=='admin')) {
        if ($page) {
            header('Location: /frontend/views/'.($account?'recipes':'login').'.html',true,302);
            exit;
        }
        reject($account?403:401, $account?'Akses ditolak.':'Silakan masuk terlebih dahulu.');
    }
    return $account;
}

// Short-lived throttle counters and reset digests, outside the public directory.
function securityStore(): PDO {
    static $store;
    if ($store) return $store;
    $dir=getenv('SK_STATE_DIR') ?: sys_get_temp_dir().'/sk-'.hash('sha256',__DIR__);
    if (!is_dir($dir) && !mkdir($dir,0700,true) && !is_dir($dir)) reject(503);
    $store=new PDO('sqlite:'.$dir.'/auth.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    $store->exec('PRAGMA busy_timeout=3000');
    $store->exec('CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, hits INTEGER, expiry INTEGER)');
    $store->exec('CREATE TABLE IF NOT EXISTS recovery (digest TEXT PRIMARY KEY, uid INTEGER UNIQUE, binding TEXT, expiry INTEGER)');
    return $store;
}

function throttle(string $scope,string $key,int $max,int $seconds=600): void {
    $db=securityStore();
    $id=hash('sha256',$scope.'|'.$key);
    $db->prepare('DELETE FROM limits WHERE expiry<=?')->execute([time()]);
    $db->prepare('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1')
       ->execute([$id,time()+$seconds]);
    $stmt=$db->prepare('SELECT hits,expiry FROM limits WHERE key=?');
    $stmt->execute([$id]);
    $limit=$stmt->fetch();
    if ($limit && $limit['hits']>$max) {
        header('Retry-After: '.max(1,$limit['expiry']-time()));
        reject(429,'Terlalu banyak percobaan. Silakan coba lagi nanti.');
    }
}
