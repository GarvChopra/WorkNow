import type { LocationOption } from "@/types/domain";

// Delhi is the initial operational city for MVP v1.
// Other cities are clearly labelled demonstration locations for New City Mode.
export const CURATED_LOCATIONS: LocationOption[] = [
  {
    id: "loc-del-civil-lines",
    city: "Delhi",
    locality: "Civil Lines",
    state: "Delhi",
    latitude: 28.6814,
    longitude: 77.2226,
    isOperational: true,
    isDemoLocation: false,
  },
  {
    id: "loc-del-kamla-nagar",
    city: "Delhi",
    locality: "Kamla Nagar",
    state: "Delhi",
    latitude: 28.6805,
    longitude: 77.2044,
    isOperational: true,
    isDemoLocation: false,
  },
  {
    id: "loc-del-mukherjee-nagar",
    city: "Delhi",
    locality: "Mukherjee Nagar",
    state: "Delhi",
    latitude: 28.7048,
    longitude: 77.2131,
    isOperational: true,
    isDemoLocation: false,
  },
  {
    id: "loc-del-karol-bagh",
    city: "Delhi",
    locality: "Karol Bagh",
    state: "Delhi",
    latitude: 28.6519,
    longitude: 77.1909,
    isOperational: true,
    isDemoLocation: false,
  },
  {
    id: "loc-del-laxmi-nagar",
    city: "Delhi",
    locality: "Laxmi Nagar",
    state: "Delhi",
    latitude: 28.6304,
    longitude: 77.2773,
    isOperational: true,
    isDemoLocation: false,
  },
  {
    id: "loc-del-rohini",
    city: "Delhi",
    locality: "Rohini Sector 7",
    state: "Delhi",
    latitude: 28.7041,
    longitude: 77.118,
    isOperational: true,
    isDemoLocation: false,
  },
  {
    id: "loc-del-saket",
    city: "Delhi",
    locality: "Saket",
    state: "Delhi",
    latitude: 28.5245,
    longitude: 77.2066,
    isOperational: true,
    isDemoLocation: false,
  },
  // Clearly labelled Demo Relocation Cities
  {
    id: "loc-pat-kankarbagh",
    city: "Patna",
    locality: "Kankarbagh",
    state: "Bihar",
    latitude: 25.5941,
    longitude: 85.1583,
    isOperational: false,
    isDemoLocation: true,
  },
  {
    id: "loc-pat-boring-road",
    city: "Patna",
    locality: "Boring Road",
    state: "Bihar",
    latitude: 25.6155,
    longitude: 85.1187,
    isOperational: false,
    isDemoLocation: true,
  },
  {
    id: "loc-noi-sec62",
    city: "Noida",
    locality: "Sector 62",
    state: "Uttar Pradesh",
    latitude: 28.6279,
    longitude: 77.3649,
    isOperational: false,
    isDemoLocation: true,
  },
  {
    id: "loc-ggn-dlf3",
    city: "Gurugram",
    locality: "DLF Phase 3",
    state: "Haryana",
    latitude: 28.4946,
    longitude: 77.0954,
    isOperational: false,
    isDemoLocation: true,
  },
  {
    id: "loc-jai-malviya",
    city: "Jaipur",
    locality: "Malviya Nagar",
    state: "Rajasthan",
    latitude: 26.8549,
    longitude: 75.8243,
    isOperational: false,
    isDemoLocation: true,
  },
];

export function getDistinctCities(): Array<{
  city: string;
  state: string;
  isOperational: boolean;
  isDemoLocation: boolean;
  localities: LocationOption[];
}> {
  const map = new Map<string, LocationOption[]>();
  for (const loc of CURATED_LOCATIONS) {
    const list = map.get(loc.city) ?? [];
    list.push(loc);
    map.set(loc.city, list);
  }
  return Array.from(map.entries()).map(([city, localities]) => ({
    city,
    state: localities[0].state,
    isOperational: localities[0].isOperational,
    isDemoLocation: localities[0].isDemoLocation,
    localities,
  }));
}

export function resolveCoordinates(city: string, locality: string): {
  latitude: number;
  longitude: number;
  matchedLocation?: LocationOption;
} {
  const exact = CURATED_LOCATIONS.find(
    (l) =>
      l.city.toLowerCase() === city.toLowerCase() &&
      l.locality.toLowerCase() === locality.toLowerCase()
  );
  if (exact) {
    return { latitude: exact.latitude, longitude: exact.longitude, matchedLocation: exact };
  }
  const cityMatch = CURATED_LOCATIONS.find((l) => l.city.toLowerCase() === city.toLowerCase());
  if (cityMatch) {
    return { latitude: cityMatch.latitude, longitude: cityMatch.longitude, matchedLocation: cityMatch };
  }
  // Fallback to Delhi Civil Lines coordinates
  return { latitude: 28.6814, longitude: 77.2226 };
}
