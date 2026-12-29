import type { Lead } from '../types';
import { normalizeMyPhone } from './phone';

function escapeVcf(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

export function generateVCard(lead: Lead): string {
  const displayName = lead.picName
    ? `${lead.picName} (${lead.businessName})`
    : lead.businessName;
  const phone = normalizeMyPhone(lead.phone);
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVcf(displayName)}`,
    `ORG:${escapeVcf(lead.businessName)}`,
  ];

  if (phone.e164 || lead.phone) {
    lines.push(`TEL;TYPE=WORK,VOICE:${escapeVcf(phone.e164 || lead.phone)}`);
  }
  if (lead.email) {
    lines.push(`EMAIL;TYPE=WORK:${escapeVcf(lead.email)}`);
  }
  if (lead.address || lead.area) {
    const addr = [lead.address, lead.area, 'Malaysia'].filter(Boolean).join(', ');
    lines.push(`ADR;TYPE=WORK:;;${escapeVcf(addr)};;;;`);
  }
  if (lead.website) {
    lines.push(`URL:${escapeVcf(lead.website)}`);
  }
  if (lead.notes) {
    lines.push(`NOTE:${escapeVcf(lead.notes)}`);
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function generateCalendarIcs(
  lead: Lead,
  startDate: Date,
  durationMinutes = 30,
): string {
  const endDate = new Date(startDate.getTime() + durationMinutes * 60_000);
  const summary = `Takaful Meeting - ${lead.businessName}`;
  const location = [lead.address, lead.area].filter(Boolean).join(', ') || 'Malaysia';
  const descParts = [
    `Business: ${lead.businessName}`,
    lead.picName ? `PIC: ${lead.picName}` : '',
    lead.phone ? `Phone: ${lead.phone}` : '',
    lead.notes ? `Notes: ${lead.notes}` : '',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lead Machine v3//Takaful Cockpit//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${lead.id}-${startDate.getTime()}@lead-machine-v3`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(startDate)}`,
    `DTEND:${formatIcsUtc(endDate)}`,
    `SUMMARY:${escapeIcs(summary)}`,
    `LOCATION:${escapeIcs(location)}`,
    `DESCRIPTION:${escapeIcs(descParts.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
