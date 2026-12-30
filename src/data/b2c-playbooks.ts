import type { ScriptTone } from './playbooks';

export interface B2CScriptSet {
  faceToFace: string;
  phone: string;
  whatsapp: string;
  ghosting: string;
}

export interface B2CPlaybook {
  key: string;
  name: string;
  angle: string;
  scripts: Record<ScriptTone, B2CScriptSet>;
}

export const B2C_PLAYBOOKS: B2CPlaybook[] = [
  {
    key: 'young_pro',
    name: 'Young Professional',
    angle: 'Lock health insurability early + protect personal income outside employer medical.',
    scripts: {
      bm: {
        faceToFace:
          'Bro/sis [Nama], aku perasan ramai kawan umur 20-an ingat medical card company dah cukup. Tapi bila tukar kerja atau kena sakit masa tengah kerja, plan company tak ikut kita. Kalau aku tunjuk cara lock plan peribadi bajet ringan masa sihat ni, okay ke kita sembang 10 minit?',
        phone:
          'Assalamualaikum [Nama], saya [Advisor Name] dari [Agency Name]. Saya bantu golongan profesional muda susun perlindungan pendapatan dan kad perubatan peribadi sebelum premium naik ikut umur. Ada 2 minit saya share satu info ringkas?',
        whatsapp:
          'Hai [Nama]! Saya [Advisor Name]. Ramai kawan yang baru naik pangkat atau tukar kerja tak sedar medical card company tamat sebaik sahaja berhenti. Kalau nak saya semak jurang perlindungan sedia ada secara percuma (10 minit je), balas "YA" ya.',
        ghosting:
          'Hai [Nama], tak nak ganggu kalau tengah sibuk kerja. Patut saya tutup dulu fail semakan perlindungan [Nama] untuk bulan ni?',
      },
      en: {
        faceToFace:
          'Hey [Nama], most young professionals I meet rely 100% on company medical until they switch jobs or hit a waiting period. Mind if I take 10 minutes over coffee to show you how to lock in a personal backup while you are healthy?',
        phone:
          'Hi [Nama], this is [Advisor Name] with [Agency Name]. I help working professionals set up personal income and medical protection that stays with them even when they change employers. Got 60 seconds?',
        whatsapp:
          'Hi [Nama], [Advisor Name] here. Quick question - if you changed jobs tomorrow, would your medical coverage follow you? Happy to run a free 10-minute coverage gap check whenever you are free.',
        ghosting:
          'Hi [Nama], totally respect your busy week. Have you given up on reviewing your personal coverage for now?',
      },
      manglish: {
        faceToFace:
          'Eh [Nama], honestly ramai kawan kita ingat company medical dah settle semua. Sekali nak tukar kerja atau ada health issue, baru sangkut. Let me share a 10-minute breakdown over teh tarik - no hard sell, just so you know your options.',
        phone:
          'Hey [Nama], [Advisor Name] here from [Agency Name]. Quick one - I help working adults lock in personal Takaful while still young and healthy so they are not stuck relying only on company HR. Free for 2 minutes?',
        whatsapp:
          'Hey [Nama]! [Advisor Name] here. Just checking - do you already have a personal medical + income backup outside your company plan? Can run a quick 10-min check for you if you want, no pressure.',
        ghosting:
          'Hey [Nama], no worries if work is crazy. Should I close your file for now and check back next quarter?',
      },
    },
  },
  {
    key: 'new_parents',
    name: 'New Parents / Family Hibah',
    angle: 'Replace breadwinner income + protect baby medical + instant Hibah liquidity (no Faraid freeze).',
    scripts: {
      bm: {
        faceToFace:
          'Tahniah [Nama] atas cahaya mata baru! Bila dah ada anak kecil ni, perkara paling kritikal bukan sekadar bil hospital, tapi macam mana pasangan nak teruskan bayar rumah dan susu anak kalau ketua keluarga tak dapat bekerja. Boleh saya tunjuk pengiraan Hibah keluarga 10 minit?',
        phone:
          'Assalamualaikum [Nama], saya [Advisor Name] dari [Agency Name]. Saya bantu ibu bapa muda susun dana kecemasan Hibah dan kad perubatan anak supaya aset keluarga tak terbeku kalau berlaku musibah. Boleh kita set 15 minit minggu ni?',
        whatsapp:
          'Salam [Nama], tahniah atas keluarga kecil yang makin membesar! Ramai ibu bapa tak tahu akaun bank dibekukan bila berlaku kematian kecuali ada penamaan Hibah Takaful. Nak saya kongsikan jadual anggaran bajet bulanan mengikut gaji?',
        ghosting:
          'Salam [Nama], saya faham jadual jaga anak kecil memang padat. Adakah [Nama] masih mahu saya simpan slot semakan Hibah keluarga bulan ni, atau kita tangguh dulu?',
      },
      en: {
        faceToFace:
          'Congrats again on the little one, [Nama]. With a new baby, the biggest blind spot is usually not hospital bills - it is how the household runs for 3 years if the main income stops. Can we map out a simple Family Hibah safety net in 10 minutes?',
        phone:
          'Hi [Nama], [Advisor Name] from [Agency Name]. I work with young Malaysian parents to set up instant Hibah income replacement and child medical coverage. Do you have 2 minutes to see how it works?',
        whatsapp:
          'Hi [Nama], congrats on the baby! Quick note: unlike frozen bank accounts, Takaful Hibah pays directly to your spouse without probate delays. Want me to send a quick 1-page family protection estimate?',
        ghosting:
          'Hi [Nama], I know parenting a newborn is non-stop. Should I pause this family review for now until things settle down?',
      },
      manglish: {
        faceToFace:
          'Congrats [Nama]! Now that baby is here, serious question - if anything happens to the main income, how many months can the household run before savings dry up? Let me show you a simple Hibah + baby medical plan in 10 mins.',
        phone:
          'Hi [Nama], [Advisor Name] from [Agency Name]. I help new parents set up Hibah income backup + baby medical card without stretching monthly cashflow. Got 2 minutes?',
        whatsapp:
          'Hey [Nama], congrats on the little one! Most new parents settle the medical card but miss the Hibah income backup. Want a quick RM-per-month estimate so you can compare?',
        ghosting:
          'Hey [Nama], totally get that baby schedule is wild. Should I park this for now and check in after a few months?',
      },
    },
  },
  {
    key: 'homebuyer',
    name: 'Homebuyer (MRTT vs MLTT)',
    angle: 'Bank MRTT protects the bank and shrinks; MLTT/Hibah stays level, covers critical illness, and belongs to the family.',
    scripts: {
      bm: {
        faceToFace:
          'Tahniah beli rumah baru [Nama]! Satu benda bank jarang cerita: MRTT cuma bayar bank dan nilainya makin turun, dan tak cover kalau kita kena sakit kritikal tapi masih hidup. Nak saya tunjuk perbandingan MRTT vs MLTT atas kertas?',
        phone:
          'Assalamualaikum [Nama], saya [Advisor Name] dari [Agency Name]. Saya bantu pemilik rumah baru semak sama ada MRTT bank sudah mencukupi atau perlu gantian MLTT/Hibah yang lebih fleksibel. Boleh sembang 2 minit?',
        whatsapp:
          'Salam [Nama], tahniah dapat kunci rumah baru! Sebelum sign MRTT bank atau lepas pindah masuk, ramai pemilik rumah terkejut bila tahu MRTT tak bantu bayar ansuran kalau kena sakit kritikal. Nak saya kongsikan carta perbandingan ringkas?',
        ghosting:
          'Salam [Nama], sibuk urus renovate rumah ya? Patut saya tutup dulu kiraan MLTT rumah [Nama] buat masa ni?',
      },
      en: {
        faceToFace:
          'Congrats on the new home, [Nama]! Quick heads-up most bankers skip: MRTT only pays the bank on death, shrinks every year, and does not cover critical illness. Want to see a 5-minute side-by-side of MRTT vs MLTT?',
        phone:
          'Hi [Nama], [Advisor Name] from [Agency Name]. I help new Malaysian homeowners compare bank MRTT against portable MLTT and Hibah protection so their family keeps both the house and cashflow. Free for 2 minutes?',
        whatsapp:
          'Hi [Nama], congrats on the new place! Quick tip: bank MRTT protects the loan, not your monthly instalment if critical illness hits. Happy to send a simple 1-page MRTT vs MLTT breakdown if helpful.',
        ghosting:
          'Hi [Nama], hope the house move is going smoothly. Should I close your MRTT vs MLTT comparison file for now?',
      },
      manglish: {
        faceToFace:
          'Congrats on the new house [Nama]! One thing bankers rarely highlight - MRTT only covers the bank and reduces over time, plus zero payout for critical illness. Can I show you a 5-minute comparison against MLTT?',
        phone:
          'Hey [Nama], [Advisor Name] here from [Agency Name]. I help new homeowners check if their bank MRTT has gaps vs MLTT/Hibah. Got 2 minutes to walk through the numbers?',
        whatsapp:
          'Hey [Nama], congrats on the new keys! Quick share - bank MRTT doesnt help pay monthly loan if we get hit by critical illness. Want me to show you a quick MLTT comparison?',
        ghosting:
          'Hey [Nama], must be busy with house keys and reno. Should I close this comparison for now?',
      },
    },
  },
  {
    key: 'corp_topup',
    name: 'Corporate Medical Top-Up',
    angle: 'High-deductible personal medical card to eliminate corporate RM30k-RM50k annual limit risk.',
    scripts: {
      bm: {
        faceToFace:
          '[Nama], tahu tak limit tahunan medical card company selalunya RM30k ke RM50k je? Satu pembedahan jantung atau kanser di hospital swasta KL mudah cecah RM120k. Dengan pelan Deductible, caruman sangat rendah tapi limit terus jadi jutaan ringgit. Nak tengok anggaran?',
        phone:
          'Assalamualaikum [Nama], saya [Advisor Name] dari [Agency Name]. Saya bantu eksekutif korporat naik taraf had kad perubatan syarikat menggunakan pelan deductible rendah kos. Ada 2 minit?',
        whatsapp:
          'Salam [Nama], ramai staf korporat terkejut bila had tahunan syarikat (RM30k-RM50k) habis separuh jalan rawatan. Pelan Top-Up Deductible boleh tutup jurang ni dengan bajet sangat rendah. Nak saya kirakan untuk umur [Nama]?',
        ghosting:
          'Salam [Nama], patut saya simpan dulu jadual pelan Top-Up Deductible ni untuk lain kali?',
      },
      en: {
        faceToFace:
          '[Nama], most corporate medical cards cap out at RM30k-RM50k a year, while one major surgery in a KL private hospital easily crosses RM100k+. A deductible top-up card plugs that gap for a fraction of normal premiums. Worth a 10-minute look?',
        phone:
          'Hi [Nama], [Advisor Name] from [Agency Name]. I help corporate executives add a low-cost deductible medical top-up so they never get caught by company annual caps or retirement cutoffs. Got 2 minutes?',
        whatsapp:
          'Hi [Nama], quick question - do you know your company medical card annual limit? Most cap at RM30k-50k. A personal deductible top-up boosts it to RM1M+ at very low cost. Want a quick quote?',
        ghosting:
          'Hi [Nama], should I close out this medical top-up check for now?',
      },
      manglish: {
        faceToFace:
          'Honestly [Nama], company medical card usually caps at RM30k-50k only. One major ward stay at Gleneagles or Sunway already blows past that. A deductible top-up card is super affordable and stays with you even after you leave. Want to see the numbers?',
        phone:
          'Hey [Nama], [Advisor Name] from [Agency Name]. I help corporate folks add a cheap deductible top-up on top of company medical so there is no annual limit shock. Got 2 minutes?',
        whatsapp:
          'Hey [Nama]! Quick one - if company medical card hits its RM30k-50k cap, a personal deductible top-up covers the rest for very low monthly cost. Want me to send a rough quote?',
        ghosting:
          'Hey [Nama], no rush at all. Should I close this for now?',
      },
    },
  },
  {
    key: 'warm_referral',
    name: 'Warm Friend / Referral',
    angle: 'Low-pressure, relationship-first policy review with zero awkward hard-selling.',
    scripts: {
      bm: {
        faceToFace:
          '[Nama], terima kasih belanja masa jumpa hari ni. Aku tak nak buat suasana jadi awkward - kalau kau selesa, aku cuma nak bantu semak polisi sedia ada kau sama ada dah cukup atau ada benda yang terlebih bayar. Kalau semua dah okay, aku cakap terus terang dah okay.',
        phone:
          'Assalamualaikum [Nama], saya [Advisor Name]. Kawan kita cadangkan saya hubungi [Nama] sebab saya ada bantu dia semak pelan Takaful dia baru-baru ni. Tak ada paksaan - boleh saya belanja kopi 15 minit minggu depan?',
        whatsapp:
          'Salam [Nama]! Saya [Advisor Name], rakan kepada kenalan [Nama]. Saya ada bantu beliau susun semakan polisi Takaful baru-baru ni dan beliau rasa [Nama] mungkin nak semak perlindungan sedia ada juga. Boleh kita sembang santai bila free?',
        ghosting:
          'Salam [Nama], harap semuanya baik-baik saja. Tak perlu risau pasal semakan polisi tu - kalau belum sesuai sekarang, saya tutup dulu ya.',
      },
      en: {
        faceToFace:
          '[Nama], thanks for making time today. Zero awkward pitch - I just want to do an honest check on what you already have so you know if you are overpaying or under-covered. If your current setup is already solid, I will tell you straight.',
        phone:
          'Hi [Nama], this is [Advisor Name]. A mutual friend passed me your contact after I helped review their Takaful coverage. No pressure at all - would you be open to a quick 15-minute coffee next week?',
        whatsapp:
          'Hi [Nama]! [Advisor Name] here - a mutual friend suggested I say hi after we reviewed their family protection plan. Happy to do a free, no-obligation policy checkup whenever suits you.',
        ghosting:
          'Hi [Nama], hope you are well! No pressure on the policy review - should I close the loop for now?',
      },
      manglish: {
        faceToFace:
          'Thanks for meeting up [Nama]. Seriously, no awkward sales pitch - I just want to review what you already have and tell you straight if there is any gap or if you are already well covered. Fair enough?',
        phone:
          'Hey [Nama], [Advisor Name] here. Our mutual friend passed me your number after I helped check their Takaful setup. Totally chill - free for a 15-min teh tarik next week?',
        whatsapp:
          'Hey [Nama]! [Advisor Name] here, got your contact from our mutual friend. Happy to help do a quick, zero-pressure check on your current coverage whenever you are free.',
        ghosting:
          'Hey [Nama], all good if now is not the right time. Should I close this off for now?',
      },
    },
  },
];
