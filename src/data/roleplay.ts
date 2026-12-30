export interface LifeEventOption {
  id: string;
  label: string;
  opener: string;
}

export const LIFE_EVENT_TRIGGERS: LifeEventOption[] = [
  {
    id: 'new_baby',
    label: 'New Baby',
    opener:
      'Tahniah atas baby baru! Semoga ibu dan anak sihat selalu. Nanti bila dah settle pantang, kalau nak semak kad perubatan baby atau backup income family, roger je - no pressure.',
  },
  {
    id: 'just_married',
    label: 'Just Married',
    opener:
      'Selamat pengantin baru! Bila dah mula bina rumah tangga ni, ramai kawan saya baru perasan pentingnya hibah & income protection. Kalau nak sembang santai 15 minit sambil teh tarik, bagitau je.',
  },
  {
    id: 'new_house',
    label: 'New House',
    opener:
      'Tahniah dapat kunci rumah baru! Just nak share satu tips kawan - ramai ingat MRTT bank dah cukup, tapi tak cover kalau sakit kritikal tak boleh kerja. Nak saya tunjuk perbezaan ringkas?',
  },
  {
    id: 'new_business',
    label: 'New Business',
    opener:
      'Respect bro/sis dah buka bisnes sendiri! Bila kerja sendiri dah tak ada EPF majikan dan cuti sakit berbayar. Bila free 15 minit, saya share cara owner bisnes susun backup income.',
  },
  {
    id: 'job_change',
    label: 'Job Change',
    opener:
      'Tahniah atas role baru! Ramai kawan yang tukar kerja baru sedar medical card company hilang bila berhenti. Kalau nak check plan peribadi yang kekal ikut kita, bila-bila boleh sembang.',
  },
  {
    id: 'parents_aging',
    label: 'Parents Aging',
    opener:
      'Harap family dan mak ayah sihat selalu. Bila kita jadi tempat bergantung utama keluarga, satu benda yang ramai lupa lindungi ialah pendapatan diri sendiri. Boleh kita sembang santai minggu ni?',
  },
  {
    id: 'catch_up',
    label: 'Catch-Up',
    opener:
      'Lama tak jumpa! Apa khabar sekarang? Saya sekarang aktif bantu kawan-kawan dan pemilik bisnes susun perlindungan pendapatan & Takaful. Jom teh tarik bila free.',
  },
];

export type RoleplayChannel = 'Face-to-Face' | 'Walk-In' | 'Phone Call' | 'Closing Table';

