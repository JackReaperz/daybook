import type { ScriptTone } from './playbooks';
import { getGlobalLanguage } from '../services/game-feel';

export interface QuickObjection {
  id: string;
  chip: string;
  rebuttal: string;
  analyticsTag: string;
}

interface LocalizedObjectionEntry {
  id: string;
  analyticsTag: string;
  en: { chip: string; rebuttal: string };
  bm: { chip: string; rebuttal: string };
  manglish: { chip: string; rebuttal: string };
}

const OBJECTION_DECK: LocalizedObjectionEntry[] = [
  {
    id: 'dah_ada',
    analyticsTag: 'Already have agent / policy',
    en: {
      chip: 'Already have agent',
      rebuttal:
        '"Great that you already have cover. Quick question: does your current certificate replace monthly income if you cannot work for 6 months, or only pay hospital bills?"',
    },
    bm: {
      chip: 'Dah ada ejen / pelan',
      rebuttal:
        '"Bagus tuan/puan dah ada. Satu soalan ringkas: sijil sekarang ganti pendapatan bulanan kalau tak boleh kerja 6 bulan, atau bayar bil hospital sahaja?"',
    },
    manglish: {
      chip: 'Dah ada agent / cover',
      rebuttal:
        '"Good lah already got cover. Quick one je - your current plan replaces monthly income if cannot work 6 months, or pays hospital bill only?"',
    },
  },
  {
    id: 'company_cover',
    analyticsTag: 'Already have agent / policy',
    en: {
      chip: 'Company covers me',
      rebuttal:
        '"Company group cover is great while you are employed. If a critical illness forces a 6-month break or job change, you lose that card right when you become uninsurable. Worth checking a personal backup?"',
    },
    bm: {
      chip: 'Syarikat dah tanggung',
      rebuttal:
        '"Perlindungan syarikat bagus semasa bekerja. Cuma kalau sakit kritikal dan terpaksa berhenti atau tukar kerja, kad syarikat tamat tepat masa dah susah nak mohon baru. Boleh kita semak pelan sandaran?"',
    },
    manglish: {
      chip: 'Company got cover',
      rebuttal:
        '"Company card is nice while working. Problem is if kena serious illness and have to resign or switch job, company card stops right when hard to apply new one. Worth checking a small personal backup?"',
    },
  },
  {
    id: 'tak_masa',
    analyticsTag: 'Too busy / call later',
    en: {
      chip: 'Too busy right now',
      rebuttal:
        '"Totally fair, I know business is packed. We do not need to talk now - would 15 minutes next Tuesday morning or Thursday afternoon work better?"',
    },
    bm: {
      chip: 'Sibuk / telefon lain kali',
      rebuttal:
        '"Faham sangat, jadual memang padat. Kita tak perlu bincang sekarang - 15 minit Selasa pagi atau Khamis petang minggu depan mana lebih sesuai?"',
    },
    manglish: {
      chip: 'Busy lah / call later',
      rebuttal:
        '"Understand, schedule packed. No need talk now - 15 mins next Tuesday morning or Thursday afternoon which one easier?"',
    },
  },
  {
    id: 'hantar_wa',
    analyticsTag: 'Send WhatsApp / brochure',
    en: {
      chip: 'Send WhatsApp first',
      rebuttal:
        '"Happy to send a 1-page summary to your WhatsApp now. So I do not send generic fluff, should I focus on income protection or medical card upgrade?"',
    },
    bm: {
      chip: 'Hantar WhatsApp dulu',
      rebuttal:
        '"Boleh, saya hantar ringkasan 1 muka surat ke WhatsApp sekarang. Supaya tak umum sangat, tuan/puan lebih fokus pada penggantian pendapatan atau kad perubatan?"',
    },
    manglish: {
      chip: 'Send WhatsApp first',
      rebuttal:
        '"Can, I send 1-page summary to your WhatsApp now. So I don\'t spam generic brochure, want me focus on income backup or medical card?"',
    },
  },
  {
    id: 'bajet',
    analyticsTag: 'No budget / expensive',
    en: {
      chip: 'Tight budget / expensive',
      rebuttal:
        '"Cashflow matters. We never start big - we look at what monthly commitment is comfortable (even RM100-150) and protect the biggest risk first."',
    },
    bm: {
      chip: 'Bajet ketat / mahal',
      rebuttal:
        '"Aliran tunai memang penting. Kita tak perlu mula besar - kita ikut bajet selesa (serendah RM100-150) dan lindungi risiko paling utama dahulu."',
    },
    manglish: {
      chip: 'Budget tight / mahal',
      rebuttal:
        '"Cashflow first, totally get it. No need start big - we work around what is comfortable (even RM100-150/mo) and cover the biggest risk first."',
    },
  },
  {
    id: 'tanya_pasangan',
    analyticsTag: 'Need to ask spouse / partner',
    en: {
      chip: 'Ask spouse / partner',
      rebuttal:
        '"Makes total sense to decide together. What is the #1 question your spouse will ask? Let us list it down so you have the exact numbers ready."',
    },
    bm: {
      chip: 'Nak tanya pasangan dulu',
      rebuttal:
        '"Memang wajar bincang bersama pasangan. Agak-agak apa soalan pertama pasangan tuan/puan? Mari kita senaraikan supaya jawapan dan angka siap tersedia."',
    },
    manglish: {
      chip: 'Need ask wife / husband',
      rebuttal:
        '"Confirm must discuss together. What do you think is the #1 question your spouse will ask? Let\'s prep the exact numbers so easy to explain."',
    },
  },
  {
    id: 'muda_sihat',
    analyticsTag: 'Not interested',
    en: {
      chip: 'Still young & healthy',
      rebuttal:
        '"That is actually the exact reason to lock it in now: you buy Takaful with your health, not just money. Rates stay lowest and zero exclusions while healthy."',
    },
    bm: {
      chip: 'Masih muda & sihat',
      rebuttal:
        '"Sebenarnya itulah masa terbaik: Takaful dimohon dengan kesihatan, bukan wang semata-mata. Sumbangan paling rendah dan tiada pengecualian ketika masih sihat."',
    },
    manglish: {
      chip: 'Still young & healthy',
      rebuttal:
        '"Actually that\'s the best time lah: you apply Takaful using health, not just money. Lowest rate now and zero exclusions before anything pops up."',
    },
  },
  {
    id: 'susah_claim',
    analyticsTag: 'Not interested',
    en: {
      chip: 'Hard to claim',
      rebuttal:
        '"Fair skepticism - 90% of claim disputes happen from undisclosed medical history or unclear limits. My job is clean underwriting upfront and walking you through every exclusion in writing."',
    },
    bm: {
      chip: 'Susah nak tuntut (claim)',
      rebuttal:
        '"Wajar rasa ragu - 90% isu tuntutan berpunca daripada sejarah kesihatan tak diisytihar atau had tak jelas. Tugas saya pastikan pengunderaitan bersih dan semua syarat diterangkan awal."',
    },
    manglish: {
      chip: 'Hard to claim lah',
      rebuttal:
        '"Fair point - most claim drama comes from undeclared health history or unclear limits. My job is clean declaration upfront so zero surprises when claiming."',
    },
  },
  {
    id: 'medical_only',
    analyticsTag: 'Already have agent / policy',
    en: {
      chip: 'Got medical card only',
      rebuttal:
        '"Medical card pays the hospital, not your mortgage, staff salary, or groceries while recovering at home. Have you checked how many months your savings last if income pauses?"',
    },
    bm: {
      chip: 'Ada kad perubatan sahaja',
      rebuttal:
        '"Kad perubatan bayar hospital, bukan ansuran rumah, gaji staf, atau belanja keluarga semasa berehat. Berapa bulan simpanan bertahan jika pendapatan terhenti?"',
    },
    manglish: {
      chip: 'Got medical card already',
      rebuttal:
        '"Medical card pays hospital only, doesn\'t pay house loan or shop rent while recovering at home. Ever calculated how many months savings last if income stops?"',
    },
  },
  {
    id: 'gatekeeper',
    analyticsTag: 'Gatekeeper blocked',
    en: {
      chip: 'Boss not in / meeting',
      rebuttal:
        '"No problem at all. Would you mind letting me know the best window to catch them, or the office email so I can send a brief 3-line note first?"',
    },
    bm: {
      chip: 'Bos tiada / bermesyuarat',
      rebuttal:
        '"Tiada masalah. Boleh saya tahu waktu paling sesuai untuk hubungi semula, atau emel pejabat supaya saya boleh hantar nota ringkas dahulu?"',
    },
    manglish: {
      chip: 'Boss not in / meeting',
      rebuttal:
        '"No problem at all. Usually what time is best to catch boss, or can I drop a quick 3-line note to office email first?"',
    },
  },
  {
    id: 'not_interested',
    analyticsTag: 'Not interested',
    en: {
      chip: 'Not interested',
      rebuttal:
        '"Totally fine, I will not push. Out of curiosity before I go - is it because you already reviewed your protection this year, or just bad timing today?"',
    },
    bm: {
      chip: 'Tidak berminat',
      rebuttal:
        '"Tiada masalah, saya tidak memaksa. Cuma nak tahu sebelum saya undur diri - sebab sudah semak perlindungan tahun ini, atau masa kurang sesuai hari ini?"',
    },
    manglish: {
      chip: 'Not interested',
      rebuttal:
        '"No worries, I won\'t push at all. Just curious before I hang up - already sorted your review this year, or just wrong timing today?"',
    },
  },
  {
    id: 'think_about_it',
    analyticsTag: 'Too busy / call later',
    en: {
      chip: 'Let me think about it',
      rebuttal:
        '"Of course. Usually when someone says think about it, it is either the monthly contribution or a detail that is still unclear. Which one is on your mind?"',
    },
    bm: {
      chip: 'Bagi saya fikir dulu',
      rebuttal:
        '"Boleh, tiada masalah. Biasanya bila perlu fikir dulu, sama ada jumlah sumbangan bulanan atau ada bahagian yang belum jelas. Yang mana satu tuan/puan fikirkan?"',
    },
    manglish: {
      chip: 'Let me think first',
      rebuttal:
        '"Sure, no rush. Usually when people say think first, it\'s either the monthly budget or something not super clear yet. Which part are you unsure about?"',
    },
  },
];

export function getLocalizedObjections(lang: ScriptTone = getGlobalLanguage()): QuickObjection[] {
  return OBJECTION_DECK.map((entry) => ({
    id: entry.id,
    analyticsTag: entry.analyticsTag,
    chip: entry[lang]?.chip ?? entry.en.chip,
    rebuttal: entry[lang]?.rebuttal ?? entry.en.rebuttal,
  }));
}

export const QUICK_OBJECTIONS: QuickObjection[] = getLocalizedObjections('bm');
