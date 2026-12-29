import type { Lead } from '../types';

export interface RouteStop {
  lead: Lead;
  legKm: number;
  cumulativeKm: number;
  wazeUrl: string;
  mapsUrl: string;
}

export interface FieldRoutePlan {
  stops: RouteStop[];
  totalKm: number;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildFieldRoute(
  leads: Lead[],
  startLat: number,
  startLng: number,
  includeColdWalkIns = false,
): FieldRoutePlan {
  const allowedStages = includeColdWalkIns
    ? new Set(['appt', 'follow', 'info', 'pic', 'cold'])
    : new Set(['appt', 'follow']);

  const remaining = leads.filter(
    (l) =>
      !l.doNotCall &&
      l.lat !== null &&
      l.lng !== null &&
      allowedStages.has(l.stage),
  );

  const stops: RouteStop[] = [];
  let curLat = startLat;
  let curLng = startLng;
  let cumulativeKm = 0;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < remaining.length; i += 1) {
      const candidate = remaining[i]!;
      const dist = haversineKm(curLat, curLng, candidate.lat!, candidate.lng!);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    const next = remaining.splice(bestIdx, 1)[0]!;
    const legKm = Math.round(bestDist * 10) / 10;
    cumulativeKm = Math.round((cumulativeKm + legKm) * 10) / 10;

    stops.push({
      lead: next,
      legKm,
      cumulativeKm,
      wazeUrl: `https://waze.com/ul?ll=${next.lat},${next.lng}&navigate=yes`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${next.businessName} ${next.area || 'Malaysia'}`.trim())}`,
    });

    curLat = next.lat!;
    curLng = next.lng!;
  }

  return { stops, totalKm: cumulativeKm };
}
