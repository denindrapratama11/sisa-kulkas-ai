<?php
require_once __DIR__.'/../../backend/security.php';
require_once __DIR__.'/../../backend/profile_storage.php';
$me=requireAccount(false,true);
$statement=$pdo->prepare('SELECT created_at FROM users WHERE id=?');
$statement->execute([$me['id']]);
$joined=$statement->fetchColumn();
$alerts=profileOptions($me['id'],'notifications');
$cooking=profileOptions($me['id'],'cooking');
$phone=profileOptions($me['id'],'contact')['phone']??'';
function popupTitle($title){ ?>
<button type="button" class="back" aria-label="Kembali ke profil">‹</button><h2><?=h($title)?></h2>
<?php }
function saveButtons(){ ?>
<p role="status"></p><div class="form-buttons"><button type="button" class="cancel">Batal</button><button class="primary">Simpan Perubahan</button></div>
<?php }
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
<link rel="stylesheet" href="../assets/css/chef.css">
<script defer src="../services/chef.js"></script>
<script defer src="../services/session.js"></script>
<script defer src="../services/profile.js"></script>
</head>
<body data-user="<?=(int)$me['id']?>" data-confirm-logout>
<button type="button" id="ask-chef" aria-label="Tanya Chef AI" title="Tanya Chef AI"></button>
<header><a aria-label="Kembali ke resep" href="recipes.html"><svg viewBox="0 0 24 24"><path d="m10 5-7 7 7 7M3 12h18"/></svg></a></header>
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
<div class="bio"><h1><?=h($me['name'])?></h1><p><?=h($me['email'])?></p><p>Hobi masak rumahan • Anti food waste</p></div>
</section>
<div class="layout">
<section id="info">
<h2>Pengaturan</h2>
<div class="menu-list">
<a href="#pengaturan"><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M3 21a9 7 0 0 1 18 0Z"/></svg><span>Akun<small>Kelola informasi pribadi dan profilmu</small></span></a>
<a href="#keamanan"><svg viewBox="0 0 24 24"><path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z M12 10v5"/></svg><span>Keamanan<small>Atur kata sandi dan keamanan akun</small></span></a>
<a href="#notifikasi"><svg viewBox="0 0 24 24"><path d="M3 18h18l-3-5V9a6 6 0 0 0-12 0v4ZM10 21h4M12 2v1"/></svg><span>Preferensi Notifikasi<small>Pilih pemberitahuan yang ingin kamu terima</small></span></a>
<a href="#masakan"><svg viewBox="0 0 24 24"><path d="M4 3v6q3 5 6 0V3M7 3v18M19 21V3q-5 2-5 11h5"/></svg><span>Preferensi Masakan<small>Sesuaikan selera dan bahan favoritmu</small></span></a>
</div>
<h2>Bantuan &amp; Informasi</h2>
<div class="menu-list help">
<a href="#faq"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1"/></svg>Pertanyaan umum (FAQ)</a>
<a href="#ketentuan"><svg viewBox="0 0 24 24"><path d="M5 2h10l4 4v16H5ZM14 2v5h5M9 12h6m-6 4h6"/></svg>Ketentuan Pemakaian</a>
<a href="#privasi"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 15v2"/></svg>Kebijakan Privasi</a>
</div>
</section>
</div>
<dialog id="keamanan" class="panel"><?php popupTitle('Keamanan'); ?>
<h3>Ubah kata sandi</h3>

