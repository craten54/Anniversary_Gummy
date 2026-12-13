# Kiyomi Gummy di Vercel

1. Di proyek Vercel, buat secret Production bernama `DASHBOARD_PASSWORD` dengan kata sandi acak unik 24–128 karakter.
2. Hubungkan **Upstash Redis** dari Vercel Marketplace ke proyek. Integrasi bisa memakai pasangan `KV_REST_API_URL` dan `KV_REST_API_TOKEN`, atau `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN`. Gunakan token yang memiliki izin menulis.
3. Deploy ulang Production. Buka `/admin` dan masuk sebagai `admin`.
4. Edit konten, pilih **Lihat pratinjau** bila perlu, lalu klik **Terbitkan ke situs**. Pengunjung mendapat perubahan setelah memuat ulang halaman. Untuk media, masukkan URL publik atau path aset yang sudah diunggah ke `dist`.

Dashboard menolak akses jika kata sandi belum dikonfigurasi. Ketika Redis belum terhubung, album tetap menampilkan konten bawaan dan dashboard menyediakan simpan draf serta ekspor HTML. Perubahan online disimpan sebagai satu revisi atomik. Jika dua admin mengedit versi yang sama, perubahan pertama diterima dan perubahan kedua harus ditinjau ulang sebelum diterbitkan.
