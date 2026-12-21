<?php
require_once __DIR__.'/security.php';
requirePost();
// Public validation checks syntax only. Account existence stays private.
emailField(requestData());
respond(200,['valid'=>true]);
