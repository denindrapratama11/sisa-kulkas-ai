# Panduan pengisian resep

[Template JSON](template-resep.json) memakai resep ID 1 sebagai contoh. Takaran dan tips adalah usulan editorial. Slug sudah terpakai sehingga penambahan contoh apa adanya akan ditolak.

1. Untuk resep baru, gunakan `action: add` tanpa ID. Ganti judul, slug unik, foto lokal dan isi contoh dengan data resep yang sudah ditinjau. Untuk mengedit, gunakan `action: save` dan ID yang ada. Kirim objek lengkap ke `/backend/admin_api.php` melalui sesi admin dan token CSRF. Portal Admin mengirim format yang setara.
2. Isi durasi dalam menit dan porsi dengan bilangan bulat positif. Gunakan lima kelompok bahan seperti pada template. Kelompok yang kosong memakai `[]`. Isi minimal satu bahan utama, langkah dan tag. Backend membentuk `main_ingredients` serta `seasonings` dari kelompok tersebut. Tag berisi nama bahan yang dicocokkan pemindai, tanpa takaran.
3. Dalam JSON, masukkan jumlah positif seperti `0.25` dan `0.5` sebagai angka. Gunakan `null` untuk takaran atau satuan yang belum diketahui. Kolom catatan boleh dihilangkan. Di Admin tulis satu bahan per baris, misalnya `garam | 0.25 | sdt | halus`. Hindari karakter pemisah `|` dalam teks.
4. Tulis alternatif di Admin seperti `kangkung | bayam, sawi hijau`. Gunakan satu baris per bahan, langkah atau tips. Daftar alternatif kosong memakai saran lama jika tersedia.
5. Isi energi dalam kkal bulat dan protein dalam gram dengan akhiran `g` hanya jika diketahui. Catat dasar pengukuran sesuai rujukan dan isi sumber yang dapat ditelusuri. Biarkan nilai yang belum tersedia `null`. Jangan menyimpulkan nilai per porsi dari angka lama. Saat menyunting, pertahankan angka lama sampai ada verifikasi.
