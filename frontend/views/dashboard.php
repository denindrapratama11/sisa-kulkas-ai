<?php
require_once __DIR__.'/../../backend/security.php';
require_once __DIR__.'/../../backend/profile_storage.php';
$me=requireAccount(false,true);
$statement=$pdo->prepare('SELECT created_at FROM users WHERE id=?');
$statement->execute([$me['id']]);
$joined=$statement->fetchColumn();
$photo=is_file(profilePhoto($me['id']));
function h($value){return htmlspecialchars($value,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function passwordInput($name,$label){
?>
<label><?=h($label)?><span class="secret">
<input name="<?=$name?>" type="password" autocomplete="<?=$name==='current'?'current-password':'new-password'?>" required maxlength="72" <?=$name==='password'?'minlength="8"':''?>>
<button type="button" aria-label="Tampilkan <?=h(mb_strtolower($label))?>" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3l18 18"/></svg></button>
</span></label>
<?php } ?>
<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Profil Saya | Sisa Kulkas</title>
<link rel="icon" href="../assets/logo-sisa-kulkas.png">
<link rel="stylesheet" href="../assets/css/profile.css">
<script defer src="../services/session.js"></script>
<script defer src="../services/profile.js"></script>
</head>
<body data-user="<?=(int)$me['id']?>" data-confirm-logout>
<header><a class="brand" href="recipes.html"><img src="../../public/images/72619e8f-eb41-4385-a17c-1d376648737d.png" alt="Sisa Kulkas"></a>
<a href="recipes.html"><svg viewBox="0 0 24 24"><path d="m10 5-7 7 7 7M3 12h18"/></svg>Kembali ke resep</a></header>
<main>
<div class="garden" aria-hidden="true">
<svg viewBox="0 0 1100 200" preserveAspectRatio="xMidYMid slice">
<defs>
 <g id="leaf"><path d="M0 0Q-74-69-9-154Q44-71 0 0ZM0 0Q-14-71-9-136M-7-38L-30-69M-9-62L11-89M-10-87L-25-108"/></g>
 <g id="herb"><path d="M0 0Q-32-95 16-180"/><use href="#leaf" transform="translate(-6 -33) rotate(-60) scale(.64)"/><use href="#leaf" transform="translate(-5 -52) rotate(55) scale(.7)"/><use href="#leaf" transform="translate(-6 -94) rotate(-36) scale(.58)"/><use href="#leaf" transform="translate(6 -147) rotate(16) scale(.56)"/></g>
 <g id="tomato"><path d="M0-48C-93-88-100 48-18 65Q6 72 14 66C98 56 92-83 0-48ZM0-48Q-8-73 8-88M-3-47Q-29-58-49-43L-18-40-35-13-3-33 25-12 16-37 46-42Q21-56-3-47ZM-53-17Q-64 10-41 31M54 6Q50 28 32 39"/></g>
</defs>
<use href="#herb" transform="translate(25 226) rotate(34) scale(1.35)"/>
<use href="#tomato" transform="translate(275 41) rotate(29) scale(1.16)"/>
<use href="#leaf" transform="translate(478 -20) rotate(214) scale(.85)"/>
<use href="#herb" transform="translate(1095 201) rotate(-19) scale(1.4)"/>
<use href="#tomato" transform="translate(940 181) rotate(-18) scale(1.12)"/>
<g transform="translate(818 53) rotate(49)"><path d="M-44 25C-54-18 43-20 44 23Q47 68 4 224Q0 233-5 224Q-48 82-44 25ZM-42 38h28M-41 54h16M38 75H9M-28 119h25M23 143h-14M-14 183h10"/><use href="#leaf" transform="rotate(-27) scale(.7)"/><use href="#leaf" transform="rotate(8) scale(.88)"/><use href="#leaf" transform="rotate(42) scale(.66)"/></g>
<use class="drift" href="#leaf" transform="translate(588 160) rotate(48) scale(.64)"/>
<use href="#leaf" transform="translate(418 224) rotate(-43) scale(.66)"/>
</svg></div>
<?php function avatar($preview=false){global $me,$photo; ?>
<div class="portrait"><span><?=h(mb_strtoupper(mb_substr($me['name'],0,1)))?></span>
<img <?=$preview?'id="portrait"':''?> alt="Foto profil" <?=$photo?'src="/backend/profile.php"':'hidden'?>>
<?php if(!$preview): ?><button id="avatar-camera" aria-label="Ubah foto profil"><svg viewBox="0 0 24 24"><path d="M3 6h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/></svg></button><?php endif;?></div>
<?php } ?>
<section class="identity">
<?php avatar(); ?>
<div class="bio"><h1><?=h($me['name'])?></h1><p><?=h($me['email'])?></p></div>
<button class="primary" id="edit"><svg viewBox="0 0 24 24"><path d="m4 16 13-13 4 4L8 20l-5 1ZM14 6l4 4"/></svg>Edit Profil</button>
<div class="stats">
<?php if($joined):?><span><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></svg><time datetime="<?=h(substr($joined,0,10))?>"></time></span><?php endif;?>
</div></section>
<nav aria-label="Akun">
<a href="#profil">Profil Saya</a><a href="#pengaturan">Pengaturan Akun</a><a href="#keamanan">Keamanan</a>
</nav>
<div class="layout">
<section id="info"><h2>Informasi pribadi</h2>
<dl><div><dt>Nama lengkap</dt><dd><?=h($me['name'])?></dd></div><div><dt>Email</dt><dd><?=h($me['email'])?></dd></div></dl>
</section>
<section id="settings" hidden><h2>Pengaturan akun</h2>
<div class="row"><p>Nama, foto, dan alamat email</p><button id="manage">Edit Profil</button></div>
<?php if ($me['role']==='admin'): ?><a href="admin.php">Portal Admin</a><?php endif; ?>
<div class="row"><p>Akhiri sesi di perangkat ini</p><a href="/backend/logout.php">Keluar</a></div></section>
<section id="security" hidden>
<h2>Ubah kata sandi</h2>
<form id="password">
<input type="hidden" name="action" value="password">
<?php passwordInput('current','Kata sandi saat ini');passwordInput('password','Kata sandi baru'); ?>
<div class="strength"><meter min="0" max="4" low="2" high="3" optimum="4" value="0" aria-label="Kekuatan kata sandi"></meter><span>Minimal 8 karakter</span></div>
<?php passwordInput('confirm','Konfirmasi kata sandi'); ?>
<div><button class="primary">Ubah kata sandi</button></div><p role="status"></p>
</form>
</section></div>
<dialog id="editor" aria-labelledby="edit-title"><h2 id="edit-title">Edit Profil</h2>
<form enctype="multipart/form-data" id="personal">
<input type="hidden" name="action" value="profile">
<div id="avatar-tools"><?php avatar(true); ?><div><input id="photo" type="file" name="photo" accept="image/jpeg,image/png,image/webp" hidden>
<button type="button" id="pick">Unggah foto</button><button type="button" id="delete-photo">Hapus foto</button>
<input type="hidden" name="remove" value="0"><p>JPG, PNG atau WebP hingga 2 MB</p></div></div>
<label>Nama lengkap<input name="name" value="<?=h($me['name'])?>" autocomplete="name" maxlength="100" required></label>
<label>Email<input type="email" name="email" value="<?=h($me['email'])?>" autocomplete="email" maxlength="100" required></label>
<div id="verify" hidden><?php passwordInput('current','Kata sandi saat ini'); ?></div>
<p role="status"></p><div id="actions"><button class="primary">Simpan perubahan</button><button id="cancel" type="button">Batal</button></div>

</form>
</dialog>
<p id="success" role="status" hidden><svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>Profil berhasil diperbarui.</p>

</main></body></html>
