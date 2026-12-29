export interface QuickObjection {
  id: string;
  chip: string;
  rebuttal: string;
}

export const QUICK_OBJECTIONS: QuickObjection[] = [
  {
    id: 'dah_ada',
    chip: '"Dah ada coverage"',
    rebuttal:
      '"Bagus tuan/puan dah ada. Boleh saya tanya satu soalan je - plan sekarang tu replace income bulanan kalau tak boleh kerja 6 bulan, atau cuma hospitalisation?"',
  },
  {
    id: 'tak_masa',
    chip: '"Tak ada masa"',
    rebuttal:
      '"Faham sangat, memang sebab bisnes sibuk saya tak nak kacau lama. Kita bukan buat sekarang - bagi saya 15 minit minggu depan, pagi atau petang lagi senang?"',
  },
  {
    id: 'hantar_wa',
    chip: '"Hantar WhatsApp dulu"',
    rebuttal:
      '"Boleh, saya hantar ringkasan 1 muka surat terus ke WhatsApp ni. Supaya tak generic, nak saya fokus pada income replacement atau perlindungan bisnes/key-person?"',
  },
  {
    id: 'bajet',
    chip: '"Bajet ketat / mahal"',
    rebuttal:
      '"Saya faham cashflow bisnes penting. Kita tak perlu ambil besar - kita tengok dulu berapa kos tetap sebulan dan susun ikut kemampuan, boleh mula fleksibel."',
  },
];
