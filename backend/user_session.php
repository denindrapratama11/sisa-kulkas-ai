<?php
require_once __DIR__.'/security.php';
require_once __DIR__.'/profile_storage.php';
$user=null;
if (isset($_SESSION['user_id'])) {
    require_once __DIR__.'/db.php';
    $user=currentAccount($pdo);
    if ($user) $user['has_photo']=is_file(profilePhoto($user['id']));
}
$expiresIn=$user ? min(1801, max(1, (int)$_SESSION['issued']+28801-time())) : null;
respond(200,['expires_in'=>$expiresIn,'logged_in'=>$user!==null,'user'=>$user]);
