"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Users,
  Copy,
  Check,
  MessageSquare,
  BarChart3,
  Vote,
  Sparkles,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { Group, Member } from "@/types";

export default function GroupPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const [group, setGroup] = useState<Group | null>(null);
  const [memberId, setMemberId] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  const fetchGroup = useCallback(async () => {
    try {
      const res = await fetch(`/api/groups/${groupId}`);
      const data = await res.json();
      if (res.ok) setGroup(data.group);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    const stored = localStorage.getItem(`member_${groupId}`);
    if (stored) setMemberId(stored);
    fetchGroup();
  }, [groupId, fetchGroup]);

  async function copyInviteCode() {
    if (!group) return;
    await navigator.clipboard.writeText(group.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleAnalyze() {
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/groups/${groupId}/analyze`, {
        method: "POST",
      });
      if (res.ok) {
        await fetchGroup();
        router.push(`/group/${groupId}/results`);
      }
    } catch {
      // ignore
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Gruppe nicht gefunden</p>
        </div>
      </div>
    );
  }

  const completedCount = group.members.filter((m) => m.hasCompletedSurvey).length;
  const currentMember = group.members.find((m) => m.id === memberId);
  const hasCompleted = currentMember?.hasCompletedSurvey || false;
  const allCompleted = completedCount === group.members.length && group.members.length > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="p-2 hover:bg-slate-100 rounded-lg transition"
            >
              <ArrowLeft className="w-5 h-5 text-slate-500" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{group.name}</h1>
              <p className="text-xs text-slate-500">
                {group.members.length} Teilnehmer
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 hidden sm:inline">Code:</span>
            <button
              onClick={copyInviteCode}
              className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg text-sm font-mono font-bold hover:bg-indigo-100 transition"
            >
              {group.inviteCode}
              {copied ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Status Overview */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              Teilnehmer
            </h2>
            <span className="text-sm text-slate-500">
              {completedCount}/{group.members.length} haben geantwortet
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-100 rounded-full h-2 mb-6">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-500 score-bar"
              style={{
                width: `${(completedCount / Math.max(group.members.length, 1)) * 100}%`,
              }}
            />
          </div>

          {/* Member list */}
          <div className="space-y-2">
            {group.members.map((member: Member) => (
              <div
                key={member.id}
                className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      member.hasCompletedSurvey
                        ? "bg-green-100 text-green-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-slate-700">
                    {member.name}
                    {member.id === memberId && (
                      <span className="text-xs text-slate-400 ml-2">(Du)</span>
                    )}
                  </span>
                </div>
                {member.hasCompletedSurvey ? (
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                ) : (
                  <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                    Ausstehend
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Action Cards */}
        <div className="grid sm:grid-cols-2 gap-4">
          {/* Chat with AI */}
          {!hasCompleted && (
            <button
              onClick={() => router.push(`/group/${groupId}/chat`)}
              className="bg-indigo-600 text-white rounded-xl p-6 text-left hover:bg-indigo-700 transition card-hover"
            >
              <MessageSquare className="w-8 h-8 mb-3" />
              <h3 className="font-semibold text-lg mb-1">Präferenzen angeben</h3>
              <p className="text-indigo-200 text-sm">
                Chatte mit dem KI-Agenten und teil ihm deine Wünsche mit.
              </p>
              <ChevronRight className="w-5 h-5 mt-3 ml-auto" />
            </button>
          )}

          {hasCompleted && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-6">
              <CheckCircle2 className="w-8 h-8 text-green-500 mb-3" />
              <h3 className="font-semibold text-lg mb-1 text-green-800">
                Deine Angaben sind gespeichert
              </h3>
              <p className="text-green-600 text-sm">
                Warte auf die anderen Teilnehmer oder starte die Auswertung.
              </p>
            </div>
          )}

          {/* Analyze / Results */}
          {group.proposals.length > 0 ? (
            <button
              onClick={() => router.push(`/group/${groupId}/results`)}
              className="bg-white border border-slate-200 rounded-xl p-6 text-left hover:border-indigo-300 transition card-hover"
            >
              <BarChart3 className="w-8 h-8 text-indigo-500 mb-3" />
              <h3 className="font-semibold text-lg mb-1 text-slate-900">
                Ergebnisse ansehen
              </h3>
              <p className="text-slate-500 text-sm">
                Schau dir die KI-Vorschläge und die Analyse an.
              </p>
              <ChevronRight className="w-5 h-5 mt-3 ml-auto text-slate-400" />
            </button>
          ) : (
            <button
              onClick={handleAnalyze}
              disabled={analyzing || group.preferences.length === 0}
              className="bg-white border border-slate-200 rounded-xl p-6 text-left hover:border-indigo-300 transition card-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-8 h-8 text-amber-500 mb-3" />
              <h3 className="font-semibold text-lg mb-1 text-slate-900">
                {analyzing ? "KI analysiert..." : "KI-Analyse starten"}
              </h3>
              <p className="text-slate-500 text-sm">
                {group.preferences.length === 0
                  ? "Warte bis mindestens ein Teilnehmer geantwortet hat."
                  : allCompleted
                    ? "Alle haben geantwortet — starte die Analyse!"
                    : `${completedCount} von ${group.members.length} haben geantwortet. Du kannst trotzdem starten.`}
              </p>
              <ChevronRight className="w-5 h-5 mt-3 ml-auto text-slate-400" />
            </button>
          )}

          {/* Vote */}
          {group.proposals.length > 0 && (
            <button
              onClick={() => router.push(`/group/${groupId}/vote`)}
              className="bg-white border border-slate-200 rounded-xl p-6 text-left hover:border-indigo-300 transition card-hover sm:col-span-2"
            >
              <Vote className="w-8 h-8 text-purple-500 mb-3" />
              <h3 className="font-semibold text-lg mb-1 text-slate-900">
                Abstimmen
              </h3>
              <p className="text-slate-500 text-sm">
                Bewerte die Reisevorschläge und stimme für dein Lieblingsziel.
              </p>
              <ChevronRight className="w-5 h-5 mt-3 ml-auto text-slate-400" />
            </button>
          )}
        </div>

        {/* Invite info */}
        <div className="bg-indigo-50 rounded-xl p-4 flex items-start gap-3">
          <Users className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm text-indigo-900 font-medium">
              Freunde einladen
            </p>
            <p className="text-sm text-indigo-700 mt-1">
              Teile den Einladungscode{" "}
              <span className="font-mono font-bold">{group.inviteCode}</span>{" "}
              mit deinen Freunden. Sie können ihn auf der Startseite eingeben,
              um der Gruppe beizutreten.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
