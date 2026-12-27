<?php
require_once __DIR__.'/security.php';
requirePost();
require_once __DIR__.'/db.php';
throttle('recovery-ip',$_SERVER['REMOTE_ADDR'],20);
$input=requestData();
$email=emailField($input);
$token=field($input,'token',64);
$pdo->prepare('DELETE FROM auth_recovery WHERE expiry<=?')->execute([time()]);
if ($token==='') {
    throttle('recovery-email',strtolower($email),3,900);
    // Never derive recovery links from the request Host.
    $origin=rtrim((string)getenv('SK_RESET_ORIGIN'),'/');
    $local=in_array(getenv('APP_ENV'),['development','test'],true)
        && preg_match('~^http://(127\.0\.0\.1|localhost)(:[0-9]+)?$~D',$origin);
    $sender=trim((string)getenv('SK_GMAIL_USER'));
    $password=str_replace(' ','',(string)getenv('SK_GMAIL_APP_PASSWORD'));
    if ((!$local && !preg_match('~^https://[a-z0-9.-]+(:[0-9]+)?$~iD',$origin))
        || !filter_var($sender,FILTER_VALIDATE_EMAIL) || !preg_match('/^[a-zA-Z0-9]{16}$/D',$password)
        || !function_exists('curl_version') || !in_array('smtps',curl_version()['protocols'],true)) {
        reject(503,'Pengiriman email pemulihan belum tersedia.');
    }
    $stmt=$pdo->prepare('SELECT id,email,password FROM users WHERE email=?');
    $stmt->execute([$email]);
    $row=$stmt->fetch();
    if ($row && filter_var($row['email'],FILTER_VALIDATE_EMAIL)) {
        $key=bin2hex(random_bytes(32));
        $digest=hash('sha256',$key);
        $pdo->prepare('INSERT INTO auth_recovery (digest,uid,binding,expiry) VALUES(?,?,?,?)
            ON DUPLICATE KEY UPDATE digest=VALUES(digest),binding=VALUES(binding),expiry=VALUES(expiry)')
            ->execute([$digest,$row['id'],hash('sha256',$row['password']),time()+900]);
        $link=$origin.'/frontend/views/forgot_password.html#reset='.$key;
        if (!sendRecovery($sender,$password,$row['email'],$link)) {
            $pdo->prepare('DELETE FROM auth_recovery WHERE digest=?')->execute([$digest]);
            error_log('Sisa Kulkas: recovery delivery failed');
        }
    }
    respond(200,['success'=>true,'message'=>'Jika email terdaftar, periksa kotak masuk Anda.']);
}
$secret=field($input,'new_password',72);
if (!preg_match('/^.{6,}$/us',$secret)) reject(422,'Kata sandi minimal 6 karakter dan maksimal 72 byte.');
$stmt=$pdo->prepare('SELECT uid,binding FROM auth_recovery WHERE digest=? AND expiry>?');
$digest=hash('sha256',$token);
$stmt->execute([$digest,time()]);
$ticket=$stmt->fetch();
$invalid='Tautan tidak valid atau sudah kedaluwarsa.';
if (!$ticket) reject(400,$invalid);
$stmt=$pdo->prepare('SELECT password FROM users WHERE id=? AND email=?');
$stmt->execute([$ticket['uid'],$email]);
$old=$stmt->fetchColumn();
if (!$old || !hash_equals($ticket['binding'],hash('sha256',$old))) reject(400,$invalid);
$pdo->beginTransaction();
$take=$pdo->prepare('DELETE FROM auth_recovery WHERE digest=? AND expiry>?');
$take->execute([$digest,time()]);
if ($take->rowCount()!==1) { $pdo->rollBack(); reject(400,$invalid); }
$stmt=$pdo->prepare('UPDATE users SET password=? WHERE id=? AND password=? AND email=?');
$stmt->execute([password_hash($secret,PASSWORD_BCRYPT),$ticket['uid'],$old,$email]);
if ($stmt->rowCount()!==1) { $pdo->rollBack(); reject(400,$invalid); }
$pdo->commit();
respond(200,['success'=>true,'message'=>'Kata sandi diperbarui. Silakan masuk.']);

function sendRecovery(string $from,string $password,string $to,string $link): bool {
    $message="From: Sisa Kulkas <$from>\r\nTo: <$to>\r\nSubject: Pemulihan akun Sisa Kulkas\r\n"
        ."Content-Type: text/plain; charset=UTF-8\r\n\r\n"
        ."Buka tautan ini dalam 15 menit untuk mengganti kata sandi:\r\n$link\r\n\r\n"
        ."Jika kamu tidak meminta perubahan ini, abaikan email ini.\r\n";
    $stream=fopen('php://memory','w+');
    fwrite($stream,$message);
    rewind($stream);
    $smtp=curl_init('smtps://smtp.gmail.com:465');
    try {
        curl_setopt_array($smtp,[
            CURLOPT_USERNAME=>$from, CURLOPT_PASSWORD=>$password,
            CURLOPT_MAIL_FROM=>"<$from>", CURLOPT_MAIL_RCPT=>["<$to>"],
            CURLOPT_UPLOAD=>true, CURLOPT_INFILE=>$stream, CURLOPT_INFILESIZE=>strlen($message),
            CURLOPT_CONNECTTIMEOUT=>5, CURLOPT_TIMEOUT=>15, CURLOPT_RETURNTRANSFER=>true,
        ]);
        return curl_exec($smtp)!==false && curl_getinfo($smtp,CURLINFO_RESPONSE_CODE)===250;
    } finally {
        fclose($stream);
    }
}
