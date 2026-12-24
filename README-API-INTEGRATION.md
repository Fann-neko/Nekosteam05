# NekoSteam + Otakudesu API

Folder `otakudesu-api-main` adalah backend API yang dibundel dari arsip API yang diberikan.
Frontend memanggil API melalui `api-client.js` dengan base URL default relatif (`/api`), jadi
ketika frontend dan API di-deploy dalam satu proyek Vercel, konfigurasi URL dilakukan otomatis.

## Endpoint
- `GET /api/home`
- `GET /api/search/:query`
- `GET /api/anime/:endpoint`
- `GET /api/episode/:endpoint`

## Menjalankan lokal
1. Instal Node.js versi LTS.
2. Dari folder ini jalankan `npm install`.
3. Jalankan `npm start`.
4. Buka website melalui server static yang menyajikan folder ini dan proxy `/api/*` ke Express
   pada port 3000, atau deploy seluruh folder ke Vercel.

Untuk frontend yang di-host terpisah, atur base URL sekali di browser:
`localStorage.setItem('nekosteam_api_base', 'https://ALAMAT-API-ANDA')`.
Base URL jangan diakhiri slash.

## Deploy Vercel
Import folder root `nekosteam` sebagai project. Root `api/` menyediakan fungsi serverless
yang meneruskan request ke Express API di `otakudesu-api-main/`.

## Catatan
- API ini tidak resmi dan mengambil data dari Otakudesu. Ketersediaan data mengikuti situs sumber.
- Streaming bergantung pada link embed yang diberikan situs sumber dan dapat berubah/tidak aktif.
- Firebase untuk login, profil, komentar, dan progres tetap memakai konfigurasi Firebase proyek awal.
