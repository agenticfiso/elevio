// Preference analysis and AI-powered recommendations
import {
  Group,
  Preferences,
  AnalysisResult,
  DateRange,
  Interest,
  TravelProposal,
  ConflictItem,
} from "@/types";
import { v4 as uuid } from "uuid";

// Find overlapping date ranges across all members
function findDateOverlaps(allAvailability: DateRange[][]): DateRange[] {
  if (allAvailability.length === 0) return [];

  // Flatten and find common windows
  const overlaps: DateRange[] = [];

  // Get all possible date ranges from first member
  let candidates = allAvailability[0] || [];

  for (let i = 1; i < allAvailability.length; i++) {
    const memberRanges = allAvailability[i];
    const newCandidates: DateRange[] = [];

    for (const candidate of candidates) {
      for (const range of memberRanges) {
        const overlapStart = new Date(
          Math.max(
            new Date(candidate.start).getTime(),
            new Date(range.start).getTime()
          )
        );
        const overlapEnd = new Date(
          Math.min(
            new Date(candidate.end).getTime(),
            new Date(range.end).getTime()
          )
        );

        if (overlapStart < overlapEnd) {
          // At least 3 days overlap
          const diffDays =
            (overlapEnd.getTime() - overlapStart.getTime()) /
            (1000 * 60 * 60 * 24);
          if (diffDays >= 3) {
            newCandidates.push({
              start: overlapStart.toISOString().split("T")[0],
              end: overlapEnd.toISOString().split("T")[0],
            });
          }
        }
      }
    }
    candidates = newCandidates;
  }

  overlaps.push(...candidates);
  return overlaps;
}

// Find dates where most (but not necessarily all) members are available
function findBestDateWindows(
  preferences: Preferences[]
): { range: DateRange; availableCount: number; unavailableMembers: string[] }[] {
  const windows: {
    range: DateRange;
    availableCount: number;
    unavailableMembers: string[];
  }[] = [];

  // First try perfect overlaps
  const allAvail = preferences.map((p) => p.availability);
  const perfectOverlaps = findDateOverlaps(allAvail);

  if (perfectOverlaps.length > 0) {
    for (const range of perfectOverlaps) {
      windows.push({
        range,
        availableCount: preferences.length,
        unavailableMembers: [],
      });
    }
    return windows;
  }

  // If no perfect overlap, try removing one member at a time
  for (let skip = 0; skip < preferences.length; skip++) {
    const subset = preferences.filter((_, i) => i !== skip);
    const subsetAvail = subset.map((p) => p.availability);
    const overlaps = findDateOverlaps(subsetAvail);

    for (const range of overlaps) {
      windows.push({
        range,
        availableCount: subset.length,
        unavailableMembers: [preferences[skip].memberId],
      });
    }
  }

  // Sort by most available members
  windows.sort((a, b) => b.availableCount - a.availableCount);
  return windows.slice(0, 5);
}

