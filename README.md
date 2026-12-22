# Kiyomi Gummy - 2nd Anniversary

Website statis perayaan 2nd Anniversary Kiyomi Gummy bersama Gummies.

## Struktur Proyek

```text
.
├── dist/           # Aset website statis (HTML, CSS, JS, gambar, audio)
└── vercel.json     # Konfigurasi deployment statis & header keamanan Vercel
```

## Deploy ke Vercel

Proyek ini adalah situs statis murni tanpa proses build maupun database/environment variable tambahan.

### Melalui Vercel Dashboard (Git)

1. Push repositori ini ke GitHub/GitLab/Bitbucket.
2. Buka [Vercel](https://vercel.com), pilih **Add New... → Project**, lalu impor repositori ini.
3. Konfigurasi di `vercel.json` akan otomatis terdeteksi (`outputDirectory: dist`, tanpa build command).
4. Klik **Deploy**.

### Melalui Vercel CLI

1. Pasang Vercel CLI jika belum ada:
   ```bash
   npm i -g vercel
   ```
2. Login dan deploy ke production:
   ```bash
   vercel login
   vercel --prod
   ```
