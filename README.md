# Mockup XMPE

Aplikasi web untuk membuat mockup kaos 3D yang bisa diputar 360 derajat, dengan ukuran sentimeter. Tanpa server dan tanpa proses build: buka `index.html` atau aktifkan GitHub Pages.

- Kaos 3D: putar, zoom, dan geser desain langsung di permukaannya
- Kaos biasa (O-neck, V-neck) atau berkerah lewat satu tombol, potongan slim, reguler, dan oversize
- Mode ukur dengan penggaris: depan, belakang, lengan kanan, lengan kiri
- Gambar, teks, logo, dan motif bisa digeser, diubah ukurannya, dan diputar
- Ukuran S sampai 3XL yang bisa diedit, plus jumlah pesanan
- Ekspor PDF dan PNG untuk vendor, foto 3D, video putar, gambar datar, dan file cetak 300 dpi

| File | Isi |
| --- | --- |
| `kaos.js` | Bentuk kaos dan tabel ukuran |
| `desain.js` | Posisi bawaan, motif, teks, olah gambar |
| `tiga.js` | Bentuk dan tampilan kaos 3D |
| `ekspor.js` | Peringatan produksi, PNG, PDF |
| `app.js` | Kanvas, panel, penyimpanan |
| `vendor/` | three.js 0.160.0 (lisensi MIT) |

Ukuran bawaan adalah perkiraan rata-rata, bukan standar resmi. Cocokkan dengan size chart vendor.