// Analyze all preferences and generate summary
export function analyzePreferences(group: Group): AnalysisResult {
  const prefs = group.preferences;

  // Date overlaps
  const allAvailability = prefs.map((p) => p.availability);
  const dateOverlaps = findDateOverlaps(allAvailability);

  // Budget
  const budgets = prefs.map((p) => ({ min: p.budgetMin, max: p.budgetMax }));
  const budgetRange = {
    min: Math.max(...budgets.map((b) => b.min)),
    max: Math.min(...budgets.map((b) => b.max)),
    average:
      budgets.reduce((sum, b) => sum + (b.min + b.max) / 2, 0) / budgets.length,
  };

  // Top interests
  const interestCounts = new Map<Interest, number>();
  for (const pref of prefs) {
    for (const interest of pref.interests) {
      interestCounts.set(interest, (interestCounts.get(interest) || 0) + 1);
    }
  }
  const topInterests = Array.from(interestCounts.entries())
    .map(([interest, count]) => ({ interest, count }))
    .sort((a, b) => b.count - a.count);

  // Top destinations
  const destCounts = new Map<string, number>();
  for (const pref of prefs) {
    for (const dest of pref.destinations) {
      const normalized = dest.toLowerCase().trim();
      destCounts.set(normalized, (destCounts.get(normalized) || 0) + 1);
    }
  }
  const topDestinations = Array.from(destCounts.entries())
    .map(([destination, count]) => ({ destination, count }))
    .sort((a, b) => b.count - a.count);

  // Conflicts
  const conflicts: ConflictItem[] = [];

  if (dateOverlaps.length === 0) {
    conflicts.push({
      type: "date",
      description:
        "Kein gemeinsames Datum gefunden, an dem alle Teilnehmer verfügbar sind.",
      affectedMembers: prefs.map((p) => p.memberId),
      severity: "high",
    });
  }

  if (budgetRange.min > budgetRange.max) {
    conflicts.push({
      type: "budget",
      description:
        "Die Budgetvorstellungen überschneiden sich nicht – einige möchten mehr ausgeben, andere weniger.",
      affectedMembers: prefs.map((p) => p.memberId),
      severity: "medium",
    });
  }

  const allConstraints = prefs.flatMap((p) =>
    p.constraints.map((c) => ({ constraint: c, memberId: p.memberId }))
  );
  if (allConstraints.length > 0) {
    conflicts.push({
      type: "constraint",
      description: `Es gibt ${allConstraints.length} Einschränkungen zu berücksichtigen.`,
      affectedMembers: allConstraints.map((c) => c.memberId),
      severity: "low",
    });
  }

  return {
    dateOverlaps,
    budgetRange,
    topInterests,
    topDestinations,
    conflicts,
    memberCount: group.members.length,
    surveyCompletion:
      (prefs.length / Math.max(group.members.length, 1)) * 100,
  };
}

// Destination database for generating proposals
const DESTINATIONS = [
  {
    name: "Barcelona",
    country: "Spanien",
    interests: ["beach", "party", "culture", "food", "city"] as Interest[],
    avgBudget: 800,
    highlights: [
      "Sagrada Familia",
      "Strand Barceloneta",
      "Las Ramblas",
      "Tapas-Tour",
    ],
  },
  {
    name: "Lissabon",
    country: "Portugal",
    interests: ["beach", "culture", "food", "party", "city"] as Interest[],
    avgBudget: 650,
    highlights: [
      "Alfama-Viertel",
      "Pastéis de Belém",
      "Surfstrände",
      "Nachtleben Bairro Alto",
    ],
  },
  {
    name: "Mallorca",
    country: "Spanien",
    interests: ["beach", "party", "nature", "food"] as Interest[],
    avgBudget: 700,
    highlights: [
      "Cala Millor",
      "Serra de Tramuntana",
      "Palma Altstadt",
      "Strandclubs",
    ],
  },
  {
    name: "Kreta",
    country: "Griechenland",
    interests: ["beach", "culture", "nature", "food"] as Interest[],
    avgBudget: 600,
    highlights: [
      "Elafonisi Beach",
      "Knossos Palast",
      "Samaria-Schlucht",
      "Griechische Küche",
    ],
  },
  {
    name: "Amsterdam",
    country: "Niederlande",
    interests: ["culture", "party", "city", "food"] as Interest[],
    avgBudget: 900,
    highlights: [
      "Grachtenfahrt",
      "Rijksmuseum",
      "Vondelpark",
      "Nachtleben",
    ],
  },
  {
    name: "Split",
    country: "Kroatien",
    interests: ["beach", "culture", "nature", "adventure"] as Interest[],
    avgBudget: 550,
    highlights: [
      "Diokletianpalast",
      "Inseln Hvar & Brač",
      "Krka Wasserfälle",
      "Altstadt",
    ],
  },
  {
    name: "Innsbruck",
    country: "Österreich",
    interests: ["nature", "skiing", "culture", "adventure"] as Interest[],
    avgBudget: 750,
    highlights: [
      "Nordkette",
      "Altstadt",
      "Skigebiete",
      "Wanderwege",
    ],
  },
  {
    name: "Prag",
    country: "Tschechien",
    interests: ["culture", "party", "city", "food"] as Interest[],
    avgBudget: 450,
    highlights: [
      "Karlsbrücke",
      "Prager Burg",
      "Craft-Bier-Szene",
      "Nachtleben",
    ],
  },
  {
    name: "Marrakech",
    country: "Marokko",
    interests: ["culture", "food", "adventure", "wellness"] as Interest[],
    avgBudget: 500,
    highlights: [
      "Medina & Souks",
      "Jardin Majorelle",
      "Hammam",
      "Marokkanische Küche",
    ],
  },
  {
    name: "Island (Reykjavik)",
    country: "Island",
    interests: ["nature", "adventure", "wellness"] as Interest[],
    avgBudget: 1200,
    highlights: [
      "Nordlichter",
      "Blaue Lagune",
      "Golden Circle",
      "Gletscherwanderung",
    ],
  },
  {
    name: "Bali",
    country: "Indonesien",
    interests: ["beach", "culture", "wellness", "nature", "food"] as Interest[],
    avgBudget: 900,
    highlights: [
      "Reisterrassen Ubud",
      "Tempel",
      "Surfstrände",
      "Yoga-Retreats",
    ],
  },
  {
    name: "Budapest",
    country: "Ungarn",
    interests: ["culture", "party", "wellness", "city", "food"] as Interest[],
    avgBudget: 400,
    highlights: [
      "Thermalbäder",
      "Ruinenbars",
      "Parlament",
      "Donau-Promenade",
    ],
  },
];

