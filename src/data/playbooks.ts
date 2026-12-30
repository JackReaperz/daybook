import type { CategoryKey, ScriptTemplate } from '../types';

export type ScriptTone = 'bm' | 'en' | 'manglish';

export interface PlaybookScripts {
  walkIn: string;
  gatekeeper: string;
  pic: string;
  whatsapp: string;
  ghosting: string;
}

export const DEFAULT_TONE_BY_CATEGORY: Record<CategoryKey, ScriptTone> = {
  clinic: 'bm',
  dental: 'en',
  lawfirm: 'en',
  accounting: 'en',
  pharmacy: 'bm',
  optical: 'manglish',
  property: 'manglish',
  nursery: 'bm',
  vet: 'en',
  gym: 'manglish',
  salon: 'manglish',
  workshop: 'bm',
  restaurant: 'bm',
  retail: 'manglish',
  hardware: 'bm',
  bakery: 'bm',
  printing: 'manglish',
  itshop: 'en',
  furniture: 'manglish',
  logistics: 'manglish',
  laundry: 'bm',
  petshop: 'manglish',
  other: 'manglish',
};

const TONE_LIBRARY: Record<ScriptTone, PlaybookScripts> = {
  bm: {
    walkIn:
      'Assalamualaikum / Selamat pagi. Saya tahu tuan/puan tengah sibuk dan tak jangka ada orang dari [Agency Name] singgah kat [Business Name] hari ni. Saya [Advisor Name] - saya cuma nak 60 saat je untuk serahkan kad risiko bisnes untuk pemilik di [Area]. Kalau tak relevan, tuan cakap je tak perlu, saya terus gerak. Boleh?',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name]. Boleh saya cakap sekejap dengan pemilik atau pengurus [Business Name]? Tak sampai seminit - saya nak semak satu perkara ringkas tentang perlindungan pendapatan pemilik bisnes di [Area].',
    pic:
      'Selamat pagi [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya terus terang - ramai pemilik bisnes di [Area] ada kad perubatan, tapi bila terpaksa cuti sakit 3 bulan, sewa dan gaji staf tetap jalan manakala income berhenti. Saya nak 15 minit minggu ni untuk semak jurang tu. Selasa atau Khamis lagi sesuai?',
    whatsapp:
      'Salam [Nama],\n\nTerima kasih sebab luangkan masa tadi. Seperti yang saya sebut, kad perubatan bayar bil hospital, tapi tak bayar kos tetap [Business Name] kalau tuan/puan terpaksa berehat panjang.\n\nSaya ada ringkasan 1 muka surat macam mana pemilik bisnes di [Area] susun income replacement. Boleh saya hantar di sini?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
    ghosting:
      'Salam [Nama], adakah tuan/puan dah batalkan niat nak kemas kini perlindungan pendapatan dan bisnes [Business Name] tahun ni?',
  },
  en: {
    walkIn:
      "Good morning. I know you weren't expecting someone from [Agency Name] to walk into [Business Name] today, and you're probably swamped. I'm [Advisor Name] - I only need 60 seconds to leave a brief on key-person income protection for owners in [Area]. If it isn't relevant, tell me straight and I'll leave you to it. Fair enough?",
    gatekeeper:
      "Good morning, I'm [Advisor Name] from [Agency Name]. May I speak briefly with the principal or managing partner at [Business Name]? It's a 60-second inquiry regarding key-person and income protection.",
    pic:
      "Good morning [Name]. [Advisor Name] from [Agency Name]. I'll be direct - most principals in [Area] insure their hospital bills, yet carry RM0 coverage for the monthly overhead and lost billings if they're out for 6 months. Can we take 15 minutes this week to stress-test your current gap?",
    whatsapp:
      "Hi [Name],\n\n[Advisor Name] here from [Agency Name]. Quick point from our chat: a medical card pays the hospital, not [Business Name]'s fixed overhead or your personal income during a 6-month recovery.\n\nI have a 1-page breakdown built for principals in [Area]. Want me to drop it here?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]",
    ghosting:
      'Hi [Name], have you given up on sorting out the income and key-person protection for [Business Name] this year?',
  },
  manglish: {
    walkIn:
      'Hi, sorry kacau sekejap! Saya tahu mesti fikir "alamak ejen datang masa tengah busy". Saya [Advisor Name] dari [Agency Name] - bagi saya 1 minit je nak drop satu info ringkas untuk owner kat [Area]. Kalau tak rasa perlu, cakap je terus terang, saya tak push langsung. Okay?',
    gatekeeper:
      'Hi! Saya [Advisor Name]. Ada tak boss atau manager [Business Name]? Sekejap je dalam 1 minit, janji tak kacau lama.',
    pic:
      'Hi [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya nak tanya satu soalan jujur je - kalau [Nama] kena warded 2 bulan, kos sewa dengan gaji staff kat [Business Name] tetap jalan kan? Saya ada satu cara simple nak cover income masa tak boleh kerja. 15 minit je minggu ni, bila free?',
    whatsapp:
      'Hi [Nama]!\n\n[Advisor Name] di sini dari [Agency Name]. Thanks sebab layan tadi. Ramai owner kat [Area] ada medical card, tapi tak perasan medical card bayar hospital je - bukan gaji sendiri atau kos kedai kalau cuti sakit lama.\n\nNak saya share ringkasan 1 page dulu kat sini?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
    ghosting:
      'Hi [Nama], just checking - dah putus asa nak settlekan backup income untuk [Business Name] tahun ni ke, atau tengah busy gila sekarang?',
  },
};

