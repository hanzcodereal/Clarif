<p align="center">
  <img src="public/logo.svg" alt="Logo Clarif" width="120">
</p>

<h1 align="center">Clarif</h1>

<p align="center">Perjelas dan perbesar foto lewat mesin Wink (Meitu), dengan tampilan bergaya iOS.</p>

## Fitur

- 12 mode foto: AI UHD, HD, Super Resolution (1080p, 2K, 4K, 8K), Wajah HD, Potret, Foto lama, Sangat buram, Kurangi noise, Foto malam, Warna, Anime, Teks dan grafik
- Pembanding sebelum dan sesudah dengan zoom sampai 800%, cubit, ketuk dua kali, geser, dan layar penuh
- Opsi pakai ukuran asli
- Halaman Developer dan halaman 404
- Mode terang dan gelap mengikuti perangkat
- Tanpa akun, email sementara, atau captcha

## Pilih mode

| Mode | Kapan dipakai |
|---|---|
| AI UHD | Foto buram dan kecil yang mau dibuat lebih besar dan jelas, hasilnya sekitar 2x |
| HD | Hanya memperbaiki kualitas tanpa target ukuran |
| Super Resolution | Butuh ukuran sisi terpanjang tertentu |

## Alur kerja

1. Browser menyiapkan foto menjadi JPEG, maksimal 4 MB dan sisi terpanjang 4096 px.
2. `POST /api/upscale` mengunggah foto ke penyimpanan Meitu lalu mengirim tugas.
3. Browser menanyakan `GET /api/status` setiap 4 detik, maksimal 15 menit.
4. Hasil diambil lewat `GET /api/image`, lalu bisa diunduh.

Karena tugas dan pengecekan dipisah, proses lama tidak terbentur batas waktu fungsi Vercel.

## Struktur

```
app/            halaman dan API (upscale, status, image)
components/     navigasi dan pembanding
lib/wink/       mesin Wink (client, upload, gid, enhance)
lib/            daftar mode, helper browser, daftar domain hasil
public/         logo, font, foto developer
```

## Menjalankan

```bash
npm install
npm run dev
```

Deploy: push ke GitHub, import di Vercel, lalu deploy. Tidak perlu variabel lingkungan.

## Catatan

- Mesin ini memakai API tidak resmi dan bisa berhenti bekerja kapan saja.
- Foto yang diproses tersimpan di penyimpanan Meitu.
- Proyek ini tidak berafiliasi dengan Meitu atau Wink.

## Developer

**Hanz Dev Official**

- Telegram: https://t.me/hanzdevoffc
- Dukung dengan kopi: https://saweria.co/hanzreally

## Kredit

Mesin di `lib/wink` diambil dari wink-cli dan wink-ai (MIT). Teks lisensinya ada di [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Panduan desain unslop dibuat oleh Damir Sokolovsky (CC BY 4.0).
