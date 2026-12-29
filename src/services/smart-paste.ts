import type { CategoryKey } from '../types';
import type { NewLeadInput } from './leads';
import { normalizeMyPhone } from './phone';

const EMAIL_EXTRACT_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/;
const URL_EXTRACT_RE = /\b(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+/i;
const PHONE_CANDIDATE_RE = /(?:\+?60|0)[1-9][0-9\s-]{6,13}\d/g;
const POSTCODE_AREA_RE = /\b\d{5}\s+([A-Za-z][A-Za-z\s]{2,30}?)(?:,|\n|$)/;

const ADDRESS_KEYWORDS = [
  'jalan',
  'jln',
  'lorong',
  'persiaran',
  'taman',
  'bandar',
  'tingkat',
  'lot ',
  'no.',
  'no ',
  'wisna',
  'wisma',
  'menara',
  'plaza',
  'kompleks',
  'suite',
  'kuala lumpur',
  'selangor',
  'penang',
  'johor',
  'perak',
  'sabah',
  'sarawak',
];

const KNOWN_AREAS = [
  'Kuala Lumpur',
  'Wangsa Maju',
  'Setapak',
  'Bangsar',
  'Mont Kiara',
  'Cheras',
  'Ampang',
  'Petaling Jaya',
  'Subang Jaya',
  'Shah Alam',
  'Puchong',
  'Damansara',
  'Klang',
  'Kajang',
  'Cyberjaya',
  'Putrajaya',
  'Johor Bahru',
  'Georgetown',
  'Penang',
  'Ipoh',
  'Melaka',
  'Seremban',
  'Kuantan',
  'Kota Bharu',
  'Kuching',
  'Kota Kinabalu',
];

function inferCategoryFromText(text: string): CategoryKey {
  const lower = text.toLowerCase();
  if (lower.includes('dental') || lower.includes('pergigian') || lower.includes('gigi')) return 'dental';
  if (lower.includes('klinik') || lower.includes('clinic') || lower.includes('poliklinik') || lower.includes('medical')) return 'clinic';
  if (lower.includes('farmasi') || lower.includes('pharmacy')) return 'pharmacy';
  if (lower.includes('law') || lower.includes('advocate') || lower.includes('solicitor') || lower.includes('peguam') || lower.includes('messrs')) return 'lawfirm';
  if (lower.includes('accountant') || lower.includes('audit') || lower.includes('tax') || lower.includes('akauntan')) return 'accounting';
  if (lower.includes('optik') || lower.includes('optical') || lower.includes('optometrist')) return 'optical';
  if (lower.includes('vet') || lower.includes('haiwan') || lower.includes('animal')) return 'vet';
  if (lower.includes('gym') || lower.includes('fitness')) return 'gym';
  if (lower.includes('salon') || lower.includes('hair') || lower.includes('beauty') || lower.includes('spa')) return 'salon';
  if (lower.includes('workshop') || lower.includes('bengkel') || lower.includes('auto')) return 'workshop';
  if (lower.includes('restoran') || lower.includes('restaurant') || lower.includes('cafe') || lower.includes('kopitiam')) return 'restaurant';
  if (lower.includes('tadika') || lower.includes('nursery') || lower.includes('tuition')) return 'nursery';
  if (lower.includes('realty') || lower.includes('property') || lower.includes('hartanah')) return 'property';
  return 'other';
}

export function parseSmartPaste(rawText: string): NewLeadInput {
  const cleaned = rawText.replace(/\r/g, '').trim();
  const lines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  // Extract email
  const emailMatch = cleaned.match(EMAIL_EXTRACT_RE);
  const email = emailMatch ? emailMatch[0] : '';

  // Extract website
  const urlMatch = cleaned.match(URL_EXTRACT_RE);
  let website = urlMatch ? urlMatch[0].replace(/[.,;)]+$/, '') : '';
  if (website && !/^https?:\/\//i.test(website)) {
    website = `https://${website}`;
  }

  // Extract Malaysian phone
  let phone = '';
  for (const match of cleaned.matchAll(PHONE_CANDIDATE_RE)) {
    const candidate = normalizeMyPhone(match[0]);
    if (candidate.isValid) {
      phone = candidate.display;
      break;
    }
    if (!phone && candidate.e164) {
      phone = match[0].trim();
    }
  }

  // Extract address lines
  const addressLines = lines.filter((line) => {
    const lower = line.toLowerCase();
    return (
      /\b\d{5}\b/.test(line) ||
      ADDRESS_KEYWORDS.some((kw) => lower.includes(kw))
    );
  });
  const address = addressLines
    .map((l) => l.replace(/^(?:address|alamat)\s*:\s*/i, '').trim())
    .join(', ');

  // Extract area
  let area = '';
  const postcodeMatch = cleaned.match(POSTCODE_AREA_RE);
  if (postcodeMatch?.[1]) {
    area = postcodeMatch[1].trim();
  } else {
    const lowerAll = cleaned.toLowerCase();
    const known = KNOWN_AREAS.find((a) => lowerAll.includes(a.toLowerCase()));
    if (known) area = known;
  }

  // Extract PIC name if explicitly labeled
  let picName = '';
  const picLine = lines.find((l) => /^(?:pic|contact|owner|dr\.?|doctor|pengurus)\s*[:]/i.test(l));
  if (picLine) {
    picName = picLine.replace(/^(?:pic|contact|owner|pengurus)\s*:\s*/i, '').trim();
  }

  // Extract business name: labeled or first non-contact, non-address line
  let businessName = '';
  const labeledBiz = lines.find((l) => /^(?:business|company|clinic|name|nama)\s*:/i.test(l));
  if (labeledBiz) {
    businessName = labeledBiz.replace(/^(?:business|company|clinic|name|nama)\s*:\s*/i, '').trim();
  } else {
    const firstCandidate = lines.find(
      (line) =>
        !EMAIL_EXTRACT_RE.test(line) &&
        !URL_EXTRACT_RE.test(line) &&
        !addressLines.includes(line) &&
        !/^(?:phone|tel|hp|mobile|whatsapp|email|website|address|alamat|hours|open)\s*:/i.test(line) &&
        normalizeMyPhone(line).e164 === '',
    );
    businessName = firstCandidate ?? lines[0] ?? '';
  }

  const category = inferCategoryFromText(`${businessName} ${cleaned}`);

  return {
    businessName,
    picName,
    phone,
    email,
    address,
    area,
    category,
    stage: 'cold',
    website,
    notes: '',
    source: 'smart-paste',
  };
}
