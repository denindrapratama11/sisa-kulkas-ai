<?php
require_once __DIR__.'/security.php';
requirePost();
require_once __DIR__.'/db.php';
throttle('registration',$_SERVER['REMOTE_ADDR'],15);
$input=requestData();
$name=trim(field($input,'name'));
$email=emailField($input);
$secret=field($input,'password',72);
if ($name==='' || preg_match('/[<>[:cntrl:]]/u',$name) || !preg_match('/^.{6,}$/us',$secret)) {
    reject(422,'Periksa nama dan kata sandi (minimal 6 karakter, maksimal 72 byte).');
}
$hash=password_hash($secret,PASSWORD_BCRYPT);
try {
    $stmt=$pdo->prepare("INSERT INTO users (name,email,password,role) VALUES (?,?,?,'user')");
    $stmt->execute([$name,$email,$hash]);
} catch (PDOException $e) {
    if ($e->getCode()!=='23000') throw $e;
    reject(409,'Pendaftaran tidak dapat diproses. Coba masuk atau pulihkan akun.');
}
respond(201,['success'=>true]);
