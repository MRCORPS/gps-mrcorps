# GPS Jalan - Live Tracker

Aplikasi GPS berjalan gratis berbasis PWA. Bisa dibuka dari browser HP, lalu dipasang ke layar utama seperti aplikasi.

## Fitur
- Ambil posisi GPS saat ini.
- Live tracking dengan `watchPosition`.
- Peta OpenStreetMap via Leaflet.
- Akurasi, kecepatan, jarak rute, dan koordinat realtime.
- Simpan titik penting.
- Export rute ke GPX dan JSON.
- Import JSON untuk membuka rute lama.
- Share lokasi ke Google Maps.
- Data lokasi disimpan lokal di perangkat, bukan server.

## Bahan yang dibutuhkan
1. HP Android/iPhone dengan GPS aktif.
2. Browser Chrome/Edge/Safari terbaru.
3. Internet untuk menampilkan peta.
4. Hosting HTTPS gratis agar GPS browser aktif di HP, contoh GitHub Pages, Netlify, Vercel, atau Cloudflare Pages.
5. File aplikasi ini: `index.html`, `style.css`, `app.js`, `manifest.json`, `sw.js`, dan folder `icons`.

## Cara pakai cepat
1. Upload semua file ke hosting HTTPS gratis.
2. Buka link aplikasi di HP.
3. Izinkan akses lokasi.
4. Klik **Ambil Posisi** untuk cek titik sekarang.
5. Klik **Mulai GPS** untuk mulai melacak rute berjalan.
6. Klik **Stop** saat selesai.
7. Klik **Export GPX** atau **Export JSON** untuk menyimpan hasil rute.

## Install di Android
1. Buka URL aplikasi dari Chrome.
2. Klik menu titik tiga.
3. Pilih **Add to Home screen** atau **Install app**.
4. Buka aplikasi dari ikon di layar utama.

## Install di iPhone
1. Buka URL aplikasi dari Safari.
2. Tap tombol **Share**.
3. Pilih **Add to Home Screen**.
4. Buka aplikasi dari ikon di layar utama.

## Catatan penting
- GPS browser umumnya perlu HTTPS, kecuali saat dibuka dari `localhost` untuk testing.
- Peta membutuhkan internet karena memakai tile OpenStreetMap.
- Jangan memakai tile OpenStreetMap untuk penggunaan massal/berat tanpa mengikuti kebijakan tile OSM.
- Gunakan hanya untuk perangkat sendiri atau atas izin pemilik perangkat.