<form id="password">
<input type="hidden" name="action" value="password">
<?php passwordInput('current','Kata sandi saat ini');passwordInput('password','Kata sandi baru'); ?>
<div class="strength"><meter min="0" max="4" low="2" high="3" optimum="4" value="0" aria-label="Kekuatan kata sandi"></meter><span>Minimal 8 karakter</span></div>
<?php passwordInput('confirm','Konfirmasi kata sandi'); ?>
<div><button class="primary">Simpan kata sandi</button></div><p role="status"></p>
</form>
</dialog>
<dialog id="editor" class="panel"><?php popupTitle('Akun'); ?>
<form enctype="multipart/form-data" id="personal">
<input type="hidden" name="action" value="profile">
<div id="avatar-tools"><?php avatar(true); ?><div><input id="photo" type="file" name="photo" accept="image/jpeg,image/png,image/webp" hidden>
<button type="button" id="pick">Unggah foto</button><button type="button" id="delete-photo">Hapus foto</button>
<input type="hidden" name="remove" value="0"><p>JPG, PNG atau WebP hingga 2 MB</p></div></div>
<h3>Informasi Pribadi</h3><label>Nama Lengkap<input name="name" value="<?=h($me['name'])?>" autocomplete="name" maxlength="100" required></label>
<label>Alamat Email<input type="email" name="email" value="<?=h($me['email'])?>" autocomplete="email" maxlength="100" required></label>
<label>Nomor Telepon (opsional)<input type="tel" name="phone" value="<?=h($phone)?>" maxlength="30" autocomplete="tel" placeholder="Masukkan nomor telepon"></label>
<div id="verify" hidden><?php passwordInput('current','Kata sandi saat ini'); ?></div>
<?php saveButtons(); ?>
</form>
<div id="settings"><div class="stats">
<?php if($joined):?><span><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></svg><time datetime="<?=h(substr($joined,0,10))?>"></time></span><?php endif;?>
</div>
<?php if ($me['role']==='admin'): ?><a href="admin.php">Portal Admin</a><?php endif; ?>
<div class="row"><p>Akhiri sesi di perangkat ini</p><a href="/backend/logout.php">Keluar</a></div></div>
</dialog>
<dialog class="panel" id="notifikasi"><?php popupTitle('Preferensi Notifikasi'); ?>
<form><input type="hidden" name="action" value="notifications">
<?php foreach(['Jenis notifikasi'=>['new_recipe'=>['Resep baru','Saat ada resep baru di katalog'],'recommendation'=>['Rekomendasi resep','Ide menu sesuai seleramu'],'reminder'=>['Pengingat memasak','Ingatkan saat waktunya memasak']],'Kirim melalui'=>['app'=>['Aplikasi',''],'email_alert'=>['Email','']]] as $title=>$options): ?>
<h3><?=$title?></h3><div class="switches">
<?php foreach($options as $key=>[$title,$desc]): ?>
<label><span><?=$title?><small><?=$desc?></small></span><input type="checkbox" role="switch" name="<?=$key?>" value="1" <?=!empty($alerts[$key])?'checked':''?>></label>
<?php endforeach; ?></div><?php endforeach; ?>
<small>Pilihan tersimpan di akunmu. Pengiriman notifikasi otomatis belum aktif.</small>
<?php saveButtons(); ?></form></dialog>
<dialog class="panel" id="masakan"><?php popupTitle('Preferensi Masakan'); ?>
<form><input type="hidden" name="action" value="cooking">
<fieldset><legend>Kategori favorit</legend><small>Bisa pilih lebih dari satu</small>
<?php foreach(PROFILE_CATEGORIES as $value): ?>
<label><input type="checkbox" name="categories[]" value="<?=h($value)?>" <?=in_array($value,$cooking['categories']??[],true)?'checked':''?>><?=h($value)?></label>
<?php endforeach; ?></fieldset>
<fieldset><legend>Tingkat kepedasan</legend>
<?php foreach(PROFILE_HEAT as $value): ?>
<label><input type="radio" name="heat" value="<?=$value?>" <?=($cooking['heat']??'')===$value?'checked':''?>><?=$value?></label>
<?php endforeach; ?></fieldset>
<label for="avoid">Bahan yang dihindari</label>
<div class="add-food"><input id="avoid" placeholder="Ketik bahan makanan" maxlength="40"><button type="button" id="add-food" aria-label="Tambah bahan">+</button></div>
<div id="food-tags" data-items="<?=h(json_encode($cooking['avoid']??[]))?>"></div>
<?php saveButtons(); ?></form></dialog>
<dialog class="panel" id="faq"><?php popupTitle('FAQ'); ?><h3>Pertanyaan Umum</h3>
<?php foreach([
'Bagaimana cara memindai bahan?'=>'Buka Unggah Bahan, pilih foto atau gunakan kamera, lalu tekan Scan Bahan. Pastikan setiap bahan terlihat jelas.',
'Bagaimana cara menyimpan resep favorit?'=>'Masuk ke akunmu, lalu tekan ikon hati atau tombol Simpan di detail resep.',
'Apa yang bisa ditanyakan ke Chef AI?'=>'Ceritakan bahan yang kamu punya, minta ide menu, atau tanyakan cara mengganti bahan.',
'Bagaimana cara mengubah porsi resep?'=>'Tekan − atau + di Porsi Saji pada detail resep. Takaran bahan akan ikut berubah.',
'Bagaimana cara mengganti kata sandi?'=>'Buka Keamanan, isi kata sandi saat ini, masukkan kata sandi baru dua kali, lalu simpan.'
] as $q=>$answer): ?><details name="faq"><summary><?=$q?></summary><p><?=$answer?></p></details><?php endforeach; ?>
<button class="primary cancel">Tutup</button></dialog>
<?php foreach(['ketentuan'=>['Ketentuan Pemakaian','Panduan penggunaan',[
'Akun Pengguna'=>'Jaga kerahasiaan kata sandi dan keluar dari akun setelah memakai perangkat bersama.',
'Unggah bahan'=>'Gunakan foto bahan milikmu atau foto yang boleh kamu gunakan.',
'Rekomendasi AI'=>'Hasil pemindaian bisa keliru. Periksa kembali bahan yang terdeteksi sebelum memasak.',
'Keamanan pangan'=>'Periksa kesegaran bahan dan sesuaikan resep dengan kebutuhanmu.']],
'privasi'=>['Kebijakan Privasi','Privasi datamu',[
'Informasi akun'=>'Nama, email, nomor telepon opsional, foto, dan preferensi disimpan untuk profilmu.',
'Foto bahan'=>'Foto yang kamu unggah diproses untuk mengenali bahan makanan.',
'Resep favorit'=>'Daftar favorit terhubung ke akunmu agar bisa kamu buka kembali.',
'Percakapan Chef AI'=>'Pesan dapat diteruskan ke penyedia AI untuk menyusun jawaban. Hindari mengirim data pribadi.']]
] as $id=>[$title,$heading,$rows]): ?>
<dialog class="panel" id="<?=$id?>"><?php popupTitle($title); ?><h3><?=$heading?></h3>
<ol><?php foreach ($rows as $label=>$text): ?><li><strong><?=$label?></strong><p><?=$text?></p></li><?php endforeach;?></ol>
<button class="primary cancel">Tutup</button></dialog>
<?php endforeach; ?>
<p id="success" role="status" hidden><svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>Profil berhasil diperbarui.</p>

</main></body></html>
