<?php
require_once __DIR__.'/security.php';
requirePost();
require_once __DIR__.'/db.php';
$input=requestData();
$email=emailField($input);
$secret=field($input,'password',1024);
$ip=$_SERVER['REMOTE_ADDR'];
throttle('login-ip',$ip,60);
throttle('login-account',strtolower($email),12);

$stmt=$pdo->prepare('SELECT id,name,email,password,role FROM users WHERE email=?');
$stmt->execute([$email]);
$user=$stmt->fetch();
// Keep the verification work similar for unknown addresses.
$dummy='$2y$10$'.substr(str_replace('+','.',base64_encode(random_bytes(39))),0,53);
$verified=password_verify($secret,$user['password']??$dummy);
if (!$user || !$verified || $secret==='' || !in_array($user['role'],['admin','user'],true)) {
    reject(401,'Email atau kata sandi salah.');
}

rotateSession();
$_SESSION=[
    'user_id'=>$user['id'], 'user_name'=>$user['name'], 'user_email'=>$user['email'],
    'user_role'=>$user['role'], 'issued'=>time(), 'active'=>time(),
    'binding'=>hash('sha256',$user['password'])
];
$redirect='/frontend/views/'.($user['role']==='admin'?'admin.php':'recipes.html');
if (str_contains($_SERVER['HTTP_ACCEPT']??'','application/json') ||
    str_contains($_SERVER['CONTENT_TYPE']??'','application/json')) {
    respond(200,['success'=>true,'user'=>['id'=>(int)$user['id'],'name'=>$user['name'],'email'=>$email,'role'=>$user['role']],'redirect'=>$redirect]);
}
header('Location: '.$redirect,true,303);
