# TripTogether - KI-gestützter Gruppenurlaub-Planer

Webanwendung zur gemeinsamen Urlaubsplanung für Gruppen von 5–20 Personen mit KI-Unterstützung.

## Features

- **KI-Chat-Agent** – Befragt jeden Teilnehmer individuell zu Verfügbarkeit, Budget, Interessen und Einschränkungen
- **Intelligente Auswertung** – Aggregiert Präferenzen, findet Terminüberschneidungen, erkennt Konflikte
- **Reisevorschläge** – Generiert Top-3-Reiseziele mit Flug- und Unterkunftsoptionen
- **Abstimmung** – Demokratisches Voting über die besten Vorschläge (1-5 Sterne)
- **Ergebnis-Dashboard** – Übersichtliche Visualisierung aller Ergebnisse, Preise und Buchungslinks
- **Mobile-First Design** – Optimiert für Smartphones und Desktop

## Tech Stack

- **Frontend & Backend:** Next.js 14 (App Router), React, TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **State:** In-Memory Store (erweiterbar auf Datenbank)

## Schnellstart

```bash
# Dependencies installieren
npm install

# Entwicklungsserver starten
npm run dev
```

Die App ist dann unter [http://localhost:3000](http://localhost:3000) erreichbar.

## Nutzung

1. **Gruppe erstellen** – Name eingeben und Einladungscode erhalten
2. **Freunde einladen** – Code teilen, Freunde treten über die Startseite bei
3. **Präferenzen angeben** – Jeder chattet mit dem KI-Agenten (Verfügbarkeit, Budget, Ziele, Interessen)
4. **KI-Analyse starten** – Sobald genug Antworten da sind, die Analyse starten
5. **Ergebnisse ansehen** – Top-3-Reiseziele mit Flügen und Unterkünften
6. **Abstimmen** – Alle bewerten die Vorschläge, der Favorit wird ermittelt

## Projektstruktur

```
src/
├── app/
│   ├── page.tsx                    # Startseite (Gruppe erstellen/beitreten)
│   ├── layout.tsx                  # Root Layout
│   ├── globals.css                 # Globale Styles
│   ├── api/
│   │   ├── groups/route.ts         # Gruppen erstellen & suchen
│   │   ├── groups/[id]/route.ts    # Gruppendetails & Mitglieder
│   │   ├── groups/[id]/analyze/    # KI-Analyse & Vorschläge
│   │   ├── chat/route.ts           # KI-Chat-Agent
│   │   └── vote/route.ts           # Abstimmungs-API
│   └── group/[id]/
│       ├── page.tsx                # Gruppen-Dashboard
│       ├── chat/page.tsx           # Chat mit KI-Agent
│       ├── results/page.tsx        # Ergebnis-Dashboard
│       └── vote/page.tsx           # Abstimmungsseite
├── lib/
│   ├── store.ts                    # In-Memory Datenspeicher
│   ├── analysis.ts                 # Präferenz-Analyse & Vorschlagsgenerierung
│   └── ai-agent.ts                # KI-Chat-Agent Logik
└── types/
    └── index.ts                    # TypeScript Typdefinitionen
```

## Deployment

### Vercel (empfohlen)

```bash
npm install -g vercel
vercel
```

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Manuell

```bash
npm run build
npm start
```

## Erweiterungsmöglichkeiten

- **Datenbank** – Store durch PostgreSQL/MongoDB ersetzen für Persistenz
- **LLM-Integration** – AI-Agent durch echte OpenAI/Anthropic API ersetzen
- **Echtzeit-Updates** – WebSocket/SSE für Live-Aktualisierungen
- **Google Calendar** – Kalenderdaten direkt importieren
- **Echte Flugdaten** – Skyscanner/Amadeus API anbinden
- **Authentifizierung** – NextAuth.js für User-Accounts
