<?php
require_once __DIR__.'/security.php';
require_once __DIR__.'/profile_storage.php';
$user=requireAccount();
$id=(int)$user['id'];
$path=profilePhoto($id);
if ($_SERVER['REQUEST_METHOD']==='GET') {
    if (!is_file($path)) reject(404);
    header('Content-Type: image/jpeg');
    header('Cross-Origin-Resource-Policy: same-origin');
    readfile($path);
    exit;
}
requirePost();
if (stripos($_SERVER['CONTENT_TYPE']??'','multipart/form-data')===0) {
    if ((int)($_SERVER['CONTENT_LENGTH']??0)>2162688) reject(413,'Pilih foto hingga 2 MB.');
    $input=$_POST;
} else {
    $input=requestData();
}
if (array_intersect(['id','user_id','role'],array_keys($input))) reject(422);
$action=field($input,'action');
if (!in_array($action,['profile','password','notifications','cooking'],true)) reject(422);
throttle('profile',(string)$id,20,600);
if ($action==='notifications') {
    $prefs=[];
    foreach(PROFILE_ALERTS as $key) $prefs[$key]=field($input,$key)==='1';
    profileOptions($id,$action,$prefs);
    respond(200,['success'=>true]);
}
if ($action==='cooking') {
    $categories=$input['categories']??[];
    $avoid=$input['avoid']??[];
    $heat=field($input,'heat');
    if (!is_array($categories) || !is_array($avoid) || count($avoid)>20 ||
        !in_array($heat,array_merge([''],PROFILE_HEAT),true)) reject(422);
    foreach ($categories as $item) if (!in_array($item,PROFILE_CATEGORIES,true)) reject(422);
    foreach ($avoid as $item) {
        if (!is_string($item) || !preg_match("/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,39}$/uD",$item))
            reject(422,'Periksa nama bahan yang dihindari.');
    }
    profileOptions($id,$action,['categories'=>array_values(array_unique($categories)),'heat'=>$heat,'avoid'=>array_values(array_unique($avoid))]);
    respond(200,['success'=>true]);
}
$email=$action==='profile'?emailField($input):$user['email'];
$changingEmail=$email!==$user['email'];
$secretChange=$changingEmail || $action==='password';
if ($secretChange) {
    throttle('profile-password',(string)$id,6,600);
    $stmt=$pdo->prepare('SELECT password FROM users WHERE id=?');
    $stmt->execute([$id]);
    $hash=$stmt->fetchColumn();
    if (!$hash || !hash_equals($_SESSION['binding'],hash('sha256',$hash)) ||
        !password_verify(field($input,'current',72),$hash)) reject(422,'Kata sandi saat ini tidak sesuai.');
}
if ($action==='password') {
    $password=field($input,'password',72);
    if (mb_strlen(trim($password))<8 || $password!==field($input,'confirm',72))
        reject(422,'Gunakan minimal 8 karakter dan pastikan kedua kata sandi sama.');
    if (password_verify($password,$hash)) reject(422,'Pilih kata sandi yang berbeda dari sebelumnya.');
    $newHash=password_hash($password,PASSWORD_BCRYPT);
    $update=$pdo->prepare('UPDATE users SET password=? WHERE id=? AND password=?');
    $update->execute([$newHash,$id,$hash]);
    if ($update->rowCount()!==1) reject(409,'Muat ulang profil dan coba lagi.');
    $_SESSION['binding']=hash('sha256',$newHash);
} else {
    $name=trim(field($input,'name',400));
    $phone=trim(field($input,'phone',30));
    if ($phone!=='' && !preg_match('/^\+?[0-9]{8,15}$/D',str_replace([' ','-'],'',$phone)))
        reject(422,'Masukkan nomor telepon dengan 8–15 digit.');
    if ($name==='' || mb_strlen($name)>100 || preg_match('/[<>[:cntrl:]]/u',$name))
        reject(422,'Periksa nama lengkapmu.');
    $remove=($input['remove']??'')==='1';
    $tmp=null;
    if (isset($_FILES['photo']) && $_FILES['photo']['error']!==UPLOAD_ERR_NO_FILE)
        $tmp=preparePhoto($_FILES['photo'],$path);
    try {
        $pdo->beginTransaction();
        $sql='UPDATE users SET name=?, email=? WHERE id=?';
        $args=[$name,$email,$id];
        if ($changingEmail) {
            $sql.=' AND password=?';
            $args[]=$hash;
        }
        $update=$pdo->prepare($sql);
        $update->execute($args);
        if ($changingEmail && !$update->rowCount()) throw new RuntimeException();
        if ($tmp && !rename($tmp,$path)) throw new RuntimeException();
        if (!$tmp && $remove && is_file($path) && !unlink($path)) throw new RuntimeException();
        if (isset($input['phone'])) profileOptions($id,'contact',['phone'=>$phone]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        if ($tmp && is_file($tmp)) unlink($tmp);
        if ((string)$e->getCode()==='23000') reject(409,'Email tidak bisa digunakan. Pilih alamat lain.');
        throw $e;
    }
    $_SESSION['user_name']=$name;
    $_SESSION['user_email']=$email;
}
if ($secretChange) {
    $pdo->prepare('DELETE FROM auth_recovery WHERE uid=?')->execute([$id]);
    session_regenerate_id(true);
    unset($_SESSION['csrf']);
}
respond(200,['success'=>true]);
