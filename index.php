<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sisa Kulkas — Temukan Resep dari Bahan di Kulkasmu</title>
  <link rel="icon" href="frontend/assets/logo-sisa-kulkas.png">
  <link rel="preload" href="frontend/assets/masakan.jpg" as="image">
  <link rel="preload" href="frontend/assets/fredoka-bold.ttf" as="font" crossorigin>
  <link rel="stylesheet" href="frontend/assets/css/landing.css">
</head>
<body id="beranda">
  <header>
    <a class="brand" href="#beranda">
      <img src="public/images/72619e8f-eb41-4385-a17c-1d376648737d.png" alt="Sisa Kulkas" width="2172" height="724">
    </a>
    <nav aria-label="Navigasi utama">
      <a href="frontend/views/recipes.html">Beranda</a>
      <a href="#cara" data-info="cara">Cara Kerja</a>
      <a href="#fitur" data-info="fitur">Fitur</a>
      <a href="#tentang" data-info="tentang">Tentang Kami</a>
    </nav>
  </header>
  <main>
    <div class="garden" aria-hidden="true">
      <svg class="tomato" viewBox="0 0 100 100">
        <path d="M43 27C12 17 1 56 19 76Q34 93 52 87C83 95 104 42 76 29Q65 23 54 27M49 28Q47 16 55 8M48 29Q36 18 24 23L41 31L30 43L49 35L62 46L58 32L79 29Q66 22 53 28M27 46Q21 53 24 62M58 81Q72 77 77 66"/>
      </svg>
      <svg class="chilli" viewBox="0 0 100 100">
        <path d="M67 23C43 19 52 68 9 83Q3 87 13 87C66 85 103 33 67 23ZM53 31L64 30L69 39L75 35L81 43M69 23Q73 8 91 10L90 15Q76 15 75 27M57 40Q54 53 47 60"/>
      </svg>
      <svg class="carrot" viewBox="0 0 100 100">
        <path d="M49 33C38 39 14 82 11 90Q10 95 17 92C33 86 64 65 71 55C84 38 62 22 49 33ZM62 30C55 4 69 0 67 26C81 -6 92 3 73 27C103 9 101 28 76 33C100 33 89 46 74 40M44 39L54 48M33 55L39 60M55 69L49 63M23 74L28 78"/>
      </svg>
      <svg class="onion" viewBox="0 0 100 100">
        <path d="M42 10C45 40 9 32 12 61C15 96 87 94 88 60C89 34 54 40 57 10ZM48 20C48 39 7 58 43 83M54 27C55 40 88 59 57 84M49 42Q41 67 50 84M45 85L40 92M50 86V94M55 85L60 91"/>
      </svg>
      <svg class="herb" viewBox="0 0 100 100">
        <path id="basil" d="M15 86Q35 50 74 26M26 68Q18 21 91 11Q85 85 26 68ZM41 53L43 37M41 53L61 54M57 39L60 27M57 39L72 40"/>
      </svg>
      <svg class="herb second" viewBox="0 0 100 100"><use href="#basil"/></svg>
    </div>
    <h1><span>Bingung</span> <span>Mau</span> <span class="accent">Masak<svg aria-hidden="true" viewBox="0 0 44 31"><path d="M18 29C3 27 2 17 2 9c12 0 19 6 16 20Z"/><path d="M21 27C20 9 31 3 43 1c-1 14-7 24-22 26Z"/></svg></span> <span>Apa</span> <span>Hari Ini?</span></h1>
    <p><span>Cukup pakai bahan yang sudah ada di kulkasmu.</span> <span>Praktis, nggak ribet, dan tetap nikmat buat disantap.</span></p>
    <a class="cta" href="frontend/views/recipes.html">Coba Sekarang!</a>
    <div class="showcase">
      <div class="gallery" aria-hidden="true">
        <div><div class="track"><i class="sate"></i><i class="mie"></i><i class="ayam"></i></div></div>
        <div><div class="track"><i class="nasi"></i><i class="rendang"></i><i class="soto"></i></div></div>
        <div><div class="track"><i class="pangsit"></i><i class="gado"></i><i class="ikan"></i></div></div>
        <div><div class="track"><i class="bubur"></i><i class="tempe"></i><i class="sate"></i></div></div>
        <div><div class="track"><i class="gulai"></i><i class="soto"></i><i class="nasi"></i></div></div>
        <div><div class="track"><i class="ayam"></i><i class="tempe"></i><i class="mie"></i></div></div>
        <div><div class="track"><i class="ikan"></i><i class="local"></i><i class="pangsit"></i></div></div>
      </div>
    </div>
  </main>
  <section id="info" aria-labelledby="info-title" hidden></section>
  <template id="cara">
    <h2 id="info-title" tabindex="-1">Cara Kerja <span>SisaKulkas</span></h2>
    <p>Dari bahan di kulkas jadi masakan dalam tiga langkah.</p>
    <ol class="steps">
      <li><div class="picture scan"></div><strong>Foto bahanmu</strong>Ambil foto atau unggah gambar bahan yang kamu punya.</li>
      <li><div class="picture choose"></div><strong>Pilih Resep</strong>Cek bahan yang terdeteksi, lalu pilih resep yang cocok.</li>
      <li><div class="picture cook"></div><strong>Mulai Memasak</strong>Ikuti takaran dan langkah memasak di resep pilihanmu.</li>
    </ol>
    <a class="cta" href="frontend/views/recipes.html#unggah">Coba Sekarang →</a>
  </template>
  <template id="fitur">
    <h2 id="info-title" tabindex="-1">Fitur <span>SisaKulkas</span></h2>
    <p>Temukan ide masak, simpan resep, dan tanyakan langsung ke Chef AI.</p>
    <div class="feature-links">
      <a href="frontend/views/recipes.html#unggah"><span><strong>Pemindai Bahan</strong>Kenali bahan dari foto dan dapatkan rekomendasi resep.</span><span class="picture scan"></span></a>
      <a href="frontend/views/recipes.html"><span><strong>Kumpulan Resep</strong>Cari resep Nusantara berdasarkan bahan atau kategori.</span><span class="picture choose"></span></a>
      <a href="frontend/views/recipes.html#favorit"><span><strong>Resep Favorit</strong>Simpan resep pilihanmu agar mudah ditemukan lagi.</span><span class="picture favorite"></span></a>
      <a href="frontend/views/recipes.html#chef"><span><strong>Chef AI</strong>Tanya soal cara memasak atau bahan pengganti.</span><span class="picture chef"></span></a>
    </div>
  </template>
  <template id="tentang">
    <div class="about">
      <div class="picture kitchen" role="img" aria-label="Memasak sayuran di dapur"></div>
      <div>
        <h2 id="info-title" tabindex="-1">Masak dari<br><span>yang ada</span></h2>
        <p>Kami membuat SisaKulkas untuk menjawab pertanyaan sederhana.<br>Apa yang bisa dimasak dari bahan yang ada di rumah?</p>
        <p>Lewat pemindai bahan dan resep Nusantara, kami ingin membantumu merencanakan menu, menghemat belanja, dan mengurangi makanan yang terbuang.</p>
        <a class="cta" href="frontend/views/recipes.html">Jelajahi Resep →</a>
      </div>
    </div>
  </template>
  <script>
    const gallery = document.querySelector('.gallery');
    // Two equal runs keep the halfway point identical to the first frame.
    for (const track of gallery.querySelectorAll('.track')) {
      const copies = Array.from(track.children, photo => photo.cloneNode(true));
      track.append(...copies);
    }
    gallery.classList.add('ready');

    const info = document.getElementById('info');
    const links = document.querySelectorAll('[data-info]');
    function showPage() {
      const active = Array.from(links).find(link => link.hash === location.hash);
      for (const link of links) {
        if (link === active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      document.querySelector('main').hidden = !!active;
      info.hidden = !active;
      info.replaceChildren();
      if (active) {
        info.append(document.getElementById(active.dataset.info).content.cloneNode(true));
        info.querySelector('h2').focus({preventScroll:true});
      }
      window.scrollTo({top:0,behavior:'instant'});
    }
    window.addEventListener('hashchange', showPage);
    showPage();
  </script>
</body>
</html>
