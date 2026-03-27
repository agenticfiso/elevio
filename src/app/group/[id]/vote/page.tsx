"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Star,
  MapPin,
  Calendar,
  Euro,
  Trophy,
  Check,
  MessageSquare,
} from "lucide-react";
import { TravelProposal, Vote } from "@/types";

interface VoteSummary {
  proposalId: string;
  destination: string;
  voteCount: number;
  averageScore: number;
  votes: Vote[];
}

export default function VotePage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const [proposals, setProposals] = useState<TravelProposal[]>([]);
  const [voteSummary, setVoteSummary] = useState<VoteSummary[]>([]);
  const [myVotes, setMyVotes] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const memberId =
    typeof window !== "undefined"
      ? localStorage.getItem(`member_${groupId}`) || ""
      : "";

  const fetchVotes = useCallback(async () => {
    try {
      const res = await fetch(`/api/vote?groupId=${groupId}`);
      const data = await res.json();
      if (res.ok) {
        setProposals(data.proposals || []);
        setVoteSummary(data.voteSummary || []);

        // Load existing votes for this member
        const existing: Record<string, number> = {};
        (data.voteSummary || []).forEach((vs: VoteSummary) => {
          const myVote = vs.votes.find((v: Vote) => v.memberId === memberId);
          if (myVote) existing[vs.proposalId] = myVote.score;
        });
        setMyVotes(existing);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [groupId, memberId]);

  useEffect(() => {
    fetchVotes();
  }, [fetchVotes]);

  async function handleVote(proposalId: string, score: number) {
    setSubmitting(proposalId);
    setMyVotes((prev) => ({ ...prev, [proposalId]: score }));

    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId,
          memberId,
          proposalId,
          score,
          comment: comments[proposalId] || "",
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setVoteSummary(data.voteSummary);
      }
    } catch {
      // ignore
    } finally {
      setSubmitting(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  // Sort by average score
  const sortedSummary = [...voteSummary].sort(
    (a, b) => b.averageScore - a.averageScore
  );
  const winner =
    sortedSummary.length > 0 && sortedSummary[0].voteCount > 0
      ? sortedSummary[0]
      : null;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => router.push(`/group/${groupId}`)}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Abstimmung</h1>
            <p className="text-xs text-slate-500">
              Bewerte die Vorschläge von 1-5 Sternen
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Current standings */}
        {winner && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <span className="font-semibold text-amber-800">
                Aktueller Favorit
              </span>
            </div>
            <p className="text-lg font-bold text-amber-900">
              {winner.destination}
            </p>
            <p className="text-sm text-amber-700">
              {winner.averageScore} von 5 Sternen &middot;{" "}
              {winner.voteCount} Stimmen
            </p>
          </div>
        )}

        {/* Vote cards */}
        {proposals.map((proposal) => {
          const summary = voteSummary.find(
            (vs) => vs.proposalId === proposal.id
          );
          const currentScore = myVotes[proposal.id] || 0;
          const isSubmitting = submitting === proposal.id;

          return (
            <div
              key={proposal.id}
              className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden"
            >
              {/* Proposal header */}
              <div
                className={`px-6 py-4 ${
                  proposal.rank === 1
                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white"
                    : "bg-slate-50 border-b border-slate-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-4 h-4" />
                      <span
                        className={`text-sm ${
                          proposal.rank === 1
                            ? "text-indigo-200"
                            : "text-slate-500"
                        }`}
                      >
                        #{proposal.rank} &middot; {proposal.country}
                      </span>
                    </div>
                    <h3
                      className={`text-xl font-bold ${
                        proposal.rank !== 1 ? "text-slate-900" : ""
                      }`}
                    >
                      {proposal.destination}
                    </h3>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-lg font-bold ${
                        proposal.rank !== 1 ? "text-slate-900" : ""
                      }`}
                    >
                      ~{proposal.estimatedBudgetPerPerson}€
                    </p>
                    <p
                      className={`text-xs ${
                        proposal.rank === 1
                          ? "text-indigo-200"
                          : "text-slate-500"
                      }`}
                    >
                      pro Person
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 space-y-4">
                {/* Info */}
                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    {proposal.dateRange.start} - {proposal.dateRange.end}
                  </span>
                  <span className="flex items-center gap-1">
                    <Euro className="w-4 h-4 text-slate-400" />
                    Match: {proposal.matchScore}%
                  </span>
                </div>

                {/* Highlights */}
                <div className="flex flex-wrap gap-2">
                  {proposal.highlights.map((h, i) => (
                    <span
                      key={i}
                      className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs"
                    >
                      {h}
                    </span>
                  ))}
                </div>

                {/* Star rating */}
                <div className="border-t border-slate-100 pt-4">
                  <p className="text-sm font-medium text-slate-700 mb-2">
                    Deine Bewertung:
                  </p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => handleVote(proposal.id, star)}
                        disabled={!!submitting}
                        className="p-1 transition hover:scale-110 disabled:opacity-50"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            star <= currentScore
                              ? "text-amber-400 fill-amber-400"
                              : "text-slate-200"
                          }`}
                        />
                      </button>
                    ))}
                    {isSubmitting && (
                      <span className="text-xs text-slate-500 ml-2">
                        Wird gespeichert...
                      </span>
                    )}
                    {currentScore > 0 && !isSubmitting && (
                      <span className="text-xs text-green-600 ml-2 flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        Gespeichert
                      </span>
                    )}
                  </div>
                </div>

                {/* Comment */}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <MessageSquare className="w-4 h-4 text-slate-400" />
                    <span className="text-sm text-slate-500">
                      Kommentar (optional)
                    </span>
                  </div>
                  <input
                    type="text"
                    value={comments[proposal.id] || ""}
                    onChange={(e) =>
                      setComments((prev) => ({
                        ...prev,
                        [proposal.id]: e.target.value,
                      }))
                    }
                    placeholder="z.B. Kenne ich, ist super!"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 outline-none"
                  />
                </div>

                {/* Vote summary */}
                {summary && summary.voteCount > 0 && (
                  <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500">
                        {summary.voteCount} Stimmen
                      </span>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span className="font-medium text-slate-700">
                          {summary.averageScore}
                        </span>
                        <span className="text-slate-400">/ 5</span>
                      </div>
                    </div>
                    <div className="mt-2 w-full bg-slate-200 rounded-full h-1.5">
                      <div
                        className="bg-amber-400 h-1.5 rounded-full score-bar"
                        style={{
                          width: `${(summary.averageScore / 5) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Back button */}
        <div className="flex justify-center pt-4">
          <button
            onClick={() => router.push(`/group/${groupId}/results`)}
            className="text-sm text-indigo-600 font-medium hover:text-indigo-700"
          >
            Ergebnisse im Detail ansehen
          </button>
        </div>
      </div>
    </div>
  );
}