// Score a destination based on group preferences
function scoreDestination(
  dest: (typeof DESTINATIONS)[0],
  prefs: Preferences[],
  analysis: AnalysisResult
): number {
  let score = 0;

  // Interest match (0-40 points)
  const groupInterests = prefs.flatMap((p) => p.interests);
  const matchingInterests = dest.interests.filter((i) =>
    groupInterests.includes(i)
  );
  score += (matchingInterests.length / Math.max(groupInterests.length, 1)) * 40;

  // Budget compatibility (0-30 points)
  const avgBudget = analysis.budgetRange.average;
  if (dest.avgBudget <= avgBudget) {
    score += 30;
  } else if (dest.avgBudget <= avgBudget * 1.2) {
    score += 20;
  } else if (dest.avgBudget <= avgBudget * 1.5) {
    score += 10;
  }

  // Destination preference match (0-30 points)
  const destMentioned = prefs.some(
    (p) =>
      p.destinations.some(
        (d) =>
          d.toLowerCase().includes(dest.name.toLowerCase()) ||
          d.toLowerCase().includes(dest.country.toLowerCase())
      ) ||
      p.regions.some(
        (r) =>
          r.toLowerCase().includes(dest.country.toLowerCase()) ||
          dest.country.toLowerCase().includes(r.toLowerCase())
      )
  );
  if (destMentioned) score += 30;

  // Check constraints (penalties)
  const noFlyMembers = prefs.filter((p) =>
    p.constraints.some((c) => c.toLowerCase().includes("kein flug") || c.toLowerCase().includes("no fly"))
  );
  if (noFlyMembers.length > 0 && dest.avgBudget > 800) {
    score -= 20; // Long-haul destination penalty for no-fly
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

// Generate travel proposals using analysis
export function generateProposals(group: Group): TravelProposal[] {
  const analysis = analyzePreferences(group);
  const prefs = group.preferences;
  const dateWindows = findBestDateWindows(prefs);

  // Score all destinations
  const scored = DESTINATIONS.map((dest) => ({
    dest,
    score: scoreDestination(dest, prefs, analysis),
  })).sort((a, b) => b.score - a.score);

  // Take top 3 destinations
  const topDests = scored.slice(0, 3);
  const bestDate =
    dateWindows[0]?.range ||
    analysis.dateOverlaps[0] || {
      start: new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0],
      end: new Date(Date.now() + 67 * 86400000).toISOString().split("T")[0],
    };

  return topDests.map((item, index) => {
    const dateWindow = dateWindows[index] || dateWindows[0];
    const dateRange = dateWindow?.range || bestDate;
    const unavailable = dateWindow?.unavailableMembers || [];

    // Generate mock flight options
    const flights = [
      {
        id: uuid(),
        airline: ["Lufthansa", "Ryanair", "EasyJet", "Eurowings"][
          Math.floor(Math.random() * 4)
        ],
        departureCity: "Berlin",
        arrivalCity: item.dest.name,
        departureTime: `${dateRange.start}T08:00:00`,
        arrivalTime: `${dateRange.start}T11:00:00`,
        price: Math.round(item.dest.avgBudget * 0.25 + Math.random() * 100),
        currency: "EUR",
        stops: Math.random() > 0.6 ? 1 : 0,
        bookingUrl: `https://www.skyscanner.de/transport/fluge/ber/${item.dest.name.toLowerCase().slice(0, 3)}`,
      },
      {
        id: uuid(),
        airline: ["KLM", "TAP", "Wizz Air", "Austrian"][
          Math.floor(Math.random() * 4)
        ],
        departureCity: "München",
        arrivalCity: item.dest.name,
        departureTime: `${dateRange.start}T14:00:00`,
        arrivalTime: `${dateRange.start}T17:00:00`,
        price: Math.round(item.dest.avgBudget * 0.2 + Math.random() * 80),
        currency: "EUR",
        stops: 0,
        bookingUrl: `https://www.skyscanner.de/transport/fluge/muc/${item.dest.name.toLowerCase().slice(0, 3)}`,
      },
    ];

    // Generate mock accommodation options
    const accommodations = [
      {
        id: uuid(),
        name: `${item.dest.name} Central Apartment`,
        type: "apartment" as const,
        pricePerNight: Math.round(item.dest.avgBudget * 0.08),
        currency: "EUR",
        rating: 4.2 + Math.random() * 0.7,
        reviewCount: Math.floor(100 + Math.random() * 500),
        maxGuests: 8,
        amenities: ["WLAN", "Küche", "Waschmaschine", "Balkon"],
        imageUrl: "",
        bookingUrl: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(item.dest.name)}`,
      },
      {
        id: uuid(),
        name: `${item.dest.name} Beach Villa`,
        type: "villa" as const,
        pricePerNight: Math.round(item.dest.avgBudget * 0.15),
        currency: "EUR",
        rating: 4.5 + Math.random() * 0.4,
        reviewCount: Math.floor(50 + Math.random() * 200),
        maxGuests: 16,
        amenities: ["Pool", "Garten", "WLAN", "Küche", "BBQ", "Parkplatz"],
        imageUrl: "",
        bookingUrl: `https://www.airbnb.de/s/${encodeURIComponent(item.dest.name)}`,
      },
    ];

    const dateCompat = dateWindow
      ? Math.round(
          (dateWindow.availableCount / Math.max(prefs.length, 1)) * 100
        )
      : 100;

    // Build reasoning
    const interestMatch = item.dest.interests
      .filter((i) => prefs.some((p) => p.interests.includes(i)))
      .map((i) => {
        const labels: Record<string, string> = {
          beach: "Strand",
          party: "Party",
          culture: "Kultur",
          nature: "Natur",
          adventure: "Abenteuer",
          food: "Essen",
          wellness: "Wellness",
          skiing: "Skifahren",
          city: "Städtereise",
        };
        return labels[i] || i;
      });

    const reasoning =
      `${item.dest.name} wurde als Top-${index + 1}-Vorschlag ausgewählt, ` +
      `weil es gut zu den Gruppeninteressen passt (${interestMatch.join(", ")}). ` +
      `Das geschätzte Budget von ~${item.dest.avgBudget}€ pro Person liegt ${
        item.dest.avgBudget <= analysis.budgetRange.average
          ? "innerhalb"
          : "leicht über"
      } dem Gruppendurchschnitt. ` +
      (dateCompat === 100
        ? "Alle Teilnehmer sind im gewählten Zeitraum verfügbar."
        : `${dateCompat}% der Teilnehmer können in diesem Zeitraum.`);

    return {
      id: uuid(),
      rank: index + 1,
      destination: item.dest.name,
      country: item.dest.country,
      dateRange,
      estimatedBudgetPerPerson: item.dest.avgBudget,
      reasoning,
      highlights: item.dest.highlights,
      flights,
      accommodations,
      matchScore: item.score,
      dateCompatibility: dateCompat,
      membersUnavailable: unavailable,
    };
  });
}