export interface RoleplayScenario {
  id: string;
  title: string;
  channel: RoleplayChannel;
  agentBrief: string;
  buddyPrompt: string;
  winCondition: string;
}

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: 'f2f_teh_tarik',
    title: 'Cafe Catch-Up: Transitioning to Takaful',
    channel: 'Face-to-Face',
    agentBrief:
      'You are sitting face-to-face at a kopitiam with an old college friend who just got promoted. Transition naturally from casual catch-up into a 10-minute protection check without making it weird.',
    buddyPrompt:
      'Chat warmly about work and family. When the agent brings up Takaful, lean back slightly and say: "Eh bro, ni nak jual insurans ke? Aku okay je setakat ni, company ada cover."',
    winCondition:
      'Stay relaxed, use a Sandler Upfront Contract ("If your current plan is solid I will tell you straight"), and ask 1 calm SPIN question about job-change or family backup.',
  },
  {
    id: 'f2f_kitchen_table',
    title: 'Kitchen Table: Young Parents Hibah Review',
    channel: 'Face-to-Face',
    agentBrief:
      'You are sitting with a young husband and wife at their dining table after dinner. They already have a medical card for their baby, but zero income replacement if the husband cannot work.',
    buddyPrompt:
      'Play the husband: "Kita dah bayar RM350 sebulan untuk medical card anak dan isteri. Rasa macam dah cukup berat komitmen bulan-bulan." Look to your spouse for agreement.',
    winCondition:
      'Acknowledge their discipline, separate hospital bills from monthly household survival (Challenger Reframe), and involve both spouses calmly.',
  },
  {
    id: 'f2f_corp_exec',
    title: 'Office Lobby: "Company Covers Everything"',
    channel: 'Face-to-Face',
    agentBrief:
      'You are meeting a 32-year-old corporate manager in a KLCC cafe during lunch. They are confident their MNC medical benefit covers everything.',
    buddyPrompt:
      'Say confidently: "My company is a big MNC, medical is RM50k a year, plus group life 24 months salary. Why would I pay extra out of pocket?"',
    winCondition:
      'Ask 2 calm SPIN questions (annual cap on major illness + insurability if leaving the company at age 45) without arguing or lecturing.',
  },
  {
    id: 'clinic_gatekeeper',
    title: 'Clinic Gatekeeper Wall',
    channel: 'Phone Call',
    agentBrief:
      'You are calling a busy GP clinic in Wangsa Maju at 10:30am. Your goal is to get the doctor\'s name and a quiet window to call back or drop by.',
    buddyPrompt:
      'Play a protective clinic receptionist. Say: "Doktor tengah ada patient. Kalau nak jual insurans, tinggalkan nombor je nanti kami call balik." Push back twice before giving a 2pm window.',
    winCondition:
      'Stay calm, lower your voice, do not pitch the receptionist, and secure either the doctor\'s name or a specific callback window.',
  },
  {
    id: 'dental_dah_ada',
    title: 'Solo Dentist: "Dah ada medical card"',
    channel: 'Phone Call',
    agentBrief:
      'You reached Dr. Farid (solo dentist). He immediately says he already has a Great Eastern / Prudential medical card and does not need anything else.',
    buddyPrompt:
      'Say briskly: "Thanks, tapi saya dah ada medical card dengan life policy. Cukup dah tu." Only open up if the agent asks about hand injury or clinic overhead.',
    winCondition:
      'Use Challenger Reframe (hospital bill vs. clinic rent & hand injury) and ask 1 SPIN Implication question before asking for 15 minutes.',
  },
  {
    id: 'law_brochure',
    title: 'Law Partner: "Email me the brochure"',
    channel: 'Phone Call',
    agentBrief:
      'A managing partner at a KL law firm tries to brush you off by asking you to email a brochure.',
    buddyPrompt:
      'Say politely but firmly: "Just send me the PDF to my email and I will take a look when I have time." Test whether the agent caves in immediately.',
    winCondition:
      'Use Sandler Negative Reverse or Voss Calibrated Question to uncover what specific risk matters before sending anything.',
  },
  {
    id: 'fnb_budget',
    title: 'F&B / Salon Owner: "Bajet ketat sekarang"',
    channel: 'Phone Call',
    agentBrief:
      'A cafe / salon owner likes the idea of income protection but says business is slow and cashflow is tight.',
    buddyPrompt:
      'Say: "Memang bagus, tapi sekarang ekonomi slow, kos bahan naik. Tak ada bajet nak tambah komitmen bulan-bulan."',
    winCondition:
      'Label the cashflow stress (Voss), never argue, and reframe around protecting the business overhead with a flexible starting amount.',
  },
  {
    id: 'walkin_silence',
    title: 'Unannounced Shop-Lot Walk-In',
    channel: 'Walk-In',
    agentBrief:
      'You just walked into an optical shop / pharmacy with zero appointment. The owner looks up slightly annoyed.',
    buddyPrompt:
      'Stare slightly guarded and ask: "Ya, nak cari apa?" Wait to see if the agent rushes, apologizes awkwardly, or uses an Accusation Audit + Upfront Contract.',
    winCondition:
      'Deliver a calm Voss Accusation Audit + Sandler 60-second Upfront Contract, smile, and earn permission to ask 1 question.',
  },
  {
    id: 'closing_spouse',
    title: 'Closing Table: "Nak tanya suami/isteri dulu"',
    channel: 'Closing Table',
    agentBrief:
      'You finished showing the numbers. The prospect agrees with the gap and budget, then stalls with "Saya nak bincang dengan isteri/suami dulu."',
    buddyPrompt:
      'Say: "Nampak okay, tapi saya kena tanya suami/isteri dulu lah sebelum sign. Nanti saya WhatsApp."',
    winCondition:
      'Validate warmly, clarify what question the spouse will ask, and lock a 10-minute 3-way call/meeting instead of leaving an open-ended "I will text you."',
  },
];

