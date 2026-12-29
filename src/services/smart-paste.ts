import type { CategoryKey } from '../types';
import type { NewLeadInput } from './leads';
import { normalizeMyPhone } from './phone';

const EMAIL_EXTRACT_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/;
const WA_LINK_PHONE_RE = /(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com\/send\?phone=)\/?(\+?\d{9,15})/i;
const URL_EXTRACT_RE = /\b(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]()]+/i;
const PHONE_CANDIDATE_RE = /(?:\+?60|0)[1-9][0-9\s-]{6,13}\d/g;
const POSTCODE_AREA_RE = /\b\d{5}\s+([A-Za-z][A-Za-z\s]{2,30}?)(?:,|\n|$)/;
const RATING_LINE_RE = /^\d\.\d\s*\(\d[\d,]*\)$/;
const PLUS_CODE_RE = /^[A-Z0-9]{4,8}\+[A-Z0-9]{2,3}\b/;
const HOURS_LINE_RE = /^(?:open|closed|opens|closes)\b/i;

const GMAPS_CHROME_LINES = new Set([
  'overview',
  'reviews',
  'about',
  'directions',
  'save',
  'nearby',
  'send to phone',
  'share',
  'your maps history',
  'add a label',
  'delivery',
  'dine-in',
  'takeaway',
  'in-store shopping',
  'in-store pick-up',
  'curbside pickup',
  'website',
  'call',
  '·',
  '-',
]);

const ADDRESS_KEYWORDS = [
  'jalan',
  'jln',
  'lorong',
  'lor ',
  'persiaran',
  'taman',
  'bandar',
  'tingkat',
  'lot ',
  'no.',
  'no ',
  'wisma',
  'menara',
  'plaza',
  'kompleks',
  'suite',
  'wilayah persekutuan',
  'federal territory',
  'kuala lumpur',
  'selangor',
  'penang',
  'johor',
  'perak',
  'sabah',
  'sarawak',
];

const KNOWN_AREAS = [
  'Wangsa Melawati',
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
  'Kuala Lumpur',
];

function inferCategoryFromText(text: string): CategoryKey {
  const lower = text.toLowerCase();
  if (/\b(?:dental|pergigian|gigi|dentist)\b/.test(lower)) return 'dental';
  if (/\b(?:klinik|clinic|poliklinik|medical)\b/.test(lower)) return 'clinic';
  if (/\b(?:farmasi|pharmacy)\b/.test(lower)) return 'pharmacy';
  if (/\b(?:law|lawyer|legal|advocate|solicitor|peguam|messrs)\b/.test(lower)) return 'lawfirm';
  if (/\b(?:accountant|accounting|audit|tax|akauntan)\b/.test(lower)) return 'accounting';
  if (/\b(?:optik|optical|optometrist)\b/.test(lower)) return 'optical';
  if (/\b(?:vet|veterinary|haiwan|animal clinic)\b/.test(lower)) return 'vet';
  if (/\b(?:gym|fitness)\b/.test(lower)) return 'gym';
  if (/\b(?:salon|hair|beauty|spa)\b/.test(lower)) return 'salon';
  if (/\b(?:workshop|bengkel|auto|car repair)\b/.test(lower)) return 'workshop';
  if (/\b(?:restoran|restaurant|cafe|kopitiam)\b/.test(lower)) return 'restaurant';
  if (/\b(?:tadika|nursery|tuition|kindergarten)\b/.test(lower)) return 'nursery';
  if (/\b(?:realty|property|hartanah|real estate)\b/.test(lower)) return 'property';
  if (/\b(?:clothing|dress|boutique|store|shop|retail)\b/.test(lower)) return 'retail';
  return 'other';
}

function isNoiseLine(line: string): boolean {
  const lower = line.toLowerCase().replace(/^·\s*/, '').trim();
  if (!lower) return true;
  if (GMAPS_CHROME_LINES.has(lower)) return true;
  if (RATING_LINE_RE.test(line)) return true;
  if (PLUS_CODE_RE.test(line)) return true;
  if (HOURS_LINE_RE.test(line)) return true;
  return false;
}

