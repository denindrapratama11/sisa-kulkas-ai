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
      <button data-info="Ketik bahan yang kamu punya di kolom pencarian katalog. Pilih resep yang cocok, lalu buka Lihat Cara Memasak untuk mengikuti langkahnya.">Cara Kerja</button>
      <button data-info="Cari resep berdasarkan bahan, pilih kategori masakan, dan lihat tips pengganti bahan di detail resep.">Fitur</button>
      <button data-info="Sisa Kulkas membantu kamu mengolah bahan yang sudah ada di rumah menjadi masakan Nusantara agar lebih sedikit makanan terbuang.">Tentang Kami</button>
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
  <dialog aria-labelledby="info-title">
    <h2 id="info-title"></h2>
    <p></p>
    <form method="dialog"><button>Tutup</button></form>
  </dialog>
  <script>
    const gallery = document.querySelector('.gallery');
    // Two equal runs keep the halfway point identical to the first frame.
    for (const track of gallery.querySelectorAll('.track')) {
      const copies = Array.from(track.children, photo => photo.cloneNode(true));
      track.append(...copies);
    }
    gallery.classList.add('ready');

    const info = document.querySelector('dialog');
    for (const button of document.querySelectorAll('[data-info]')) {
      button.addEventListener('click', () => {
        info.querySelector('h2').textContent = button.textContent;
        info.querySelector('p').textContent = button.dataset.info;
        info.showModal();
      });
    }
  </script>
</body>
</html>