export interface RubricCriterion {
  id: string;
  label: string;
  lowAnchor: string;
  highAnchor: string;
}

export const ROLEPLAY_RUBRIC: RubricCriterion[] = [
  {
    id: 'composure',
    label: 'Opening Composure & Tone',
    lowAnchor: '1 = Rushed, apologetic, high pitch',
    highAnchor: '5 = Calm, warm, downward inflection',
  },
  {
    id: 'spin',
    label: 'Listening & Pain Discovery (SPIN)',
    lowAnchor: '1 = Pitched product immediately',
    highAnchor: '5 = Asked Implication question, let prospect talk',
  },
  {
    id: 'reframe',
    label: 'Reframe / Challenger Edge',
    lowAnchor: '1 = Generic "insurance is important"',
    highAnchor: '5 = Sharp RM/overhead blind spot tailored to them',
  },
  {
    id: 'objection',
    label: 'Objection Calmness (Voss / Sandler)',
    lowAnchor: '1 = Argued, froze, or caved to "send PDF"',
    highAnchor: '5 = Labeled emotion, stayed equal stature',
  },
  {
    id: 'ask',
    label: 'Clear Ask & Holding Silence',
    lowAnchor: '1 = Weak "okay nanti saya follow up"',
    highAnchor: '5 = Clear time/decision ask + held 5s silence',
  },
];

export const HUMAN_COACHING_FOCUS = [
  {
    title: '1. Downward Inflection (Authority Tone)',
    detail:
      'Record yourself saying your opener. If your voice rises at the end like a question, you sound like you are begging. Drop your pitch at the period.',
  },
  {
    title: '2. Hold the 5-Second Silence',
    detail:
      'After asking for the appointment or signature, physically count 1-2-3-4-5 in your head without speaking. Whoever talks first after a close loses leverage.',
  },
  {
    title: '3. 45-Degree Walk-In Body Language',
    detail:
      'Smile before opening the glass door, keep hands visible, and angle your shoulders 45 degrees instead of squaring up directly across a counter.',
  },
  {
    title: '4. Live Rejection Modeling with Seniors',
    detail:
      'Watch a senior agent take 5 live rejections in a row and keep smiling. Seeing composure in real life cures rookie fear faster than any lecture.',
  },
];

export const WARM_REFERRAL_ASK_BY_LANG = {
  bm: 'Alhamdulillah [Nama], sijil Takaful dah lulus dan berkuat kuasa! Terima kasih atas kepercayaan. Saya kembangkan servis saya melalui cadangan klien yang berpuas hati - ada tak 2 orang kawan atau kenalan bisnes di [Area] yang mungkin perlukan semakan perlindungan pendapatan macam ni?',
  en: 'Great news [Name], your Takaful certificate is officially approved and active! Thank you for your trust. I grow my practice through introductions from happy clients - who are 2 friends or business owners in [Area] who might value a quick income protection checkup like this?',
  manglish: 'Great news [Nama], sijil Takaful dah approved and active! Thanks so much for your trust. Saya grow my service through intros from happy clients - ada tak 2 kawan atau business owners in [Area] yang mungkin nak buat quick protection checkup macam ni?',
} as const;

export const WARM_REFERRAL_ASK_SCRIPT = WARM_REFERRAL_ASK_BY_LANG.bm;