export function parseSmartPaste(rawText: string): NewLeadInput {
  const cleaned = rawText.replace(/\r/g, '').trim();
  const rawLines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  // Extract email
  const emailMatch = cleaned.match(EMAIL_EXTRACT_RE);
  const email = emailMatch ? emailMatch[0] : '';

  // Extract phone from wa.me links first (very common in Google Maps Malaysia listings)
  let phone = '';
  const waMatch = cleaned.match(WA_LINK_PHONE_RE);
  if (waMatch?.[1]) {
    const waNorm = normalizeMyPhone(`+${waMatch[1].replace(/^\+/, '')}`);
    phone = waNorm.isValid ? waNorm.display : waNorm.e164 || waMatch[1];
  }

  // Fallback to standard phone regex
  if (!phone) {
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
  }

  // Extract non-WhatsApp website URL
  let website = '';
  const urlMatches = cleaned.match(new RegExp(URL_EXTRACT_RE.source, 'gi')) ?? [];
  for (const rawUrl of urlMatches) {
    const trimmedUrl = rawUrl.replace(/[.,;)\]]+$/, '');
    if (/wa\.me|whatsapp\.com|google\.com\/maps/i.test(trimmedUrl)) continue;
    website = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
    break;
  }

  // Filter out Google Maps chrome, Plus Codes, hours, and rating lines
  const signalLines = rawLines.filter((line) => !isNoiseLine(line));

  // Extract business name first so it isn't misclassified as an address line (e.g. "... Kuala Lumpur")
  let businessName = '';
  const labeledBiz = signalLines.find((l) => /^(?:business|company|clinic|name|nama)\s*:/i.test(l));
  if (labeledBiz) {
    businessName = labeledBiz.replace(/^(?:business|company|clinic|name|nama)\s*:\s*/i, '').trim();
  } else {
    const firstCandidate = signalLines.find(
      (line) =>
        !EMAIL_EXTRACT_RE.test(line) &&
        !WA_LINK_PHONE_RE.test(line) &&
        !URL_EXTRACT_RE.test(line) &&
        !/^(?:phone|tel|hp|mobile|whatsapp|email|website|address|alamat|hours|open|pic)\s*:/i.test(line) &&
        !/^(?:no\.?|lot|tingkat|jalan|jln|lorong|lor\s)/i.test(line) &&
        !/\b\d{5}\b/.test(line) &&
        normalizeMyPhone(line).e164 === '',
    );
    businessName = firstCandidate ?? signalLines[0] ?? '';
  }

  // Extract address lines (exclude businessName, URLs, wa.me, and Plus Codes)
  const addressLines = signalLines.filter((line) => {
    if (line === businessName) return false;
    if (WA_LINK_PHONE_RE.test(line) || EMAIL_EXTRACT_RE.test(line)) return false;
    const lower = line.toLowerCase();
    return (
      /\b\d{5}\b/.test(line) ||
      ADDRESS_KEYWORDS.some((kw) => lower.includes(kw))
    );
  });
  const address = addressLines
    .map((l) => l.replace(/^(?:address|alamat)\s*:\s*/i, '').trim())
    .join(', ');

  // Extract area (prefer specific known neighbourhood over generic city, or postcode area)
  let area = '';
  const areaSearchText = address || cleaned;
  const lowerAreaText = areaSearchText.toLowerCase();
  const known = KNOWN_AREAS.find((a) => lowerAreaText.includes(a.toLowerCase()));
  if (known) {
    area = known;
  } else {
    const postcodeMatch = areaSearchText.match(POSTCODE_AREA_RE);
    if (postcodeMatch?.[1]) {
      area = postcodeMatch[1].trim();
    }
  }

  // Extract PIC name if explicitly labeled
  let picName = '';
  const picLine = signalLines.find((l) => /^(?:pic|contact|owner|dr\.?|doctor|pengurus)\s*[:]/i.test(l));
  if (picLine) {
    picName = picLine.replace(/^(?:pic|contact|owner|pengurus)\s*:\s*/i, '').trim();
  }

  const category = inferCategoryFromText(`${businessName} ${signalLines.slice(0, 4).join(' ')}`);
  const mapsUrl = businessName
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${businessName} ${area || 'Malaysia'}`.trim())}`
    : '';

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
    mapsUrl,
    notes: '',
    source: 'smart-paste',
  };
}
