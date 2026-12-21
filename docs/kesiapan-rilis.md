# Kesiapan rilis Sisa Kulkas

## Sebelum membuka akses publik

1. Cadangkan MySQL, foto pengguna dan konfigurasi di luar direktori publik. Coba pulihkan ke lingkungan uji. Simpan versi aplikasi sebelumnya untuk pemulihan.
2. Gunakan HTTPS dan Apache 2.4 dengan rewrite dan aturan .htaccess aktif. Pada server lain terapkan pembatasan rute setara router.php. Pastikan permintaan ke /.env, /backend/recipes.json, /database/read_catalog.php, /docs/ dan berkas model ditolak. Matikan display_errors.
3. Atur variabel proses PHP web dan PHP CLI yang dipanggil Python. Gunakan APP_ENV=production, SK_DB_HOST, SK_DB_NAME, SK_DB_USER khusus aplikasi dan SK_DB_PASSWORD. Siapkan tabel sebelum rilis. Pastikan PDO MySQL, PDO SQLite, cURL dan fileinfo tersedia. Atur SK_STATE_DIR ke direktori privat persisten yang bisa ditulis PHP. Batas unggahan PHP minimal 10 MB dan post_max_size lebih besar.
4. Jalankan FastAPI hanya di loopback. Dari ai_service gunakan python -m uvicorn main:app --host 127.0.0.1 --port 8001. Samakan SK_AI_PORT di PHP. Atur SK_CATALOG_PHP ke PHP CLI bila perlu. Periksa /health, model_loaded dan log fallback JSON. Pastikan katalog terbaca dari MySQL.
5. Untuk percakapan bebas, konfigurasi provider di proses AI. Simpan kunci di pengelola rahasia server. Alternatif Windows dengan runtime dan bobot lokal yang sesuai menggunakan python run_local.py sebagai pengganti perintah uvicorn. Uji mutu bahasa Indonesia, pertanyaan lanjutan dan batas biaya sebelum membuka akses. Jawaban referensi katalog tidak menguji provider.
6. Uji login, pemulihan akun, akses Admin, favorit, detail, scan foto dan chat dari perangkat seluler serta desktop. Periksa pembatasan permintaan dan streaming di balik proxy. Jika gagal, hentikan publikasi dan pulihkan versi aplikasi sebelumnya. Jangan menimpa data pengguna baru.

## Regresi lokal

Jalankan dari root dengan Chrome dan Playwright untuk tes browser. Tes memakai salinan terisolasi dan simulasi provider eksternal.

```powershell
python -B -m unittest discover -s tests
python -B tests/auth_flow.py
python -B tests/auth_browser.py
python -B tests/catalog_browser.py
python -B tests/chef_browser.py
```
