import type { AdvisorSettings, Lead, ScriptTemplate } from '../types';

export const DEFAULT_TEMPLATES: ScriptTemplate[] = [
  {
    key: 'clinic',
    name: 'Clinic / Medical',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name]. Boleh saya cakap dengan doktor atau pengurus klinik? Tak lama - saya nak tanya satu dua benda tentang perlindungan untuk doktor dan kakitangan.',
    pic:
      'Selamat pagi, [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya perasan klinik [Nama Klinik] dah lama beroperasi di area ni - respect tu. Saya ada satu perbualan pendek dalam 15 minit tentang cara ramai doktor kat KL sekarang protect income dan bisnes mereka. Boleh kita set appointment minggu ni?',
    whatsapp:
      'Salam [Nama],\n\nTerima kasih tadi sebab luangkan masa. Seperti yang saya sebut, saya ada sediakan ringkasan pendek tentang cara doktor-doktor lain protect pendapatan dan operasi bisnes mereka.\n\nBoleh saya hantar? Dan kalau berminat, kita boleh jumpa sekejap - tak ada obligation langsung.\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
  {
    key: 'dental',
    name: 'Dental Clinic',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name]. Boleh saya bercakap dengan Dr. atau pengurus klinik? Sekejap je.',
    pic:
      "Good morning Dr. [Name]. I'm [Advisor Name] from [Agency Name]. I'll be straight - I work with dental professionals specifically on income protection. If your hands were out of action for 3 months, your clinic costs don't stop. I have a 15-minute conversation that addresses exactly that. When works this week?",
    whatsapp:
      "Hi Dr. [Name],\n\n[Advisor Name] here from [Agency Name]. As mentioned, I've prepared a brief on income protection specific to dental professionals - it addresses the exact risk of being unable to practice.\n\nMay I send it over? No pressure.\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]",
  },
  {
    key: 'lawfirm',
    name: 'Law Firm',
    gatekeeper:
      "Good morning. I'm [Advisor Name] from [Agency Name]. May I speak with one of the partners briefly - just a quick question about professional protection.",
    pic:
      "Good morning [Name]. [Advisor Name] from [Agency Name]. You draft protection structures for your clients daily - I'd like 15 minutes to show you what most KL partners wish they'd sorted for themselves. When are you free this week?",
    whatsapp:
      "Hi [Name],\n\n[Advisor Name] from [Agency Name]. Quick follow-up - I've prepared a brief on income and key-person protection structures for legal principals. Worth a look before our call.\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]",
  },
  {
    key: 'salon',
    name: 'Salon / Beauty',
    gatekeeper:
      'Hi! Saya [Advisor Name]. Ada tak tuan punya atau pengurus kedai? Sekejap je, janji.',
    pic:
      'Hi [Nama]! Saya [Advisor Name] dari [Agency Name]. Saya ada satu soalan je - kalau tuan/puan jatuh sakit sebulan, siapa jaga kedai dan siapa jaga family? Saya ada cara untuk pastikan dua-dua covered. 15 minit je. Boleh kita jumpa minggu ni?',
    whatsapp:
      'Hi [Nama]!\n\n[Advisor Name] di sini. Thanks sebab layan saya tadi. Saya ada sediakan sedikit info tentang macam mana business owner dalam beauty industry boleh protect diri, pendapatan dan keluarga mereka.\n\nBoleh saya share?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
  {
    key: 'restaurant',
    name: 'Restaurant / F&B',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name]. Boleh jumpa dengan tuan punya atau pengurus? Ada satu minit?',
    pic:
      'Selamat pagi [Nama]! [Advisor Name] dari [Agency Name]. Saya nak tanya satu benda je - kalau tuan/puan kena warded 2 minggu, bisnes ni boleh operate tak? Kebanyakan F&B owner yang saya jumpa, jawapannya tak boleh. Saya ada solution untuk tu. 15 minit je minggu ni?',
    whatsapp:
      'Salam [Nama],\n\n[Advisor Name] di sini. Seperti yang saya sebut, kalau operasi bisnes bergantung 100% pada tuan/puan, itu adalah risiko besar yang ramai tak perasan. Saya ada ringkasan pendek pasal ni.\n\nBoleh saya hantar?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
  {
    key: 'other',
    name: 'General Business',
    gatekeeper:
      'Selamat pagi, saya [Advisor Name] dari [Agency Name]. Boleh saya bercakap dengan tuan punya atau pengurus? Sekejap je.',
    pic:
      'Selamat pagi [Nama]! Saya [Advisor Name] dari [Agency Name]. Satu soalan je - kalau tuan/puan tak boleh kerja 3 bulan, bisnes dan keluarga macam mana? Saya ada perbualan pendek yang ramai business owner rasa berguna. 15 minit je. Boleh kita jumpa minggu ni?',
    whatsapp:
      'Salam [Nama],\n\n[Advisor Name] di sini dari [Agency Name]. Seperti yang saya sebut, saya ada maklumat ringkas tentang perlindungan untuk business owner. Boleh saya hantar dulu?\n\n[Advisor Name] | [Agency Name]\nTel: [Your number]',
  },
];

export function renderScriptTemplate(
  rawTemplate: string,
  lead: Pick<Lead, 'businessName' | 'picName' | 'area'>,
  settings: Pick<AdvisorSettings, 'advisorName' | 'advisorPhone' | 'agencyName'>,
): string {
  const picDisplay = lead.picName.trim() || 'Tuan/Puan';
  const bizDisplay = lead.businessName.trim() || 'bisnes anda';
  const advisorDisplay = settings.advisorName.trim() || '[Advisor Name]';
  const agencyDisplay = settings.agencyName.trim() || 'Great Eastern Takaful';
  const phoneDisplay = settings.advisorPhone.trim() || '[Your number]';

  return rawTemplate
    .replaceAll('[Nama]', picDisplay)
    .replaceAll('[Name]', picDisplay)
    .replaceAll('[Nama Klinik]', bizDisplay)
    .replaceAll('[Business Name]', bizDisplay)
    .replaceAll('[Area]', lead.area.trim() || 'Malaysia')
    .replaceAll('[Advisor Name]', advisorDisplay)
    .replaceAll('[Agency Name]', agencyDisplay)
    .replaceAll('[Your number]', phoneDisplay);
}
