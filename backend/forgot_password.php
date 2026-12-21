<?php
require_once __DIR__.'/security.php';
requirePost();
require_once __DIR__.'/db.php';
throttle('recovery-ip',$_SERVER['REMOTE_ADDR'],20);
$input=requestData();
$email=emailField($input);
$token=field($input,'token',64);
$db=securityStore();
$db->prepare('DELETE FROM recovery WHERE expiry<=?')->execute([time()]);
if ($token==='') {
    throttle('recovery-email',strtolower($email),3,900);
    // Only a configured HTTPS origin can issue links. Never trust the request Host.
    $origin=rtrim((string)getenv('SK_RESET_ORIGIN'),'/');
    if (!preg_match('~^https://[a-z0-9.-]+(:[0-9]+)?$~iD',$origin) || !function_exists('mail')) {
        reject(503,'Pengiriman email pemulihan belum tersedia.');
    }
    $stmt=$pdo->prepare('SELECT id,email,password FROM users WHERE email=?');
    $stmt->execute([$email]);
    $row=$stmt->fetch();
    if ($row && filter_var($row['email'],FILTER_VALIDATE_EMAIL)) {
        $key=bin2hex(random_bytes(32));
        $digest=hash('sha256',$key);
        $db->prepare('INSERT OR REPLACE INTO recovery VALUES(?,?,?,?)')
            ->execute([$digest,$row['id'],hash('sha256',$row['password']),time()+900]);
        $link=$origin.'/frontend/views/forgot_password.html#reset='.$key;
        if (!@mail($row['email'],'Pemulihan akun Sisa Kulkas',"Buka tautan ini dalam 15 menit untuk mengganti kata sandi:\n".$link)) {
            $db->prepare('DELETE FROM recovery WHERE digest=?')->execute([$digest]);
            error_log('Sisa Kulkas: recovery delivery failed');
        }
    }
    respond(200,['success'=>true,'message'=>'Jika email terdaftar, periksa kotak masuk Anda.']);
}
$secret=field($input,'new_password',72);
if (!preg_match('/^.{6,}$/us',$secret)) reject(422,'Kata sandi minimal 6 karakter dan maksimal 72 byte.');
$stmt=$db->prepare('SELECT uid,binding FROM recovery WHERE digest=? AND expiry>?');
$digest=hash('sha256',$token);
$stmt->execute([$digest,time()]);
$ticket=$stmt->fetch();
$invalid='Tautan tidak valid atau sudah kedaluwarsa.';
if (!$ticket) reject(400,$invalid);
$stmt=$pdo->prepare('SELECT password FROM users WHERE id=? AND email=?');
$stmt->execute([$ticket['uid'],$email]);
$old=$stmt->fetchColumn();
if (!$old || !hash_equals($ticket['binding'],hash('sha256',$old))) reject(400,$invalid);
$take=$db->prepare('DELETE FROM recovery WHERE digest=? AND expiry>?');
$take->execute([$digest,time()]);
if ($take->rowCount()!==1) reject(400,$invalid);
$stmt=$pdo->prepare('UPDATE users SET password=? WHERE id=? AND password=? AND email=?');
$stmt->execute([password_hash($secret,PASSWORD_BCRYPT),$ticket['uid'],$old,$email]);
if ($stmt->rowCount()!==1) reject(400,$invalid);
respond(200,['success'=>true,'message'=>'Kata sandi diperbarui. Silakan masuk.']);
