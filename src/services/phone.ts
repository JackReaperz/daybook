import { parsePhoneNumberFromString } from 'libphonenumber-js';

export interface NormalizedPhone {
  raw: string;
  e164: string;
  display: string;
  telHref: string;
  waHref: string;
  isValid: boolean;
  isMobile: boolean;
}

export function normalizeMyPhone(raw: string): NormalizedPhone {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      raw: '',
      e164: '',
      display: '',
      telHref: '',
      waHref: '',
      isValid: false,
      isMobile: false,
    };
  }

  const parsed = parsePhoneNumberFromString(trimmed, 'MY');
  if (parsed && parsed.isValid()) {
    const e164 = parsed.format('E.164');
    const waDigits = e164.replace(/^\+/, '');
    const isMobile = e164.startsWith('+601') || parsed.getType() === 'MOBILE';
    return {
      raw: trimmed,
      e164,
      display: parsed.formatNational(),
      telHref: `tel:${e164}`,
      waHref: `https://wa.me/${waDigits}`,
      isValid: true,
      isMobile,
    };
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 8 && digits.length <= 15) {
    const normalizedDigits = digits.startsWith('0')
      ? `60${digits.slice(1)}`
      : digits.startsWith('60')
        ? digits
        : digits;
    const e164 = `+${normalizedDigits}`;
    return {
      raw: trimmed,
      e164,
      display: trimmed,
      telHref: `tel:${e164}`,
      waHref: `https://wa.me/${normalizedDigits}`,
      isValid: false,
      isMobile: e164.startsWith('+601'),
    };
  }

  return {
    raw: trimmed,
    e164: '',
    display: trimmed,
    telHref: '',
    waHref: '',
    isValid: false,
    isMobile: false,
  };
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const norm = normalizeMyPhone(phone);
  if (!norm.waHref) return '';
  if (!message || !message.trim()) return norm.waHref;
  return `${norm.waHref}?text=${encodeURIComponent(message.trim())}`;
}

export function buildDedupeKey(businessName: string, area: string): string {
  const cleanName = businessName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const cleanArea = area
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${cleanName}|${cleanArea}`;
}
