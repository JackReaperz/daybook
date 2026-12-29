import type { CategoryKey, PrepKit } from '../types';

export const PREP_KITS: Partial<Record<CategoryKey, PrepKit>> & { other: PrepKit } = {
  clinic: {
    category: 'clinic',
    framework: 'SPIN + LAER',
    painPoints: [
      'Income completely stops if doctor is hospitalised - no locum coverage',
      'A 2-week MC can cost RM20k+ in lost revenue for a solo clinic',
      "Spouse and children's lifestyle depends on one person showing up daily",
      'No employer EPF/SOCSO - retirement savings often neglected',
      'Medical malpractice anxiety creates stress but no protection habit',
    ],
    productAngle: [
      'i-Great Chinta - critical illness + income replacement, up to 36 months',
      'i-Great Nova - structured savings + takaful, Shariah-compliant',
      'Medical card top-up - ironic that doctors often have worst own coverage',
      'Position: "You protect your patients. Who protects you?"',
    ],
    questions: [
      {
        rank: 1,
        text: 'If you had to take 3 months off tomorrow - what happens to your clinic financially?',
        why: "SPIN Implication - reveals the real cost of zero protection. Most haven't done this math.",
      },
      {
        rank: 2,
        text: "How long could the clinic run if you weren't here - a week? A month?",
        why: "SPIN Problem - surfaces key-person dependency they haven't articulated.",
      },
      {
        rank: 3,
        text: 'What does your current coverage actually pay out if you get critical illness?',
        why: "LAER Listen - most don't know the number. The gap becomes visible.",
      },
      {
        rank: 4,
        text: "Do you have a separate plan for your personal retirement outside the clinic's income?",
        why: 'SPIN Need-payoff - opens savings conversation naturally.',
      },
      {
        rank: 5,
        text: "If I could show you a plan that replaces your income for 24 months if you can't work - what would that be worth to you?",
        why: 'Challenger - reframes value before price is discussed.',
      },
    ],
    objections: [
      'Dah ada coverage -> "Bagus. Boleh saya tanya - coverage tu cover income replacement ke, atau just hospitalization?"',
      'Tak ada masa -> "Exactly kenapa kita kena set appointment - bukan boleh buat between patients. 20 minit je."',
      'Fikir dulu -> "Of course. Apa yang doktor nak fikir dulu? Kalau pasal harga - kita boleh start flexible."',
    ],
  },
  dental: {
    category: 'dental',
    framework: 'SPIN + Challenger',
    painPoints: [
      'Solo practitioner = zero income if hand/wrist injured or ill',
      'Dental equipment loans mean fixed costs continue even if income stops',
      'Many dental professionals underinsured vs actual income level',
      'High stress profession - burnout risk is real and underacknowledged',
      'No sick day pay, no employer benefits as a clinic owner',
    ],
    productAngle: [
      'Income protection with occupation-specific definition of disability',
      'Critical illness covering neurological conditions (crucial for dentists)',
      'i-Great Nova for wealth accumulation - dentists are high earners with few savings habits',
      'Frame: "You insure your equipment. Your hands are worth more."',
    ],
    questions: [
      {
        rank: 1,
        text: "If you had a hand injury tomorrow and couldn't treat patients for 6 months - what's your Plan B?",
        why: 'SPIN Implication - specific, visceral, relevant to their exact profession.',
      },
      {
        rank: 2,
        text: "Your clinic overhead - rent, equipment loans, staff - what does it cost monthly even if you're not working?",
        why: 'Challenger Reframe - shifts the conversation from premium cost to real cost of zero coverage.',
      },
      {
        rank: 3,
        text: 'Most dentists I speak to have great health insurance but zero income replacement. Does that sound familiar?',
        why: 'Challenger Teach - positions you as knowledgeable, creates curiosity.',
      },
      {
        rank: 4,
        text: 'How have you structured your retirement savings outside of the clinic?',
        why: 'SPIN Need-payoff - opens wealth planning naturally.',
      },
      {
        rank: 5,
        text: 'On a scale of 1-10, how confident are you that your current coverage would fully replace your income if you were incapacitated?',
        why: 'LAER - surfaces doubt without confrontation.',
      },
    ],
    objections: [
      'Already have insurance -> "Great. Does it specifically cover loss of income from inability to practice dentistry?"',
      'Too expensive -> "Let\'s figure out what income you\'d want replaced first. Then we price backwards."',
      'Need to discuss with spouse -> "Perfect. Can we set a time when both of you are free? This affects both of you."',
    ],
  },
  lawfirm: {
    category: 'lawfirm',
    framework: 'Challenger + SPIN',
    painPoints: [
      "Firm revenue is tied directly to principal's billable hours",
      "Client relationships are personal - business may not survive key partner's absence",
      'High income but often no structured retirement beyond property investments',
      'Stress-related health risks are statistically high in legal profession',
      'Partners rarely have employment contracts - no redundancy protection',
    ],
    productAngle: [
      'Key-person coverage - firm survives if principal is incapacitated',
      'Income replacement for high earners - needs to match actual income level',
      'Structured savings/investment plan - lawyers accumulate wealth but rarely structure it',
      'Frame: "You draft protection for your clients. When did you last review your own?"',
    ],
    questions: [
      {
        rank: 1,
        text: "If the lead partner was unable to work for a year - what happens to the firm's revenue and client relationships?",
        why: 'SPIN Implication - makes key-person risk concrete and immediate.',
      },
      {
        rank: 2,
        text: 'Most of the high-net-worth clients you advise - do they have structured personal protection, or are they relying on EPF?',
        why: 'Challenger Teach - reframes via their own professional lens.',
      },
      {
        rank: 3,
        text: 'What does your current personal protection cover - specifically if you were critically ill for 18 months?',
        why: 'SPIN Problem - probes the gap without being accusatory.',
      },
      {
        rank: 4,
        text: 'Have you considered how the firm would be valued and continued if ownership needed to transfer unexpectedly?',
        why: 'SPIN Need-payoff - opens business succession conversation.',
      },
      {
        rank: 5,
        text: "I work with several KL firms - the conversation always starts the same way. May I share what most partners end up wishing they'd sorted earlier?",
        why: 'Challenger - permission-based insight delivery, positions you as advisor not seller.',
      },
    ],
    objections: [
      'Already have a financial advisor -> "Great. Are they handling your personal protection or mostly your investments?"',
      'Too busy -> "I understand. That\'s actually exactly why this matters - if something happens when you\'re this busy, who handles it?"',
      'We\'ll sort it out next year -> "That\'s what last year\'s clients said. The honest answer is - the best time to sort this was last year."',
    ],
  },
  accounting: {
    category: 'accounting',
    framework: 'Challenger + LAER',
    painPoints: [
      "Recommend protection to clients but often haven't structured their own",
      'Practice revenue tied to tax season - irregular cash flow months',
      'Key-person risk if sole principal handles major client relationships',
      'Many accountants are sole proprietors with no employer benefits',
      'Financial literacy creates false confidence ("I know about these products")',
    ],
    productAngle: [
      'Approach as peer conversation - they understand the products already',
      "Focus on structured execution - they know they need it, haven't done it",
      'i-Great Majestik for investment-linked coverage - appeals to numbers-minded people',
      'Frame: "You run the numbers for your clients. When did you last run them for yourself?"',
    ],
    questions: [
      {
        rank: 1,
        text: 'Your clients come to you partly because they trust your financial judgment. Have you applied that same judgment to your own protection structure?',
        why: 'Challenger - respectful but direct. Creates cognitive dissonance.',
      },
      {
        rank: 2,
        text: "If you couldn't work for tax season - what's the impact on your firm's revenue for that year?",
        why: 'SPIN Implication - the specific season matters. Makes it concrete.',
      },
      {
        rank: 3,
        text: 'Most accountants I speak to have EPF and maybe a basic policy. Would you say your coverage matches your actual income level?',
        why: 'LAER Acknowledge - validates their position while surfacing the gap.',
      },
      {
        rank: 4,
        text: "What's your current strategy for building wealth outside the firm's value?",
        why: 'SPIN Need-payoff - opens structured savings conversation.',
      },
      {
        rank: 5,
        text: "I'll be honest with you - most accountants I work with know they need to sort this. What's been stopping you from doing it?",
        why: 'Direct close - accountants respect directness. This surfaces the real objection.',
      },
    ],
    objections: [
      'I know about these products -> "Exactly why I want to talk to you - you\'ll be able to evaluate this faster than most."',
      'Let me review it myself first -> "Happy to send the illustration. What\'s the best email?"',
      'Fees too high -> "Let\'s look at the numbers together. What monthly amount makes sense given your income?"',
    ],
  },
  salon: {
    category: 'salon',
    framework: 'LAER + Emotional Anchoring',
    painPoints: [
      'Business closes immediately if owner is sick - no backup stylist for loyal clients',
      'Income is entirely manual-labour dependent - no passive income',
      'Many female salon owners are primary breadwinners for their families',
      'No corporate benefits, no EPF employer contribution',
      'Business built on personal relationships - impossible to replace if absent',
    ],
    productAngle: [
      'Income protection - position around family, not just personal',
      'Critical illness - wanita Malaysia statistically high breast cancer risk',
      'i-Great Chinta - monthly payout if unable to work',
      'Frame: "Siapa jaga keluarga kalau tuan/puan yang selama ni jaga semua orang?"',
    ],
    questions: [
      {
        rank: 1,
        text: 'Kalau tuan/puan jatuh sakit sebulan - siapa yang handle kedai, dan macam mana family?',
        why: 'Emotional Anchor - brings family into the frame immediately. Resonates with breadwinner identity.',
      },
      {
        rank: 2,
        text: 'Pelanggan datang sebab percaya tuan/puan - kalau tuan/puan tak ada, adakah mereka akan stay?',
        why: 'SPIN Problem - surfaces key-person risk in relatable terms.',
      },
      {
        rank: 3,
        text: 'Ada tak simpanan yang boleh cover 3 bulan kos hidup kalau pendapatan berhenti tiba-tiba?',
        why: 'LAER Listen - most will say no. The gap becomes clear without pressure.',
      },
      {
        rank: 4,
        text: 'Tuan/puan ada tanggungan - anak, parents, family? Berapa orang bergantung pada pendapatan ni?',
        why: 'Need-payoff - quantifies the real stakes emotionally.',
      },
      {
        rank: 5,
        text: 'Kalau saya boleh tunjukkan cara nak pastikan pendapatan tuan/puan protected even kalau tuan/puan tak boleh kerja - berapa minit tuan/puan nak luangkan?',
        why: 'Direct soft close - converts emotional readiness into action.',
      },
    ],
    objections: [
      'Tak ada duit sekarang -> "Saya faham. Sebab tu kita tengok dulu apa yang mampu - boleh start dari RM150/bulan."',
      'Tak pernah fikir pasal benda ni -> "Kebanyakan yang saya jumpa pun sama. Tapi bila dah fikir, lega sebab dah ambil langkah."',
      'Nak tanya suami/family dulu -> "Bagus. Boleh kita set masa semua orang ada - saya suka explain terus supaya tiada salah faham."',
    ],
  },
  gym: {
    category: 'gym',
    framework: 'SPIN + Identity Anchoring',
    painPoints: [
      'Physical business - owner injury stops everything',
      "Gym revenue dips dramatically if owner isn't present",
      'Membership-based income can evaporate if facility must close',
      'Fitness professionals tend to be overconfident about their own health',
      'Often no structured savings - money goes back into equipment',
    ],
    productAngle: [
      'Income protection with sports/physical injury clause',
      'Critical illness - the irony of fitness professionals getting ill',
      'Savings plan for business expansion OR retirement',
      'Frame: "You help people protect their body. Who\'s protecting your income?"',
    ],
    questions: [
      {
        rank: 1,
        text: 'If you had a serious knee or back injury tomorrow - how long could the gym operate without you physically being there?',
        why: 'SPIN Implication - specific, physical, immediately imaginable.',
      },
      {
        rank: 2,
        text: "Your members trust your presence here. If you had to step away for 3 months - what's the realistic membership drop?",
        why: 'SPIN Problem - makes business continuity risk tangible.',
      },
      {
        rank: 3,
        text: 'A lot of gym owners I meet are in great physical shape but their financial fitness is a different story. Does that land?',
        why: 'Challenger Reframe - humorous but pointed. Gets attention.',
      },
      {
        rank: 4,
        text: "What's your exit plan for this business - sell it, pass it on, or run it forever?",
        why: 'SPIN Need-payoff - opens long-term planning conversation.',
      },
      {
        rank: 5,
        text: 'What does your current protection cover if you physically cannot train or manage the gym for a year?',
        why: 'LAER Listen - surfaces the gap through their own words.',
      },
    ],
    objections: [
      'I\'m healthy, don\'t need it -> "That\'s exactly who gets the best rate. The time to get coverage is when you\'re healthy."',
      'Too expensive -> "What monthly number would work? Let\'s structure it around that."',
      'Think about it -> "Of course. What specifically are you weighing - is it the cost, or whether it fits your situation?"',
    ],
  },
  restaurant: {
    category: 'restaurant',
    framework: 'LAER + SPIN',
    painPoints: [
      'Restaurant literally cannot open if owner is not present or too ill',
      'Thin margins mean a month of closure can devastate the business',
      'Staff payroll continues even when revenue stops',
      'Food business owners often have no personal savings - all reinvested',
      'Highly stressful environment - health risks accumulate over time',
    ],
    productAngle: [
      'Income replacement - covers owner during closure',
      'Critical illness - stress-related diseases are statistically high in F&B',
      'Life coverage - family dependency is high for F&B owners',
      'Frame: "Bisnes ni makan masa dan tenaga tuan/puan. Siapa jaga tuan/puan?"',
    ],
    questions: [
      {
        rank: 1,
        text: 'Kalau tuan/puan kena warded 2 minggu - sesiapa boleh handle operations, atau kedai kena tutup?',
        why: 'SPIN Implication - immediate, practical, reveals key-person risk.',
      },
      {
        rank: 2,
        text: 'Kos tetap - sewa, gaji staff, bills - berapa dalam sebulan kalau tiada income masuk?',
        why: "Challenger - makes the burn rate visible. Most haven't calculated it.",
      },
      {
        rank: 3,
        text: 'Ada emergency fund cukup untuk tutup 3 bulan kos kalau bisnes kena stop?',
        why: 'LAER Listen - opens without pressure. Gap surfaces naturally.',
      },
      {
        rank: 4,
        text: 'Family tuan/puan bergantung pada bisnes ni sahaja, atau ada income lain?',
        why: 'SPIN Problem - surfaces dependency stakes.',
      },
      {
        rank: 5,
        text: 'Kalau saya boleh tunjukkan cara nak pastikan bisnes dan family protected dengan kos yang mampu - boleh kita duduk 20 minit?',
        why: 'Soft close - action-oriented, low pressure.',
      },
    ],
    objections: [
      'Bisnes susah sekarang -> "Sebab tu lagi kena protect - bila dah susah bisnes, insurance jadi penyelamat."',
      'Nanti dulu -> "Faham. Bila lebih sesuai - minggu depan ke?"',
      'Tak berminat -> "Okay, no pressure. Boleh saya tanya - ada tak orang lain dalam network tuan/puan yang mungkin berminat?"',
    ],
  },
  pharmacy: {
    category: 'pharmacy',
    framework: 'SPIN + Professional Mirror',
    painPoints: [
      'Pharmacist is the business - without them, dispensing stops legally',
      "Regulatory requirements mean locum coverage isn't straightforward",
      'High professional stress, patient safety responsibility',
      'Often sole income for family - no passive income stream',
      'Medical knowledge creates overconfidence about own health',
    ],
    productAngle: [
      'Income protection with professional indemnity angle',
      'Critical illness - pharmacists have high awareness of disease risk',
      'Savings/investment plan - stable income, good savings potential',
      'Frame: "You counsel patients on health protection daily. What\'s your own plan?"',
    ],
    questions: [
      {
        rank: 1,
        text: 'If you were unable to work for 3 months - is there a registered pharmacist who could legally cover your dispensing role?',
        why: 'SPIN Implication - regulatory reality makes key-person risk uniquely acute here.',
      },
      {
        rank: 2,
        text: 'You advise patients on managing chronic illness. Have you structured protection for yourself if you developed one?',
        why: 'Professional Mirror - uses their own advisory role to surface personal gap.',
      },
      {
        rank: 3,
        text: "What does your current coverage pay out monthly if you can't work?",
        why: "LAER Listen - most don't know the specific number.",
      },
      {
        rank: 4,
        text: "Given your income level and stability, what's your current savings strategy beyond EPF?",
        why: 'SPIN Need-payoff - opens structured wealth conversation.',
      },
      {
        rank: 5,
        text: 'Most pharmacists I speak to have good health literacy but surprisingly thin personal financial protection. Is that familiar?',
        why: 'Challenger Teach - validates their expertise while surfacing the gap.',
      },
    ],
    objections: [
      'I know these products -> "Exactly. You\'ll evaluate faster than most. Let me just show you the specific structure I have in mind."',
      'Already have coverage -> "Great. Does it specifically cover loss of dispensing income, or just hospitalisation?"',
      'Busy -> "I can work around your schedule - even 15 minutes during a quiet hour."',
    ],
  },
  other: {
    category: 'other',
    framework: 'SPIN + LAER',
    painPoints: [
      'Business income stops if owner cannot work',
      "Family financially dependent on owner's continued presence",
      'No employer benefits - no sick pay, no EPF employer contribution',
      'Emergency savings often insufficient for extended income loss',
      "Business built on owner's personal relationships and reputation",
    ],
    productAngle: [
      'Income replacement - monthly payout if unable to work',
      'Critical illness - lump sum for major diagnosis',
      'Savings plan - structured wealth accumulation alongside protection',
      'Life coverage - family protection if worst happens',
    ],
    questions: [
      {
        rank: 1,
        text: "If you were hospitalised for 2 months tomorrow - what happens to your business and your family's income?",
        why: 'SPIN Implication - makes the real cost visible immediately.',
      },
      {
        rank: 2,
        text: "What does your current protection actually pay out if you can't work for an extended period?",
        why: 'LAER Listen - surfaces the gap through their own knowledge.',
      },
      {
        rank: 3,
        text: "How long could your business operate if you weren't physically able to be there?",
        why: 'SPIN Problem - key-person risk in plain terms.',
      },
      {
        rank: 4,
        text: 'How many people - family, staff - depend on your income staying consistent?',
        why: 'SPIN Need-payoff - quantifies the real stakes.',
      },
      {
        rank: 5,
        text: "If I could show you a plan that keeps income coming in even when you can't work - what would 20 minutes of your time be worth?",
        why: 'Soft close - reframes the ask as a value exchange.',
      },
    ],
    objections: [
      'Tak berminat -> "Okay, faham. Boleh saya tanya - ada tak siapa dalam circle tuan/puan yang mungkin berminat? Saya ada referral benefit."',
      'Dah ada -> "Bagus! Boleh saya tanya - coverage tu replace income, atau just hospitalization?"',
      'Tak ada masa -> "Faham. Bila masa yang lebih sesuai - pagi atau petang, minggu depan?"',
    ],
  },
};

export function getPrepKitForCategory(category: CategoryKey): PrepKit {
  return PREP_KITS[category] ?? PREP_KITS.other;
}
