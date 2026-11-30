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
