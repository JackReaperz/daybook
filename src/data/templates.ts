import type { AdvisorSettings, Lead, ScriptTemplate } from '../types';

export const DEFAULT_TEMPLATES: ScriptTemplate[] = [
  {
    key: 'clinic',
    name: 'Clinic / Medical',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name]. Boleh saya cakap sekejap dengan doktor atau pengurus klinik [Business Name]? Tak lama, dalam 1 minit je - saya nak semak satu perkara ringkas tentang perlindungan pendapatan untuk pemilik klinik.',
    pic:
      'Selamat pagi [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya perasan [Business Name] dah lama beroperasi di [Area] - respect tu. Saya ada satu perbualan ringkas 15 minit tentang macam mana ramai doktor klinik swasta sekarang protect income dan kos operasi kalau tak dapat bertugas. Boleh kita set appointment minggu ni?',
    whatsapp:
      'Salam [Nama],\n\nTerima kasih tadi sebab luangkan masa. Seperti yang saya sebut, saya ada sediakan ringkasan 1 muka surat tentang cara doktor klinik swasta protect pendapatan dan kos operasi klinik.\n\nBoleh saya hantar dulu untuk rujukan? Kalau sesuai, baru kita set 15 minit - tiada paksaan langsung.\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
  {
    key: 'dental',
    name: 'Dental Clinic',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name] dari [Agency Name]. Boleh saya bercakap dengan Dr. atau clinic manager [Business Name] sekejap? Saya nak tanya satu soalan ringkas tentang income protection untuk dentist.',
    pic:
      "Good morning Dr. [Name]. I'm [Advisor Name] from [Agency Name]. I'll be straight - I work with dental clinic owners in [Area] on income protection. If a hand injury or illness keeps you out of the chair for 3 months, clinic rent and staff costs don't stop. Could we take 15 minutes this week to review your gap?",
    whatsapp:
      "Hi Dr. [Name],\n\n[Advisor Name] here from [Agency Name]. As mentioned, I've prepared a short 1-page brief on income protection designed for dental clinic owners - covering the exact risk of being unable to practice.\n\nMay I send it over for a quick look? No pressure at all.\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]",
  },
  {
    key: 'lawfirm',
    name: 'Law Firm',
    gatekeeper:
      "Good morning. I'm [Advisor Name] from [Agency Name]. May I speak briefly with one of the managing partners at [Business Name]? It's a quick 60-second inquiry regarding key-person and income protection for legal principals.",
    pic:
      "Good morning [Name]. [Advisor Name] from [Agency Name]. You draft risk protection for your clients every week - I'd like 15 minutes to share the exact key-person and income structure most managing partners in [Area] wish they had sorted earlier. Would Tuesday or Thursday afternoon work?",
    whatsapp:
      "Hi [Name],\n\n[Advisor Name] from [Agency Name]. Quick follow-up - I've put together a concise summary on income and key-person protection structures for law firm principals.\n\nHappy to share it here so you can review at your own pace before we speak.\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]",
  },
  {
    key: 'accounting',
    name: 'Accounting Firm',
    gatekeeper:
      "Good morning, this is [Advisor Name] from [Agency Name]. Could I speak with the principal or managing partner at [Business Name] for a minute? It's about personal income and business continuity planning.",
    pic:
      "Good morning [Name]. [Advisor Name] from [Agency Name]. You run the numbers for SME clients all year, so I won't give you a sales pitch - I just want 15 minutes to compare your current income replacement structure against peak tax-season risk. Open to a quick coffee or Zoom this week?",
    whatsapp:
      "Hi [Name],\n\n[Advisor Name] from [Agency Name]. Thanks for taking my call earlier. Since you know numbers well, I've prepared a clean breakdown of Shariah-compliant income replacement and savings structures for practice owners.\n\nCan I send the PDF over?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]",
  },
  {
    key: 'pharmacy',
    name: 'Pharmacy',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name] dari [Agency Name]. Boleh saya bercakap dengan ahli farmasi atau pengurus [Business Name] sekejap? Tak sampai seminit.',
    pic:
      "Good morning [Name]. [Advisor Name] from [Agency Name]. Because a pharmacy legally relies on a registered pharmacist, a 2-month medical leave hits both personal income and store operations. I have a 15-minute briefing built for pharmacy owners in [Area]. When is a quieter hour this week?",
    whatsapp:
      "Salam / Hi [Name],\n\n[Advisor Name] here from [Agency Name]. Following up on our quick chat - I have a 1-page summary on how independent pharmacy owners protect their dispensing income and family cashflow.\n\nMay I share it here?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]",
  },
  {
    key: 'salon',
    name: 'Salon / Beauty',
    gatekeeper:
      'Hi! Saya [Advisor Name]. Ada tak tuan punya atau pengurus [Business Name]? Sekejap je dalam seminit, janji tak ganggu lama.',
    pic:
      'Hi [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya nak tanya satu soalan jujur - kalau tuan/puan jatuh sakit sebulan, siapa jaga kedai dan macam mana belanja family? Saya ada cara simple untuk pastikan dua-dua covered. 15 minit je. Boleh kita jumpa minggu ni?',
    whatsapp:
      'Hi [Nama]!\n\n[Advisor Name] di sini dari [Agency Name]. Thanks sebab layan saya tadi. Saya ada sediakan info ringkas tentang macam mana owner salon dan beauty business boleh protect pendapatan dan keluarga walaupun terpaksa cuti sakit.\n\nBoleh saya share di sini?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
  {
    key: 'restaurant',
    name: 'Restaurant / F&B',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name]. Boleh saya bercakap dengan tuan punya atau pengurus [Business Name]? Ada satu minit je sebelum waktu peak.',
    pic:
      'Selamat pagi [Nama]! [Advisor Name] dari [Agency Name]. Saya nak tanya satu benda je - kalau tuan/puan kena warded 2 minggu, kedai masih boleh jalan macam biasa tak? Kebanyakan owner F&B yang saya jumpa, kos sewa dan gaji tetap jalan. Saya ada solution ringkas untuk tu. 15 minit minggu ni?',
    whatsapp:
      'Salam [Nama],\n\n[Advisor Name] di sini dari [Agency Name]. Seperti yang saya sebut tadi, bila operasi bisnes F&B bergantung pada tuan/puan, risiko kos tetap sangat tinggi kalau jatuh sakit. Saya ada ringkasan pendek pasal perlindungan ni.\n\nBoleh saya hantar dulu?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
  {
    key: 'retail',
    name: 'Retail / Boutique',
    gatekeeper:
      'Hi, saya [Advisor Name] dari [Agency Name]. Boleh saya bercakap dengan owner atau pengurus [Business Name] sekejap?',
    pic:
      'Hi [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya perasan [Business Name] aktif di [Area]. Ramai owner bisnes retail ada insurans kedai tapi belum protect pendapatan sendiri kalau terpaksa berehat panjang. Boleh kita sembang 15 minit minggu ni?',
    whatsapp:
      'Salam / Hi [Nama],\n\n[Advisor Name] dari [Agency Name]. Terima kasih sebab luangkan masa tadi. Saya ada ringkasan pendek tentang cara owner bisnes retail asingkan perlindungan pendapatan dan simpanan keluarga.\n\nBoleh saya kongsikan di sini?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
  {
    key: 'other',
    name: 'General Business',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name] dari [Agency Name]. Boleh saya bercakap dengan tuan punya atau pengurus [Business Name]? Sekejap je.',
    pic:
      'Selamat pagi [Nama]! Saya [Advisor Name] dari [Agency Name]. Satu soalan ringkas - kalau tuan/puan tak boleh bekerja 3 bulan, macam mana aliran tunai bisnes dan keluarga? Saya ada perbualan pendek 15 minit yang ramai business owner di [Area] rasa sangat membantu. Boleh kita set masa minggu ni?',
    whatsapp:
      'Salam [Nama],\n\n[Advisor Name] di sini dari [Agency Name]. Seperti yang saya sebut tadi, saya ada maklumat ringkas tentang perlindungan pendapatan untuk pemilik bisnes.\n\nBoleh saya hantar dulu untuk bacaan santai?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
];

export function renderScriptTemplate(
  rawTemplate: string,
  lead: Pick<Lead, 'businessName' | 'picName' | 'area'>,
  settings: Pick<AdvisorSettings, 'advisorName' | 'advisorPhone' | 'agencyName'>,
): string {
  const rawPic = lead.picName.trim();
  const picBm = rawPic || 'Tuan/Puan';
  const picEn = rawPic || 'there';
  const bizDisplay = lead.businessName.trim() || 'bisnes anda';
  const advisorDisplay = settings.advisorName.trim() || '[Advisor Name]';
  const agencyDisplay = settings.agencyName.trim() || 'Great Eastern Takaful';
  const phoneDisplay = settings.advisorPhone.trim() || '[Your number]';

  const rendered = rawTemplate
    .replaceAll('Dr. [Name]', rawPic ? (rawPic.toLowerCase().startsWith('dr') ? rawPic : `Dr. ${rawPic}`) : 'Doctor')
    .replaceAll('Dr. [Nama]', rawPic ? (rawPic.toLowerCase().startsWith('dr') ? rawPic : `Dr. ${rawPic}`) : 'Doktor')
    .replaceAll('[Nama]', picBm)
    .replaceAll('[Name]', picEn)
    .replaceAll('[Nama Klinik]', bizDisplay)
    .replaceAll('[Business Name]', bizDisplay)
    .replaceAll('[Area]', lead.area.trim() || 'Malaysia')
    .replaceAll('[Advisor Name]', advisorDisplay)
    .replaceAll('[Agency Name]', agencyDisplay)
    .replaceAll('[Your number]', phoneDisplay);

  return rendered.replace(/\bDr\.\s+Dr\.?\s+/gi, 'Dr. ');
}
