import { BUSINESS_CATEGORIES, CATEGORY_MAP } from '../data';
import type { CategoryKey } from '../types';
import type { NewLeadInput } from './leads';
import { normalizeMyPhone } from './phone';

export const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
] as const;

export const KL_DEFAULT_CENTER = { lat: 3.139, lng: 101.6869 };

export interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export interface OverpassResponse {
  elements?: OsmElement[];
}

export interface OsmLeadCandidate extends NewLeadInput {
  osmId: string;
  lat: number | null;
  lng: number | null;
  hasPhone: boolean;
}

export interface NominatimLocation {
  lat: number;
  lng: number;
  displayName: string;
}

export function buildOverpassQuery(
  lat: number,
  lng: number,
  radiusMeters: number,
  categories: CategoryKey[],
): string {
  const safeRadius = Math.max(500, Math.min(25_000, Math.round(radiusMeters)));
  const clauses: string[] = [];

  for (const catKey of categories) {
    const cat = CATEGORY_MAP[catKey];
    if (!cat || cat.osmTags.length === 0) continue;
    for (const tag of cat.osmTags) {
      clauses.push(
        `nwr["${tag.key}"="${tag.value}"](around:${safeRadius},${lat.toFixed(6)},${lng.toFixed(6)});`,
      );
    }
  }

  return `[out:json][timeout:25];\n(\n  ${clauses.join('\n  ')}\n);\nout center tags;`;
}

export function inferCategoryFromOsmTags(tags: Record<string, string>): CategoryKey {
  for (const cat of BUSINESS_CATEGORIES) {
    for (const filter of cat.osmTags) {
      if (tags[filter.key] === filter.value) {
        return cat.key;
      }
    }
  }
  return 'other';
}

export function parseOverpassResponse(
  data: OverpassResponse,
  fallbackArea = 'Malaysia',
): OsmLeadCandidate[] {
  const elements = data.elements ?? [];
  const results: OsmLeadCandidate[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = (tags.name || tags['name:en'] || tags['name:ms'] || '').trim();
    if (!name) continue;

    const lat = el.lat ?? el.center?.lat ?? null;
    const lng = el.lon ?? el.center?.lon ?? null;

    const rawPhone = (
      tags.phone ||
      tags['contact:phone'] ||
      tags['contact:mobile'] ||
      tags.mobile ||
      ''
    )
      .split(';')[0]
      ?.trim() ?? '';

    const norm = normalizeMyPhone(rawPhone);
    const email = (tags.email || tags['contact:email'] || '').trim();
    const website = (tags.website || tags['contact:website'] || '').trim();

    const addressParts = [
      tags['addr:housenumber'],
      tags['addr:street'],
      tags['addr:suburb'],
      tags['addr:postcode'],
      tags['addr:city'],
    ].filter(Boolean);
    const address = (tags['addr:full'] || addressParts.join(', ')).trim();
    const area = (
      tags['addr:suburb'] ||
      tags['addr:city'] ||
      tags['addr:district'] ||
      fallbackArea
    ).trim();

    const category = inferCategoryFromOsmTags(tags);
    const mapsUrl =
      lat !== null && lng !== null
        ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
        : `https://www.google.com/maps/search/${encodeURIComponent(`${name} ${area}`)}`;

    results.push({
      osmId: `${el.type}/${el.id}`,
      businessName: name,
      picName: '',
      phone: norm.isValid ? norm.display : rawPhone,
      email,
      address,
      area,
      lat,
      lng,
      category,
      stage: 'cold',
      notes: '',
      mapsUrl,
      website,
      source: 'osm',
      hasPhone: Boolean(norm.e164 || rawPhone),
    });
  }

  return results;
}

export async function searchOverpassLeads(
  lat: number,
  lng: number,
  radiusMeters: number,
  categories: CategoryKey[],
  fallbackArea: string,
  fetchFn: typeof fetch = fetch,
): Promise<{ leads: OsmLeadCandidate[]; endpointUsed: string }> {
  const query = buildOverpassQuery(lat, lng, radiusMeters, categories);
  let lastError: Error | null = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    try {
      const response = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = (await response.json()) as OverpassResponse;
      return {
        leads: parseOverpassResponse(json, fallbackArea),
        endpointUsed: endpoint,
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Overpass request failed');
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error('All Overpass endpoints failed');
}

export async function lookupMalaysiaTown(
  query: string,
  fetchFn: typeof fetch = fetch,
): Promise<NominatimLocation | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const url =
    `https://nominatim.openstreetmap.org/search?format=json&countrycodes=my&limit=1&q=` +
    encodeURIComponent(trimmed);

  const response = await fetchFn(url, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Nominatim HTTP ${response.status}`);
  }

  const data = (await response.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;

  const first = data[0];
  if (!first) return null;

  return {
    lat: Number(first.lat),
    lng: Number(first.lon),
    displayName: first.display_name,
  };
}
