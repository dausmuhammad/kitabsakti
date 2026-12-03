# kitabsakti

Basis pengetahuan untuk dokumentasi API, arsitektur sistem, dan SOP. Spesifikasi implementasi ada di [blueprint](kitabsakti-blueprint/CODEX_SPEC.md).

## Menjalankan aplikasi

1. Jalankan `npm ci`.
2. Buat database PostgreSQL, salin `.env.example` ke `.env.local`, lalu isi `DATABASE_URL` sesuai konfigurasi PostgreSQL lo.
3. Jalankan `npm run db:migrate` untuk menerapkan skema.
4. Atur `KITABSAKTI_ADMIN_PASSWORD` sebagai variabel lingkungan sementara, lalu jalankan `npm run db:create-admin -- "Nama Admin" admin@example.com`. Hapus variabel kata sandi dari shell setelah admin dibuat.
5. Jalankan `npm run dev` dan buka [aplikasi lokal](http://localhost:3000).

Jalankan `npm run lint` dan `npm run build` untuk memeriksa fondasi aplikasi.

## Menyiapkan ruang pertama

Masuk sebagai admin, buka **Kelola ruang dan pengguna**, lalu pilih **Ruang baru**. Setelah ruang dibuat, buka ruang tersebut untuk menambahkan halaman pertama. Admin juga dapat membuat akun editor, mengubah peran, dan menonaktifkan akun melalui tab **Pengguna**.

## API Catalog

Homepage tersedia di `/`; klik logo untuk kembali. Menu atas berikon mengarah ke
`/documents` (workspace dokumentasi) dan `/api-catalog`. Katalog dikelompokkan menurut
tim BAS, BPS, AHS, AMS, IS, dan ES. Pilih **Tim pemilik** saat membuat atau mengatur
layanan. Katalog berdiri sendiri tanpa hubungan ke ruang dokumentasi; layanan lama tanpa tim masuk
kelompok **Belum ditentukan**. Pengelompokan ini tidak mengubah hak akses layanan.

Buka **API Catalog** dari menu atas. Admin dapat membuat layanan untuk tim pemilik,
mengatur visibilitas internal/publik, dan menghubungkan sumber OpenAPI. Editor dan admin
dapat menambahkan, mengedit, atau menghapus endpoint manual serta menyimpan catatan internal.
Admin dapat menghapus layanan beserta seluruh data katalognya melalui konfirmasi.
Penghapusan bersifat permanen dan tidak memengaruhi API asli. Endpoint OpenAPI tetap
mengikuti sumber dan tidak dapat dihapus manual.
Pembaca publik hanya melihat layanan publik dan tidak menerima catatan tim, URL sumber,
atau kredensial sumber.

Untuk menambahkan data demo ke API Catalog, jalankan
`node --env-file=.env.local scripts/seed-catalog-examples.js`.
Script membuat 4 layanan dengan 15 endpoint dan satu tinjauan konflik contoh di
Identity Service. Snapshot OpenAPI bersifat ilustrasi; URL sumber dan jadwal otomatis
tidak diaktifkan. Layanan contoh yang namanya sudah ada di katalog dilewati,
sehingga menjalankan ulang script tidak menimpa perubahan pengguna.

Untuk sumber OpenAPI, isi `API_CATALOG_ALLOWED_HOSTS` pada `.env.local` dengan hostname
yang dipercaya, dipisahkan koma. Contoh: `api.example.com,api.internal.example.com`.
Hostname dapat cocok persis atau memakai wildcard awalan `*.`, misalnya
`*.apps.ocpclsdev.muf.co.id`. Wildcard mengizinkan subdomain (termasuk subdomain
bertingkat), tetapi tidak domain induknya atau domain mirip dengan akhiran lain.
Wildcard bebas `*` dan wildcard di tengah hostname tidak didukung.
Jaringan privat dapat dipakai jika hostname-nya diizinkan;
loopback, link-local, dan alamat metadata tetap ditolak. Redirect tidak diikuti.
Untuk backend lokal pada mode development, atur origin secara eksplisit, misalnya
`API_CATALOG_ALLOWED_LOCAL_ORIGINS=http://localhost:8100`, lalu restart dev server.
Izin ini hanya berlaku untuk origin dan port yang ditulis, hostname loopback literal,
serta hasil DNS loopback. Izin lokal hanya aktif saat `NODE_ENV=development`.
Untuk worker lokal yang perlu membaca localhost, jalankan worker dengan
`NODE_ENV=development` pada environment prosesnya juga.
Sumber mendukung **Swagger 2.0 dan OpenAPI 3.0/3.1 dalam JSON**, maksimum 2 MB,
dengan referensi lokal `#/...`. Swagger 2.0 dinormalisasi ke OpenAPI 3 untuk katalog,
termasuk body/form-data, response schema, serta security definitions. Snapshot asli
tetap disimpan. Bundel referensi eksternal terlebih dahulu; YAML belum didukung.
Swagger lama yang tidak menyertakan tipe parameter non-body mendapat catatan eksplisit
bahwa converter menggunakan fallback string; perbaiki spesifikasi sumber bila tipe sebenarnya berbeda.

Autentikasi sumber mendukung Bearer token dan header API key. Untuk mengaktifkannya,
atur `API_CATALOG_ENCRYPTION_KEY` dengan 32 byte acak dalam format 64 karakter hex,
misalnya melalui `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
Simpan kunci di pengelolaan secret server. Jangan menggantinya tanpa menyimpan ulang
kredensial sumber. Sumber berautentikasi wajib menggunakan HTTPS.

**Sinkronkan** mengambil spesifikasi dan menampilkan tinjauan perubahan. Admin memilih
**Tetap manual** atau **Ikuti OpenAPI** untuk setiap konflik method + path. Catatan tim
tetap tersimpan; endpoint yang hilang ditandai, bukan dihapus. Tinjauan ditolak bila ada
perubahan katalog setelah pengambilan sumber. Setiap sinkronisasi yang diterapkan
menyimpan salinan spesifikasi sebelumnya dalam riwayat sinkronisasi di database.

Sinkronisasi berkala memerlukan proses worker terpisah:

```sh
npm run catalog:sync
```

Jalankan worker melalui process supervisor bersama aplikasi pada server deployment.
Untuk satu kali pemeriksaan layanan yang sudah jatuh tempo, gunakan
`npm run catalog:sync -- --once` dari penjadwal server. Worker menerapkan perubahan
tanpa konflik; jika ada konflik manual, perubahan menunggu tinjauan admin. Worker
tidak berjalan otomatis hanya dengan menjalankan Next.js atau membuka halaman.

Pemeriksaan parser, perbandingan perubahan, perlindungan URL sumber, dan enkripsi:
`npm run test:catalog`.

Uji integrasi database menggunakan schema sementara yang terisolasi:
`node --env-file=.env.local --test tests/api-catalog.integration.test.js`.
Uji HTTP lokal menggunakan `CATALOG_TEST_BASE_URL=http://localhost:3000` dan
`node --env-file=.env.local --test tests/api-catalog.http.test.js`. Pemeriksaan ini
membuat sesi dan layanan tes sementara, lalu membersihkannya setelah selesai.
