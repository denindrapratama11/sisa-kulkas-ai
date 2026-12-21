<?php
function profilePhoto(int $id): string {
    $dir=getenv('SK_PROFILE_DIR') ?: __DIR__.'/.profiles';
    return $dir.'/'.hash('sha256','avatar:'.$id).'.jpg';
}

function preparePhoto(array $upload,string $path): string {
    $file=$upload['tmp_name']??'';
    if (($upload['error']??null)!==UPLOAD_ERR_OK || !is_uploaded_file($file)
        || filesize($file)>2*1024*1024) reject(422,'Pilih foto hingga 2 MB.');
    $size=@getimagesize($file);
    if (!$size || $size[0]*$size[1]>16000000 ||
        !in_array($size['mime'],['image/jpeg','image/png','image/webp'],true)
        || mime_content_type($file)!==$size['mime']) reject(422,'Gunakan JPG, PNG atau WebP hingga 16 megapiksel.');
    $dir=dirname($path);
    if (!is_dir($dir) && !mkdir($dir,0700,true) && !is_dir($dir)) reject(503);
    $tmp=tempnam($dir,'avatar-');
    if (!$tmp) reject(503);
    // Decode and re-encode with the existing Pillow installation. Never serve upload bytes.
    $proc=proc_open([getenv('SK_PYTHON') ?: 'python','-I',__DIR__.'/profile_image.py',$file,$tmp],
        [],$pipes,null,null,['bypass_shell'=>true]);
    $code=$proc ? proc_close($proc) : -1;
    if ($code!==0 || !filesize($tmp)) {
        unlink($tmp);
        if ($code===2) reject(422,'Foto tidak dapat dibaca. Pilih foto lain.');
        reject(503,'Pemrosesan foto belum tersedia.');
    }
    return $tmp;
}
