import { CURATED_LOCATIONS } from "@/config/locations";
import type { LocationOption } from "@/types/domain";

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Computes straight-line Haversine distance in kilometers, rounded to 1 decimal place.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

/**
 * Finds the nearest curated locality to a given GPS coordinate pair.
 */
export function findNearestCuratedLocation(
  latitude: number,
  longitude: number
): { location: LocationOption; distanceKm: number } {
  let best = CURATED_LOCATIONS[0];
  let bestDist = calculateDistanceKm(latitude, longitude, best.latitude, best.longitude);

  for (let i = 1; i < CURATED_LOCATIONS.length; i++) {
    const loc = CURATED_LOCATIONS[i];
    const dist = calculateDistanceKm(latitude, longitude, loc.latitude, loc.longitude);
    if (dist < bestDist) {
      best = loc;
      bestDist = dist;
    }
  }
  return { location: best, distanceKm: bestDist };
}
