import { describe, expect, it } from 'vitest';
import {
  OVERPASS_ENDPOINTS,
  buildOverpassQuery,
  lookupMalaysiaTown,
  parseOverpassResponse,
  searchOverpassLeads,
} from '../services/overpass';
import { parseSmartPaste } from '../services/smart-paste';

describe('Overpass query builder and parser', () => {
  it('builds a valid Overpass QL query for selected categories and radius', () => {
    const query = buildOverpassQuery(3.139, 101.6869, 5000, ['clinic', 'dental']);
    expect(query).toContain('[out:json][timeout:25];');
    expect(query).toContain('nwr["amenity"="clinic"](around:5000,3.139000,101.686900);');
    expect(query).toContain('nwr["amenity"="dentist"](around:5000,3.139000,101.686900);');
    expect(query).toContain('out center tags;');
  });

  it('parses nodes and ways with center coordinates, phones, emails, and addresses', () => {
    const leads = parseOverpassResponse(
      {
        elements: [
          {
            type: 'node',
            id: 101,
            lat: 3.15,
            lon: 101.7,
            tags: {
              name: 'Klinik Contoh KL',
              amenity: 'clinic',
              phone: '+603-2141 0000',
              email: 'info@example.com',
              'addr:street': 'Jalan Ampang',
              'addr:city': 'Kuala Lumpur',
            },
          },
          {
            type: 'way',
            id: 202,
            center: { lat: 3.16, lon: 101.71 },
            tags: {
              name: 'Bright Dental Care',
              amenity: 'dentist',
            },
          },
          {
            type: 'node',
            id: 303,
            lat: 3.17,
            lon: 101.72,
            tags: { amenity: 'clinic' }, // unnamed, should be skipped
          },
        ],
      },
      'Wangsa Maju',
    );

    expect(leads).toHaveLength(2);
    expect(leads[0]?.businessName).toBe('Klinik Contoh KL');
    expect(leads[0]?.category).toBe('clinic');
    expect(leads[0]?.hasPhone).toBe(true);
    expect(leads[0]?.email).toBe('info@example.com');
    expect(leads[0]?.area).toBe('Kuala Lumpur');

    expect(leads[1]?.businessName).toBe('Bright Dental Care');
    expect(leads[1]?.category).toBe('dental');
    expect(leads[1]?.hasPhone).toBe(false);
    expect(leads[1]?.area).toBe('Wangsa Maju');
    expect(leads[1]?.lat).toBe(3.16);
  });

  it('falls back to secondary Overpass endpoint when primary fails', async () => {
    const calls: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      calls.push(url);
      if (url === OVERPASS_ENDPOINTS[0]) {
        return new Response('Too many requests', { status: 429 });
      }
      return new Response(
        JSON.stringify({
          elements: [
            {
              type: 'node',
              id: 55,
              lat: 3.14,
              lon: 101.69,
              tags: { name: 'Farmasi Sihat', amenity: 'pharmacy', phone: '03-4251 0000' },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    };

    const res = await searchOverpassLeads(3.139, 101.6869, 3000, ['pharmacy'], 'KL', mockFetch);
    expect(calls).toEqual([OVERPASS_ENDPOINTS[0], OVERPASS_ENDPOINTS[1]]);
    expect(res.endpointUsed).toBe(OVERPASS_ENDPOINTS[1]);
    expect(res.leads).toHaveLength(1);
    expect(res.leads[0]?.businessName).toBe('Farmasi Sihat');
  });

  it('looks up Malaysian towns via Nominatim countrycodes=my', async () => {
    let requestedUrl = '';
    const mockFetch: typeof fetch = async (input) => {
      requestedUrl = String(input);
      return new Response(
        JSON.stringify([
          { lat: '3.049', lon: '101.585', display_name: 'Subang Jaya, Selangor, Malaysia' },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    };

    const loc = await lookupMalaysiaTown('Subang Jaya', mockFetch);
    expect(requestedUrl).toContain('countrycodes=my');
    expect(loc?.lat).toBeCloseTo(3.049, 3);
    expect(loc?.displayName).toContain('Subang Jaya');
  });
});

describe('Smart Paste parser', () => {
  it('extracts business name, phone, email, website, address, area, and category', () => {
    const raw = [
      'Klinik Pergigian Harmoni',
      'PIC: Dr. Nadia',
      'No. 18, Jalan SS15/4, 47500 Subang Jaya, Selangor',
      'Tel: 03-5631 0000',
      'Email: hello@example.com',
      'www.harmoni-dental-example.my',
    ].join('\n');

    const parsed = parseSmartPaste(raw);
    expect(parsed.businessName).toBe('Klinik Pergigian Harmoni');
    expect(parsed.picName).toBe('Dr. Nadia');
    expect(parsed.category).toBe('dental');
    expect(parsed.phone).toContain('03-5631');
    expect(parsed.email).toBe('hello@example.com');
    expect(parsed.website).toBe('https://www.harmoni-dental-example.my');
    expect(parsed.area).toBe('Subang Jaya');
    expect(parsed.address).toContain('Jalan SS15/4');
    expect(parsed.source).toBe('smart-paste');
  });

  it('parses raw highlighted Google Maps panel text including wa.me links and Plus Codes', () => {
    const rawGmaps = [
      'Sample Dress Rental Kuala Lumpur',
      '4.9(80)',
      'Clothing store',
      'Overview',
      'Reviews',
      'About',
      'Directions',
      'Save',
      'Nearby',
      'Send to phone',
      'Share',
      '·',
      'Delivery',
      '',
      'Tingkat 2, 42-2, Lor Dataran Wangsa, Wangsa Melawati, 53300 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur',
      '',
      'Closed · Opens 10:30 am Wed',
      '[wa.me](http://wa.me/601100000000)',
      '',
      '6P5V+M4 Kuala Lumpur, Federal Territory of Kuala Lumpur',
      '',
      'Your Maps history',
      'Add a label',
    ].join('\n');

    const parsed = parseSmartPaste(rawGmaps);
    expect(parsed.businessName).toBe('Sample Dress Rental Kuala Lumpur');
    expect(parsed.category).toBe('retail');
    expect(parsed.phone).toContain('011');
    expect(parsed.area).toBe('Wangsa Melawati');
    expect(parsed.address).toContain('Lor Dataran Wangsa');
    expect(parsed.address).not.toContain('6P5V+M4');
    expect(parsed.mapsUrl).toContain('Sample%20Dress%20Rental%20Kuala%20Lumpur');
  });
});
