<p align="center">
  <img src="public/images/72619e8f-eb41-4385-a17c-1d376648737d.png" width="260" alt="Logo Sisa Kulkas">
</p>

# Sisa Kulkas AI

**Dari foto bahan di dapur ke pilihan masakan Indonesia.** Unggah foto, koreksi bahan yang dikenali, lalu lihat resep yang paling sesuai. Chef SikulKas membantu menjelaskan langkah memasak, menyesuaikan takaran, dan mencari pengganti bahan.

![PHP 8.0+](docs/preview/php.svg) ![Python 3.11+](docs/preview/python.svg) ![FastAPI](docs/preview/fastapi.svg) ![MySQL](docs/preview/mysql.svg) ![Ultralytics YOLO](docs/preview/yolo.svg)

[Pratinjau](#pratinjau) · [Instalasi](#instalasi-lokal) · [Pengujian](#pengujian) · [Roadmap](#roadmap)

## Mengapa Sisa Kulkas?

Sering kali kita membeli bahan baru karena belum tahu cara mengolah sisa sayur, telur, atau lauk di rumah. Bahan yang terlupakan akhirnya terbuang. Sisa Kulkas bertujuan membantu pengguna merencanakan masakan dari persediaan yang ada dan mengenali bahan yang masih perlu dibeli.

## Fitur utama

- **Katalog resep Indonesia.** Cari berdasarkan judul atau bahan, saring menurut kategori, lalu lihat takaran, porsi, tips, dan langkah memasak. Snapshot ini berisi 142 resep. Sebagian foto masih memakai ilustrasi sementara.
- **Pemindai bahan.** Ambil foto dengan kamera atau pilih gambar. Periksa label dan kotak deteksi sebelum meminta rekomendasi. Bahan juga bisa ditambahkan atau dihapus secara manual.
- **Chef SikulKas.** Tanyakan menu berdasarkan stok, batas waktu, atau jumlah porsi. Jawaban yang bersumber langsung dari katalog diberi label.
- **Akun dan favorit.** Favorit tersimpan di akun masing-masing. Jika tamu memilih resep untuk disimpan, aplikasi membuka formulir masuk dan melanjutkan penyimpanan setelah login.
- **Portal Admin.** Administrator mengelola resep dan pengguna serta memantau status layanan AI. Server memeriksa peran pengguna saat mengakses fungsi admin.

## Pratinjau

### Halaman awal

![Galeri makanan dan tombol Coba Sekarang](docs/preview/beranda.png)

### Katalog dalam mode tamu

![Pencarian, pemindai bahan, resep populer, dan filter kategori](docs/preview/katalog.png)

## Teknologi

| Bagian | Teknologi dan tanggung jawab |
| --- | --- |
| Antarmuka | HTML, CSS, JavaScript, Fetch API |
| Server web | PHP native, PDO, sesi, CSRF, cURL |
| Penyimpanan | MySQL untuk akun, favorit, dan katalog. SQLite untuk pembatasan permintaan serta pemulihan akun |
| Layanan AI | Python, FastAPI, Uvicorn, HTTPX, Pillow, Ultralytics YOLO |
| Pengujian | Python unittest, FastAPI TestClient, Playwright dan Chrome |

## Arsitektur

```mermaid
flowchart TD
    Web["Antarmuka web"] -->|Fetch| PHP["PHP dan sesi"]
    PHP --> DB[("MySQL")]
    PHP --> State[("SQLite privat")]
    PHP -->|HTTP lokal| AI["FastAPI"]
    AI --> Scan["YOLO"]
    AI --> Chef["Chef SikulKas"]
    AI --> CLI["Pembaca katalog PHP CLI"]
    CLI --> DB
    CLI -.-> JSON["Cadangan recipes.json"]
    PHP -.-> JSON
    Chef --> Provider["Gemini, Groq atau model lokal"]
```

### Deteksi bahan

1. Pengguna masuk dan mengirim foto melalui `backend/scan_api.php`. Batas unggahan 10 MB dan 25 megapiksel untuk JPEG, PNG, atau WebP.
2. FastAPI menyesuaikan orientasi gambar. YOLO menjalankan inferensi pada ukuran 640 dan 960.
3. Layanan menggabungkan label yang setara dan mempertahankan prediksi kuat atau yang mendapat dukungan dari kedua ukuran. Antarmuka menyaring lagi menurut pengaturan kepekaan.
4. Tag bahan pada resep digunakan untuk menghitung kecocokan. Persentase kecocokan mengukur cakupan tag resep, bukan akurasi model. Periksa kembali hasil deteksi sebelum memasak.

### Chef AI

PHP memeriksa sesi, token CSRF, dan batas permintaan sebelum meneruskan pesan ke FastAPI. Layanan menggunakan stok dan hingga enam pesan riwayat. Pertanyaan terstruktur tertentu dapat dijawab langsung dari katalog atau kamus substitusi. Untuk percakapan bebas, layanan menyertakan resep relevan dalam konteks model dan mengirim jawaban secara bertahap.

Gemini diprioritaskan jika dikonfigurasi. Groq dapat mengambil alih saat terjadi gangguan sementara sebelum jawaban mulai terkirim. Mode lokal Windows memerlukan runtime terpisah. Tanpa penyedia yang aktif, percakapan bebas dapat menampilkan pesan layanan tidak tersedia.

## Struktur folder

```text
frontend/    Tampilan, komponen, aset, dan JavaScript
backend/     API PHP, autentikasi, validasi, dan katalog cadangan
ai_service/  Deteksi, rekomendasi, dan percakapan
database/    Skema MySQL dan pembaca katalog untuk PHP CLI
public/      Gambar dan ilustrasi resep
docs/        Dokumentasi dan pratinjau publik
tests/       Pengujian terisolasi
index.php    Halaman awal
router.php   Pembatas rute server pengembangan
```

## Instalasi lokal

Contoh berikut menggunakan **PowerShell**. Mulai dari direktori utama salinan proyek. Gunakan database baru dan akun pengembangan tersendiri.

### 1. Persyaratan sistem

- PHP 8.0 atau lebih baru dengan PDO MySQL, PDO SQLite, cURL, mbstring dan fileinfo. Aktifkan `proc_open` untuk pemrosesan foto profil.
- MySQL dengan dukungan kolom JSON dan InnoDB serta klien `mysql`.
- Python 3.11 atau lebih baru yang kompatibel dengan PyTorch. Gunakan lingkungan virtual.
- Chrome untuk pengujian browser. Kamera memerlukan localhost atau HTTPS dan izin pengguna.

Pastikan `php`, `python`, dan `mysql` tersedia di PATH. Jalankan layanan MySQL terlebih dahulu.

```powershell
php -v
php -m
python --version
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r ai_service/requirements.txt
```

### 2. Konfigurasi lingkungan

Salin contoh hanya jika file lokal belum ada. Isi kunci penyedia yang ingin digunakan di `.env`. Jangan menyimpan kunci di JavaScript atau Git.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

**PHP tidak membaca file .env secara otomatis.** Atur variabel proses di kedua terminal PHP dan FastAPI agar pembaca katalog PHP CLI memakai database yang sama. Nama lama seperti `DB_HOST`, `DB_USERNAME`, `DB_DATABASE` dan `DB_PASSWORD` tidak digunakan oleh `backend/db.php`.

```powershell
$env:APP_ENV = "development"
$env:SK_DB_HOST = "127.0.0.1"
$env:SK_DB_NAME = "sisa_kulkas"
$env:SK_DB_USER = Read-Host "Pengguna MySQL aplikasi"
$env:SK_DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Kata sandi MySQL" -AsSecureString)).Password
$env:SK_AI_PORT = "8001"
$env:SK_CATALOG_PHP = (Get-Command php).Source
$env:SK_PYTHON = (Get-Command python).Source
```

| Variabel | Penggunaan |
| --- | --- |
| `SK_DB_HOST`, `SK_DB_NAME`, `SK_DB_USER`, `SK_DB_PASSWORD` | Koneksi PDO. Gunakan port bawaan MySQL. Aplikasi tidak membaca `DB_PORT` atau `SK_DB_PORT`. |
| `APP_ENV` | Mode `production` mensyaratkan HTTPS, akun database selain root dan kata sandi. |
| `SK_AI_PORT`, `SK_CATALOG_PHP`, `SK_PYTHON` | Port FastAPI, lokasi PHP CLI, dan Python untuk foto profil. |
| `SK_STATE_DIR`, `SK_PROFILE_DIR` | Direktori privat yang dapat ditulisi PHP untuk data keamanan dan foto pengguna. Simpan di luar area publik. |
| `SK_RESET_ORIGIN` | Alamat asal untuk tautan pemulihan akun. Pengiriman email memerlukan konfigurasi server. |
| `GEMINI_API_KEY`, `GROQ_API_KEY` | Opsional. Koneksi ke layanan eksternal dapat menggunakan kuota atau menimbulkan biaya. |
| `GEMINI_MODEL`, `GROQ_MODEL` | Opsional. Nilai kosong memakai default kode. Periksa ketersediaan model di akun penyedia. |

Untuk empat variabel AI terakhir, urutan prioritasnya adalah lingkungan proses, `.env` di root, lalu `backend/.env`. Nilai kosong pada sumber yang lebih dahulu dibaca dapat menutupi nilai berikutnya. Mulai ulang FastAPI setelah mengubah konfigurasi.

### 3. Siapkan MySQL

Masuk ke klien MySQL dari root proyek menggunakan akun yang berwenang membuat database dan tabel.

```powershell
mysql -h $env:SK_DB_HOST -u $env:SK_DB_USER -p
```

Untuk **instalasi baru** dengan nama database bawaan, jalankan perintah berikut di klien MySQL. Jika database sudah ada, hentikan langkah ini dan periksa isinya dahulu.

```sql
CREATE DATABASE sisa_kulkas CHARACTER SET utf8mb4;
USE sisa_kulkas;
SOURCE database/schema/schema.sql
CREATE TABLE recipe_catalog (
    id TINYINT PRIMARY KEY,
    payload JSON NOT NULL
) ENGINE=InnoDB;
EXIT
```

Skema dasar membuat tabel `users` dan `favorites`. Katalog disimpan sebagai satu larik JSON pada baris `id = 1`. Skrip `database/migrate_catalog.php` ditujukan untuk ID demo lama. Untuk snapshot ini, gunakan perintah PowerShell berikut satu kali pada tabel kosong. Perintah memvalidasi katalog dan memakai INSERT tanpa menimpa baris yang sudah ada.

```powershell
@'
<?php
require 'backend/db.php';
require 'backend/catalog.php';
$json = file_get_contents('backend/recipes.json');
$recipes = validateCatalog($json);
if ((int)$pdo->query('SELECT COUNT(*) FROM recipe_catalog')->fetchColumn() !== 0) {
    throw new RuntimeException('Katalog sudah berisi data.');
}
$pdo->prepare('INSERT INTO recipe_catalog (id, payload) VALUES (1, ?)')->execute([$json]);
echo count($recipes), " resep dimuat", PHP_EOL;
'@ | php
```

### 4. Jalankan situs

Dari root proyek di terminal pertama, gunakan router untuk membatasi akses ke file privat.

```powershell
php -d upload_max_filesize=10M -d post_max_size=12M -S 127.0.0.1:8184 router.php
```

Buka [halaman awal](http://127.0.0.1:8184/) atau [kumpulan resep](http://127.0.0.1:8184/frontend/views/recipes.html). Daftar melalui antarmuka. Registrasi publik menghasilkan akun pengguna biasa. Situs tidak menyediakan kredensial admin bawaan.

### 5. Sediakan model YOLO

Bobot tidak disertakan di Git. Gunakan bobot tepercaya yang dilatih untuk kelas bahan makanan proyek. Simpan dengan nama `ai_service/models/best_50epoch.pt`. Layanan juga memeriksa `best_50epoch.pt` di root sebagai lokasi cadangan. Bobot umum YOLO memiliki daftar kelas berbeda.

### 6. Jalankan FastAPI

Di terminal kedua, mulai dari root proyek. Jalankan kembali blok konfigurasi variabel proses pada langkah 2 setelah mengaktifkan lingkungan virtual.

```powershell
.\.venv\Scripts\Activate.ps1
# Jalankan blok konfigurasi pada langkah 2 di sini.
Set-Location ai_service
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```

Periksa [status AI](http://127.0.0.1:8001/health). Pemindai memerlukan `model_loaded` bernilai `true`. Periksa log jika pembaca katalog beralih ke JSON cadangan. Untuk mode lokal Windows, gunakan `python run_local.py` sebagai pengganti Uvicorn hanya jika runtime dan bobot yang sesuai dengan checksum skrip sudah tersedia di `ai_service/scratch/chef-local/` dan kunci cloud kosong.

## Pengujian

Dari root proyek dengan lingkungan virtual aktif, jalankan pengujian berikut. Tes browser memerlukan Google Chrome terpasang. Pengujian autentikasi dan CRUD menggunakan salinan sementara. Respons penyedia eksternal disimulasikan dalam tes Chef.

```powershell
python -m pip install playwright
python -B -m unittest discover -s tests
python -B tests/auth_flow.py
python -B tests/auth_browser.py
python -B tests/catalog_browser.py
python -B tests/favorites_browser.py
python -B tests/chef_browser.py
```

Untuk pemeriksaan manual, bandingkan judul resep pada MySQL dengan [respons API](http://127.0.0.1:8184/backend/recipes_api.php) dan kartu di Home. Uji deteksi menggunakan foto baru. Periksa label serta bahan yang terlewat. Lihat [panduan rilis](docs/kesiapan-rilis.md) sebelum menyediakan akses publik.

## Roadmap

- Evaluasi deteksi per kelas menggunakan foto dapur dengan pencahayaan dan latar beragam.
- Lengkapi foto resep dan verifikasi sumber informasi gizi.
- Tingkatkan relevansi pencarian dan konteks percakapan Chef.
- Uji alur autentikasi dan kamera pada lebih banyak perangkat.

## Kontributor

- **denindraa** — penulis commit yang tercatat pada cabang utama proyek asal.

