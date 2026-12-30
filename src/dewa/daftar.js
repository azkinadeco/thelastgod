// Bab para dewa yang sudah jadi, berurutan. Menambah satu baris di sini otomatis menggeser nomor bab sesudahnya, menu, kartu judul, dan sambungan cerita.
export const DEWA = [
  { n: 11, kunci: 'poseidon', judul: 'Laut yang Terbelah', menu: 'Empat puluh kapal, satu nyanyian, dan Poseidon', kartu: 'Zero kembali dari jurang dan mulai memburu para dewa. Yang pertama Poseidon, dewa yang dulu merantai Sirenna. Hari ini Sirenna membelah laut untuknya.' },
  { n: 12, kunci: 'thor', judul: 'Tiga Ratus Tahun Hujan', menu: 'Desa yang belum pernah melihat matahari, dan Thor', kartu: 'Laut sudah diam. Di utara ada fyord yang hujannya tidak pernah berhenti, dan Dewa Guntur yang tiap musim dingin meminta satu penantang.' },
  { n: 13, kunci: 'demeter', judul: 'Ladang yang Selalu Kenyang', menu: 'Roti hangat yang dulu ditolak Halvard, dan Demeter', kartu: 'Hujan sudah berhenti di mana-mana, tetapi ada satu ladang yang masih emas. Dulu Halvard melarang Zero kecil lewat sini, dan tidak pernah mau bilang kenapa.' },
];
export const nomor = (n) => n === 9 ? 1 : n < 7 ? n + 1 : n > 10 ? 8 + DEWA.findIndex((d) => d.n === n) : n + 1 + DEWA.length; // ?bab=N -> nomor bab dalam cerita
export const berikut = (n) => { const d = DEWA[DEWA.findIndex((q) => q.n === n) + 1]; return d ? ['Lanjut: ' + d.judul, './?bab=' + d.n] : ['Lanjut: Perang Langit', './?bab=7']; }; // n = 0: dewa pertama
