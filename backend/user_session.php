<?php
require_once __DIR__.'/security.php';
require_once __DIR__.'/profile_storage.php';
$user=null;
if (isset($_SESSION['user_id'])) {
    require_once __DIR__.'/db.php';
    $user=currentAccount($pdo);
    if ($user) $user['has_photo']=is_file(profilePhoto($user['id']));
}
respond(200,['logged_in'=>$user!==null,'user'=>$user]);
