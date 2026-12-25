import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="lost">
      <strong>404</strong>
      <h1>Halaman tidak ada</h1>
      <p className="muted">Alamatnya mungkin salah ketik atau halamannya sudah dipindah</p>
      <Link href="/" className="button">Kembali ke Foto</Link>
    </div>
  );
}
