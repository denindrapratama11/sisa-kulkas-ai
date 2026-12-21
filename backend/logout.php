<?php
require_once __DIR__.'/security.php';
requirePost();
$_SESSION=[];
$params=session_get_cookie_params();
unset($params['lifetime']);
setcookie(session_name(),'', ['expires'=>time()-42000]+$params);
session_destroy();
respond(200,['success'=>true]);
