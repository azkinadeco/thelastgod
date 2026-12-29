// Tempo cerita: selama sebuah kalimat tampil, jam adegan melambat secukupnya supaya kalimat itu sempat dibaca. Kamera dan kejadian ikut karena memakai jam yang sama.
let v = 1;
export const baca = (s) => 1.0 + String(s).replace(/^[A-Z][^:]{1,22}: /, '').length * .054; // detik nyaman untuk membaca satu kalimat
export const pelan = (l, a, b, s) => { v = l ? Math.max(.24, Math.min(1, (b - a) / baca(s))) : 1; };
export const laju = () => { const x = v; v = 1; return x; }; // dipakai sekali per bingkai oleh jam adegan
export const intip = () => v;
