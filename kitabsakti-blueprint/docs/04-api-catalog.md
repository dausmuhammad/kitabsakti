# API Catalog manual dan OpenAPI

API Catalog tersedia pada `/api-catalog` dan berdiri sendiri dari ruang dokumentasi.
Navigasinya adalah Tim → Layanan → Endpoint. Tim pemilik dipilih saat membuat atau
mengatur layanan: BAS, BPS, AHS, AMS, IS, atau ES. Layanan dapat berisi endpoint manual
serta endpoint dari OpenAPI. Layanan lama tanpa tim tampil di Belum ditentukan.

## Hak akses

- Guest hanya dapat membaca layanan berstatus visibilitas `public`.
- Editor dan admin dapat membaca layanan internal, mengelola endpoint manual, dan
  menyimpan catatan internal per endpoint.
- Admin membuat dan mengatur layanan, kredensial sumber, jadwal, serta meninjau dan
  menerapkan hasil sinkronisasi. Semua aturan ditegakkan pada server.
- Katalog internal mengembalikan 404 bagi guest. Catatan tim dan pengaturan sumber
  tidak dikirim ke guest. Kredensial terenkripsi tidak dikirim ke browser.

## Isi katalog

Kartu layanan menggunakan grid tiga kolom di desktop. Navigasi endpoint dikelompokkan
berdasarkan tag pertama dari spesifikasi, dengan kelompok General sebagai fallback.
Detail menampilkan method, path, asal Manual/OpenAPI, deskripsi, parameter, request
body, response per status, serta autentikasi. Catatan tim tersimpan secara terpisah.
Endpoint manual dapat diedit. Endpoint OpenAPI mengikuti spesifikasi sumber.

Admin dapat menghapus layanan beserta seluruh endpoint, catatan, contoh payload, dan
riwayat sinkronisasinya melalui dialog konfirmasi. Editor dan admin dapat menghapus
endpoint manual. Endpoint OpenAPI tidak dapat dihapus manual; endpoint yang hilang
dari sumber tetap diberi penanda. Penghapusan memakai validasi peran dan revision
di server agar perubahan terbaru tidak terhapus oleh tampilan lama. Penghapusan
hanya memengaruhi data katalog, bukan API asli.

Editor dan admin dapat melengkapi contoh payload JSON manual untuk request dan setiap
kode response endpoint OpenAPI. Contoh disimpan di `api_endpoints.payload_examples`,
terpisah dari definisi sumber, sehingga tetap ada saat sinkronisasi atau endpoint
ditandai hilang. Example Value dan tombol salin memprioritaskan contoh manual.
Kosongkan isian lalu simpan untuk kembali memakai contoh dari sumber/schema.
Contoh ini terlihat oleh pembaca sesuai visibilitas layanan, termasuk guest untuk
layanan publik. Periksa kesesuaiannya kembali setelah schema sumber berubah.

## Sinkronisasi

1. Admin menyimpan URL JSON Swagger 2.0 atau OpenAPI 3.0/3.1 dan autentikasi sumber bila diperlukan.
2. Server mengambil dan memvalidasi spesifikasi, kemudian menyimpan snapshot
   sebagai tinjauan tertunda. Data katalog aktif belum diubah.
3. Perbandingan memakai identitas method + path. Endpoint baru ditambahkan,
   endpoint berubah diperbarui, dan endpoint hilang diberi penanda.
4. Konflik dengan endpoint manual membutuhkan pilihan Tetap manual atau Ikuti
   OpenAPI. Transaksi diterapkan setelah semua konflik memiliki keputusan.
5. Revision layanan mencegah tinjauan lama menimpa perubahan pengguna lain.
6. Catatan tidak ditimpa; snapshot spesifikasi yang diterapkan tetap disimpan.

Worker `npm run catalog:sync` memeriksa jadwal setiap menit. Jadwal yang didukung:
manual, 15 menit, 1 jam, dan 24 jam. Perubahan tanpa konflik diterapkan otomatis.
Konflik menunggu tinjauan admin. Kegagalan pengambilan mempertahankan katalog aktif.
Worker harus dijalankan sebagai proses server terpisah; aplikasi Next.js tidak
menjalankan interval background dalam proses request.

## Penyimpanan dan batasan

Tabel `api_services`, `api_endpoints`, dan `api_sync_runs` dibuat oleh migrasi
`db/api-catalog.sql`. Dokumen BlockNote tetap disimpan melalui tabel dokumentasi lama.
Maksimum spesifikasi sumber adalah 2 MB. Referensi lokal dibaca termasuk schema
rekursif yang dibatasi. Referensi eksternal harus dibundel terlebih dahulu.
Swagger 2.0 dinormalisasi ke OpenAPI 3 untuk menampilkan parameter, body/form-data,
response, dan security definitions. Snapshot sumber asli tetap disimpan untuk
peninjauan dan perbandingan ulang. YAML belum didukung. Katalog tidak menjalankan endpoint API.

URL sumber memerlukan allowlist hostname pada `API_CATALOG_ALLOWED_HOSTS`.
Selain hostname persis, pola `*.domain` menerima subdomain dengan batas label DNS
yang benar, termasuk subdomain bertingkat. Domain induk tidak ikut diizinkan.
Resolusi DNS dipin ke koneksi; redirect, loopback, link-local, dan alamat metadata
ditolak. Autentikasi sumber menggunakan AES-256-GCM dengan kunci server
`API_CATALOG_ENCRYPTION_KEY`. Kredensial hanya dikirim ke sumber HTTPS.

Khusus `NODE_ENV=development`, sumber loopback dapat diizinkan melalui
`API_CATALOG_ALLOWED_LOCAL_ORIGINS` dengan origin tepat, misalnya
`http://localhost:8100`. Hostname harus localhost atau alamat loopback literal,
port harus cocok, dan seluruh hasil DNS harus loopback. Izin ini tidak berlaku
pada production; link-local dan alamat metadata tetap ditolak.
