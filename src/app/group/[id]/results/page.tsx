"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Euro,
  Plane,
  Home,
  Star,
  Users,
  AlertTriangle,
  ExternalLink,
  Trophy,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import { TravelProposal, AnalysisResult } from "@/types";

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [proposals, setProposals] = useState<TravelProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeProposal, setActiveProposal] = useState(0);

  const fetchResults = useCallback(async () => {
    try {
      const res = await fetch(`/api/groups/${groupId}/analyze`);
      const data = await res.json();
      if (res.ok) {
        setAnalysis(data.analysis);
        setProposals(data.proposals);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4" />
          <p className="text-slate-500">Ergebnisse werden geladen...</p>
        </div>
      </div>
    );
  }

  if (!analysis || proposals.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Noch keine Ergebnisse vorhanden.</p>
          <button
            onClick={() => router.push(`/group/${groupId}`)}
            className="mt-4 text-indigo-600 text-sm font-medium"
          >
            Zurück zur Gruppe
          </button>
        </div>
      </div>
    );
  }

  const proposal = proposals[activeProposal];

  const interestLabels: Record<string, string> = {
    beach: "Strand", party: "Party", culture: "Kultur",
    nature: "Natur", adventure: "Abenteuer", food: "Essen",
    wellness: "Wellness", skiing: "Skifahren", city: "Städtereise",
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => router.push(`/group/${groupId}`)}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Ergebnis-Dashboard</h1>
            <p className="text-xs text-slate-500">
              {analysis.memberCount} Teilnehmer &middot;{" "}
              {Math.round(analysis.surveyCompletion)}% haben geantwortet
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Analysis Summary */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
              <Euro className="w-4 h-4" />
              Budget-Rahmen
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {Math.round(analysis.budgetRange.average)}€
            </p>
            <p className="text-xs text-slate-500">
              {analysis.budgetRange.min}€ - {analysis.budgetRange.max}€ pro Person
            </p>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
              <Calendar className="w-4 h-4" />
              Gemeinsame Termine
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {analysis.dateOverlaps.length}
            </p>
            <p className="text-xs text-slate-500">
              {analysis.dateOverlaps.length > 0
                ? "Zeitfenster gefunden"
                : "Keine perfekte Überschneidung"}
            </p>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
              <TrendingUp className="w-4 h-4" />
              Top-Interesse
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {analysis.topInterests[0]
                ? interestLabels[analysis.topInterests[0].interest]
                : "-"}
            </p>
            <p className="text-xs text-slate-500">
              {analysis.topInterests[0]
                ? `${analysis.topInterests[0].count} von ${analysis.memberCount} Personen`
                : ""}
            </p>
          </div>
        </div>

        {/* Conflicts */}
        {analysis.conflicts.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <h3 className="font-semibold text-amber-800 flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5" />
              Konflikte
            </h3>
            <div className="space-y-2">
              {analysis.conflicts.map((conflict, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      conflict.severity === "high"
                        ? "bg-red-500"
                        : conflict.severity === "medium"
                          ? "bg-amber-500"
                          : "bg-blue-500"
                    }`}
                  />
                  <p className="text-sm text-amber-900">{conflict.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Proposal Tabs */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            Top-Reisevorschläge
          </h2>

          <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            {proposals.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setActiveProposal(i)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
                  i === activeProposal
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-indigo-300"
                }`}
              >
                {i === 0 && <Trophy className="w-4 h-4" />}
                #{i + 1} {p.destination}
                <span
                  className={`px-2 py-0.5 rounded-full text-xs ${
                    i === activeProposal
                      ? "bg-white/20"
                      : "bg-slate-100"
                  }`}
                >
                  {p.matchScore}%
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Active Proposal Detail */}
        {proposal && (
          <div className="space-y-4">
            {/* Main card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-8 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="w-5 h-5" />
                      <span className="text-indigo-200 text-sm">
                        {proposal.country}
                      </span>
                    </div>
                    <h3 className="text-3xl font-bold mb-2">
                      {proposal.destination}
                    </h3>
                    <p className="text-indigo-100 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {proposal.dateRange.start} bis {proposal.dateRange.end}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold">
                      ~{proposal.estimatedBudgetPerPerson}€
                    </div>
                    <div className="text-indigo-200 text-sm">pro Person</div>
                  </div>
                </div>

                {/* Score bars */}
                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-indigo-200">Match-Score</span>
                      <span className="font-medium">{proposal.matchScore}%</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2">
                      <div
                        className="bg-white h-2 rounded-full score-bar"
                        style={{ width: `${proposal.matchScore}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-indigo-200">Terminkompatibilität</span>
                      <span className="font-medium">
                        {proposal.dateCompatibility}%
                      </span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2">
                      <div
                        className="bg-amber-400 h-2 rounded-full score-bar"
                        style={{ width: `${proposal.dateCompatibility}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-5">
                <p className="text-slate-600 text-sm leading-relaxed mb-4">
                  {proposal.reasoning}
                </p>

                <div className="flex flex-wrap gap-2">
                  {proposal.highlights.map((h, i) => (
                    <span
                      key={i}
                      className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-medium"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Flights */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
              <h4 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
                <Plane className="w-5 h-5 text-indigo-500" />
                Flugoptionen
              </h4>
              <div className="space-y-3">
                {proposal.flights.map((flight) => (
                  <div
                    key={flight.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-slate-100 hover:border-indigo-200 transition"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-sm">
                        <p className="font-medium text-slate-900">
                          {flight.airline}
                        </p>
                        <p className="text-slate-500">
                          {flight.departureCity} → {flight.arrivalCity}
                        </p>
                      </div>
                      {flight.stops === 0 && (
                        <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">
                          Direkt
                        </span>
                      )}
                    </div>
                    <div className="text-right flex items-center gap-4">
                      <div>
                        <p className="font-bold text-slate-900">
                          {flight.price}€
                        </p>
                        <p className="text-xs text-slate-500">pro Person</p>
                      </div>
                      <a
                        href={flight.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 hover:bg-slate-50 rounded-lg text-indigo-600"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Accommodations */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
              <h4 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
                <Home className="w-5 h-5 text-indigo-500" />
                Unterkünfte
              </h4>
              <div className="space-y-3">
                {proposal.accommodations.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-4 rounded-lg border border-slate-100 hover:border-indigo-200 transition"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-slate-900">{acc.name}</p>
                        <p className="text-sm text-slate-500 capitalize">
                          {acc.type} &middot; Max. {acc.maxGuests} Gäste
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900">
                          {acc.pricePerNight}€
                          <span className="text-xs font-normal text-slate-500">
                            /Nacht
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                          <span className="text-sm font-medium">
                            {acc.rating.toFixed(1)}
                          </span>
                          <span className="text-xs text-slate-500">
                            ({acc.reviewCount} Bewertungen)
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {acc.amenities.slice(0, 3).map((a, i) => (
                            <span
                              key={i}
                              className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded"
                            >
                              {a}
                            </span>
                          ))}
                          {acc.amenities.length > 3 && (
                            <span className="text-xs text-slate-500">
                              +{acc.amenities.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                      <a
                        href={acc.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 hover:bg-slate-50 rounded-lg text-indigo-600"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="flex gap-3">
              <button
                onClick={() => router.push(`/group/${groupId}/vote`)}
                className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 transition flex items-center justify-center gap-2"
              >
                <Users className="w-5 h-5" />
                Jetzt abstimmen
              </button>
              <button
                onClick={() => router.push(`/group/${groupId}`)}
                className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition"
              >
                Zurück
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
