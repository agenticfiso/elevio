// AI Agent for chat-based preference collection
// Uses structured prompts to simulate AI conversation
// Replace with actual LLM API call (OpenAI, Anthropic) in production

import { Preferences, Interest, ChatMessage } from "@/types";
import { v4 as uuid } from "uuid";

interface ConversationState {
  step:
    | "greeting"
    | "dates"
    | "budget"
    | "destinations"
    | "interests"
    | "constraints"
    | "summary"
    | "done";
  collectedData: Partial<Preferences>;
}

const states = new Map<string, ConversationState>();

function getState(memberId: string, groupId: string): ConversationState {
  const key = `${groupId}:${memberId}`;
  if (!states.has(key)) {
    states.set(key, {
      step: "greeting",
      collectedData: { memberId },
    });
  }
  return states.get(key)!;
}

function setState(
  memberId: string,
  groupId: string,
  state: ConversationState
) {
  states.set(`${groupId}:${memberId}`, state);
}

// Parse date ranges from natural language
function parseDateRanges(input: string): { start: string; end: string }[] {
  const ranges: { start: string; end: string }[] = [];

  // Pattern: DD.MM.YYYY - DD.MM.YYYY or DD.MM - DD.MM.YYYY
  const datePattern =
    /(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?\s*[-–bis]+\s*(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?/g;
  let match;

  while ((match = datePattern.exec(input)) !== null) {
    const year1 = match[3]
      ? match[3].length === 2
        ? `20${match[3]}`
        : match[3]
      : "2026";
    const year2 = match[6]
      ? match[6].length === 2
        ? `20${match[6]}`
        : match[6]
      : year1;

    ranges.push({
      start: `${year1}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`,
      end: `${year2}-${match[5].padStart(2, "0")}-${match[4].padStart(2, "0")}`,
    });
  }

  // Pattern: YYYY-MM-DD to YYYY-MM-DD
  const isoPattern =
    /(\d{4}-\d{2}-\d{2})\s*[-–to bis]+\s*(\d{4}-\d{2}-\d{2})/g;
  while ((match = isoPattern.exec(input)) !== null) {
    ranges.push({ start: match[1], end: match[2] });
  }

  // If nothing matched, try month names
  if (ranges.length === 0) {
    const months: Record<string, string> = {
      januar: "01", februar: "02", märz: "03", april: "04",
      mai: "05", juni: "06", juli: "07", august: "08",
      september: "09", oktober: "10", november: "11", dezember: "12",
      jan: "01", feb: "02", mar: "03", apr: "04",
      jun: "06", jul: "07", aug: "08", sep: "09", okt: "10", nov: "11", dez: "12",
    };

    for (const [name, num] of Object.entries(months)) {
      if (input.toLowerCase().includes(name)) {
        ranges.push({
          start: `2026-${num}-01`,
          end: `2026-${num}-28`,
        });
      }
    }
  }

  return ranges;
}

// Parse budget from text
function parseBudget(input: string): { min: number; max: number } | null {
  const rangeMatch = input.match(/(\d+)\s*[-–bis]+\s*(\d+)/);
  if (rangeMatch) {
    return { min: parseInt(rangeMatch[1]), max: parseInt(rangeMatch[2]) };
  }

  const singleMatch = input.match(/(\d+)/);
  if (singleMatch) {
    const val = parseInt(singleMatch[1]);
    return { min: Math.round(val * 0.7), max: val };
  }

  return null;
}

// Parse interests from text
function parseInterests(input: string): Interest[] {
  const lower = input.toLowerCase();
  const interests: Interest[] = [];

  const keywords: Record<Interest, string[]> = {
    beach: ["strand", "meer", "beach", "sonne", "baden"],
    party: ["party", "feiern", "nachtleben", "clubs", "ausgehen", "nightlife"],
    culture: ["kultur", "museum", "geschichte", "sightseeing", "architektur"],
    nature: ["natur", "wandern", "berge", "wald", "outdoor"],
    adventure: ["abenteuer", "sport", "action", "surfen", "tauchen", "klettern"],
    food: ["essen", "food", "kulinarisch", "restaurant", "kochen", "street food"],
    wellness: ["wellness", "spa", "entspannung", "yoga", "massage"],
    skiing: ["ski", "snowboard", "winter", "schnee"],
    city: ["stadt", "city", "städte", "urban", "shopping"],
  };

  for (const [interest, words] of Object.entries(keywords)) {
    if (words.some((w) => lower.includes(w))) {
      interests.push(interest as Interest);
    }
  }

  return interests;
}

export function processMessage(
  memberId: string,
  groupId: string,
  memberName: string,
  userMessage: string
): { response: string; preferences?: Preferences } {
  const state = getState(memberId, groupId);

  let response = "";
  let completed = false;

  switch (state.step) {
    case "greeting": {
      response =
        `Hallo ${memberName}! 👋 Ich bin dein KI-Reiseassistent und helfe euch, den perfekten Gruppenurlaub zu planen.\n\n` +
        `Lass uns mit deiner **Verfügbarkeit** starten. Wann hast du Zeit für einen Urlaub? ` +
        `Gib mir bitte einen oder mehrere Zeiträume an.\n\n` +
        `_Beispiel: "15.06.2026 - 30.06.2026" oder "Juli und August"_`;
      state.step = "dates";
      break;
    }

    case "dates": {
      const ranges = parseDateRanges(userMessage);
      if (ranges.length > 0) {
        state.collectedData.availability = ranges;
        state.collectedData.flexibleDates =
          userMessage.toLowerCase().includes("flexibel") ||
          userMessage.toLowerCase().includes("egal");

        const dateStr = ranges
          .map((r) => `${r.start} bis ${r.end}`)
          .join(", ");
        response =
          `Perfekt, ich habe notiert: **${dateStr}**${state.collectedData.flexibleDates ? " (flexibel)" : ""}.\n\n` +
          `Jetzt zum **Budget**: Wie viel möchtest du maximal für den gesamten Urlaub ausgeben (pro Person, inklusive Flug & Unterkunft)?\n\n` +
          `_Beispiel: "500-800€" oder "maximal 1000€"_`;
        state.step = "budget";
      } else {
        response =
          `Ich konnte leider keine Daten erkennen. Bitte gib deine Verfügbarkeit in einem Format wie "15.06 - 30.06.2026" oder "Juli" an.`;
      }
      break;
    }

    case "budget": {
      const budget = parseBudget(userMessage);
      if (budget) {
        state.collectedData.budgetMin = budget.min;
        state.collectedData.budgetMax = budget.max;

        response =
          `Super, Budget **${budget.min}€ - ${budget.max}€** pro Person ist notiert! 💰\n\n` +
          `Hast du **Wunschziele oder Regionen** im Kopf? Oder soll ich basierend auf den Gruppeninteressen Vorschläge machen?\n\n` +
          `_Beispiel: "Spanien, Portugal" oder "irgendwo am Meer" oder "keine Präferenz"_`;
        state.step = "destinations";
      } else {
        response = `Bitte gib eine Zahl oder einen Bereich an, z.B. "500-800€" oder "maximal 1000€".`;
      }
      break;
    }

    case "destinations": {
      const lower = userMessage.toLowerCase();
      const destinations: string[] = [];
      const regions: string[] = [];

      if (
        lower.includes("keine") ||
        lower.includes("egal") ||
        lower.includes("offen")
      ) {
        // No preference
      } else {
        // Split by commas or "und"/"or"
        const parts = userMessage
          .split(/[,;]|\bund\b|\boder\b|\bor\b/i)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const part of parts) {
          if (part.length > 2) {
            // Could be destination or region
            if (
              ["europa", "asien", "südamerika", "mittelmeer", "karibik", "skandinavien", "meer", "berge"].some(
                (r) => part.toLowerCase().includes(r)
              )
            ) {
              regions.push(part);
            } else {
              destinations.push(part);
            }
          }
        }
      }

      state.collectedData.destinations = destinations;
      state.collectedData.regions = regions;

      const destStr =
        destinations.length > 0
          ? destinations.join(", ")
          : regions.length > 0
            ? regions.join(", ")
            : "offen für alles";

      response =
        `Notiert: **${destStr}** 🌍\n\n` +
        `Was für **Interessen** hast du für den Urlaub? Was möchtest du erleben?\n\n` +
        `Wähle aus: Strand 🏖️, Party 🎉, Kultur 🏛️, Natur 🌿, Abenteuer ⛰️, Essen 🍽️, Wellness 🧘, Skifahren ⛷️, Städtereise 🏙️\n\n` +
        `_Beispiel: "Strand und Party, aber auch gutes Essen"_`;
      state.step = "interests";
      break;
    }

    case "interests": {
      const interests = parseInterests(userMessage);
      if (interests.length > 0) {
        state.collectedData.interests = interests;

        const labels: Record<string, string> = {
          beach: "Strand 🏖️",
          party: "Party 🎉",
          culture: "Kultur 🏛️",
          nature: "Natur 🌿",
          adventure: "Abenteuer ⛰️",
          food: "Essen 🍽️",
          wellness: "Wellness 🧘",
          skiing: "Skifahren ⛷️",
          city: "Städtereise 🏙️",
        };
        const interestStr = interests.map((i) => labels[i]).join(", ");

        response =
          `Top! Deine Interessen: **${interestStr}**\n\n` +
          `Letzte Frage: Gibt es **Einschränkungen**, die ich beachten soll?\n\n` +
          `_Beispiel: "Kein Flug möglich", "Glutenunverträglichkeit", "Brauche Barrierefreiheit" oder "Keine Einschränkungen"_`;
        state.step = "constraints";
      } else {
        response = `Bitte nenne mindestens ein Interesse, z.B. "Strand und Kultur" oder "Party und Essen".`;
      }
      break;
    }

    case "constraints": {
      const lower = userMessage.toLowerCase();
      const constraints: string[] = [];

      if (lower.includes("keine") && (lower.includes("einschränk") || lower.includes("nein") || lower.includes("nichts"))) {
        // No constraints
      } else if (lower.length > 3) {
        constraints.push(userMessage.trim());
      }

      state.collectedData.constraints = constraints;
      state.collectedData.maxFlightHours = null;

      // Check for no-fly constraint
      if (
        constraints.some(
          (c) => c.toLowerCase().includes("kein flug") || c.toLowerCase().includes("no fly")
        )
      ) {
        state.collectedData.maxFlightHours = 0;
      }

      // Generate summary
      const data = state.collectedData;
      const dateStr = (data.availability || [])
        .map((r) => `${r.start} bis ${r.end}`)
        .join(", ");
      const interestLabels: Record<string, string> = {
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
      const interestStr = (data.interests || [])
        .map((i) => interestLabels[i])
        .join(", ");
      const destStr =
        [...(data.destinations || []), ...(data.regions || [])].join(", ") ||
        "Offen";

      response =
        `Perfekt, hier ist deine **Zusammenfassung**:\n\n` +
        `📅 **Verfügbarkeit:** ${dateStr}\n` +
        `💰 **Budget:** ${data.budgetMin}€ - ${data.budgetMax}€\n` +
        `🌍 **Ziele:** ${destStr}\n` +
        `⭐ **Interessen:** ${interestStr}\n` +
        `⚠️ **Einschränkungen:** ${constraints.length > 0 ? constraints.join(", ") : "Keine"}\n\n` +
        `Stimmt das so? Antworte mit **"Ja"** zum Bestätigen oder nenne mir, was ich ändern soll.`;
      state.step = "summary";
      break;
    }

    case "summary": {
      const lower = userMessage.toLowerCase();
      if (lower.includes("ja") || lower.includes("passt") || lower.includes("stimmt") || lower.includes("ok") || lower.includes("bestätig")) {
        state.step = "done";
        completed = true;

        response =
          `Vielen Dank, ${memberName}! ✅ Deine Präferenzen wurden gespeichert.\n\n` +
          `Sobald alle Teilnehmer ihre Angaben gemacht haben, werde ich die optimalen Reisevorschläge für eure Gruppe erstellen. ` +
          `Du kannst dann auf der Ergebnisseite die Vorschläge sehen und abstimmen! 🗳️`;
      } else {
        // Reset to let them redo
        state.step = "dates";
        response =
          `Kein Problem! Lass uns von vorne anfangen. Wann hast du Zeit für den Urlaub?\n\n` +
          `_Beispiel: "15.06.2026 - 30.06.2026"_`;
        state.collectedData = { memberId };
      }
      break;
    }

    case "done": {
      response =
        `Du hast deine Präferenzen bereits abgegeben! 🎉 Warte auf die anderen Teilnehmer oder schau dir die Ergebnisse an.`;
      break;
    }
  }

  setState(memberId, groupId, state);

  const preferences: Preferences | undefined = completed
    ? {
        memberId: state.collectedData.memberId!,
        availability: state.collectedData.availability || [],
        budgetMin: state.collectedData.budgetMin || 0,
        budgetMax: state.collectedData.budgetMax || 0,
        destinations: state.collectedData.destinations || [],
        regions: state.collectedData.regions || [],
        interests: state.collectedData.interests || [],
        constraints: state.collectedData.constraints || [],
        flexibleDates: state.collectedData.flexibleDates || false,
        maxFlightHours: state.collectedData.maxFlightHours || null,
      }
    : undefined;

  return { response, preferences };
}

// Get initial greeting message
export function getGreeting(memberName: string): ChatMessage {
  return {
    id: uuid(),
    role: "assistant",
    content:
      `Hallo ${memberName}! 👋 Ich bin dein KI-Reiseassistent und helfe euch, den perfekten Gruppenurlaub zu planen.\n\n` +
      `Lass uns mit deiner **Verfügbarkeit** starten. Wann hast du Zeit für einen Urlaub? ` +
      `Gib mir bitte einen oder mehrere Zeiträume an.\n\n` +
      `_Beispiel: "15.06.2026 - 30.06.2026" oder "Juli und August"_`,
    timestamp: new Date().toISOString(),
  };
}