const INDUSTRY_HOOKS: Partial<Record<CategoryKey, Record<ScriptTone, string>>> = {
  clinic: {
    bm: 'kad perubatan bayar bil hospital, tapi tak bayar sewa klinik, gaji staf, dan pendapatan doktor bila terpaksa cuti 3 bulan',
    en: 'a medical card pays the hospital, not your clinic rent, staff payroll, or lost consultations during a 3-month recovery',
    manglish: 'medical card bayar bil hospital je, tapi sewa klinik dengan gaji staff tetap jalan kalau doktor kena rest 3 bulan',
  },
  dental: {
    bm: 'kalau tangan atau pergelangan cedera 3 bulan dan tak dapat rawat pesakit, ansuran kerusi dental dan kos klinik tetap jalan',
    en: 'if a hand or wrist injury keeps you out of the chair for 3 months, equipment loans and clinic overhead never pause',
    manglish: 'kalau tangan cedera 3 bulan tak boleh buat patient, loan equipment dental dengan sewa klinik still kena bayar tiap bulan',
  },
  lawfirm: {
    bm: 'pendapatan firma bergantung terus pada jam kerja partner utama - kalau bercuti panjang kerana sakit kritikal, aliran tunai terjejas terus',
    en: 'firm revenue tracks the managing partner\'s billable hours - a 6-month medical absence hits both cashflow and client retention',
    manglish: 'revenue firm bergantung pada billable hours partner - kalau kena rest 6 bulan, cashflow terus drop teruk',
  },
  pharmacy: {
    bm: 'tanpa ahli farmasi berdaftar bertugas, operasi dispensing tak boleh jalan mengikut undang-undang manakala kos tetap terus berjalan',
    en: 'without a registered pharmacist on duty, dispensing legally stops while rent and inventory commitments keep running',
    manglish: 'kalau pharmacist tak dapat kerja, dispensing tak boleh jalan ikut undang-undang tapi sewa dan gaji tetap jalan',
  },
  restaurant: {
    bm: 'dalam bisnes F&B, bila owner masuk wad 2 minggu, margin nipis dan gaji staf boleh habiskan simpanan tunai dengan cepat',
    en: 'in F&B, a 2-week hospital stay leaves thin margins exposed while staff payroll and rent keep draining cash',
    manglish: 'bisnes F&B ni kalau owner warded 2 minggu je, gaji staff dengan sewa kedai tetap kena bayar macam biasa',
  },
};

export function getDefaultTone(category: CategoryKey): ScriptTone {
  return DEFAULT_TONE_BY_CATEGORY[category] ?? 'manglish';
}

export function getPlaybookScripts(
  tone: ScriptTone,
  customTemplate?: ScriptTemplate,
  useCustomOverrides = false,
  category?: CategoryKey,
): PlaybookScripts {
  const base = { ...TONE_LIBRARY[tone] };
  const hook = category ? INDUSTRY_HOOKS[category]?.[tone] : undefined;
  if (hook) {
    base.pic =
      tone === 'en'
        ? `Good morning [Name]. [Advisor Name] from [Agency Name]. I'll be direct - ${hook}. Can we take 15 minutes this week to stress-test your current gap?`
        : tone === 'bm'
          ? `Selamat pagi [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya terus terang - ${hook}. Boleh kita ambil 15 minit minggu ni untuk semak jurang perlindungan ni?`
          : `Hi [Nama]! Saya [Advisor Name] dari [Agency Name]. Nak tanya jujur je - ${hook}. Boleh kita sembang 15 minit minggu ni untuk check backup plan?`;
  }

  if (!useCustomOverrides || !customTemplate) {
    return base;
  }
  return {
    walkIn: base.walkIn,
    gatekeeper: customTemplate.gatekeeper.trim() || base.gatekeeper,
    pic: customTemplate.pic.trim() || base.pic,
    whatsapp: customTemplate.whatsapp.trim() || base.whatsapp,
    ghosting: base.ghosting,
  };
}
