export interface Mode {
  id: string;
  name: string;
  text: string;
}

export const MODES: Mode[] = [
  { id: 'ai-uhd', name: 'AI UHD', text: 'Foto kecil yang buram jadi lebih besar dan jelas, sekitar 2x' },
  { id: 'quality-hd', name: 'HD', text: 'Memperbaiki kualitas dan memperbesar 2x' },
  { id: 'super-res', name: 'Super Resolution', text: 'Pilih sendiri ukuran sisi terpanjang hasilnya' },
  { id: 'face-hd', name: 'Wajah HD', text: 'Mempertajam detail wajah' },
  { id: 'portrait-enhance', name: 'Potret', text: 'Untuk foto orang' },
  { id: 'old-photo-restore', name: 'Foto lama', text: 'Memperbaiki foto lawas dan goresan' },
  { id: 'high-blur-restore', name: 'Sangat buram', text: 'Untuk foto yang blurnya parah' },
  { id: 'denoise', name: 'Kurangi noise', text: 'Membersihkan bintik pada foto' },
  { id: 'night-enhance', name: 'Foto malam', text: 'Menerangkan foto gelap' },
  { id: 'color-enhance', name: 'Warna', text: 'Membuat warna lebih hidup' },
  { id: 'anime-repair', name: 'Anime', text: 'Untuk gambar anime dan ilustrasi' },
  { id: 'text-chart-repair', name: 'Teks dan grafik', text: 'Memperjelas tulisan, tabel, dan diagram' }
];

export const GEARS = ['1080p', '2k', '4k', '8k'];
