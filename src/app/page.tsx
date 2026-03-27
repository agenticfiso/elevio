"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plane,
  Users,
  Calendar,
  MessageSquare,
  Vote,
  MapPin,
  ArrowRight,
  Sparkles,
  Plus,
  LogIn,
} from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"create" | "join">("create");
  const [groupName, setGroupName] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [joinName, setJoinName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!groupName.trim() || !creatorName.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: groupName,
          creatorName: creatorName,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      localStorage.setItem(`member_${data.group.id}`, data.memberId);
      localStorage.setItem(`memberName_${data.group.id}`, creatorName);

      router.push(`/group/${data.group.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ein Fehler ist aufgetreten");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim() || !joinName.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/groups?code=${inviteCode.toUpperCase()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const joinRes = await fetch(`/api/groups/${data.group.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "join",
          memberName: joinName,
        }),
      });

      const joinData = await joinRes.json();
      if (!joinRes.ok) throw new Error(joinData.error);

      localStorage.setItem(`member_${data.group.id}`, joinData.memberId);
      localStorage.setItem(`memberName_${data.group.id}`, joinName);

      router.push(`/group/${data.group.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ein Fehler ist aufgetreten");
    } finally {
      setLoading(false);
    }
  }

  const features = [
    {
      icon: <MessageSquare className="w-6 h-6" />,
      title: "KI-Chat",
      desc: "Der KI-Agent befragt jeden Teilnehmer individuell zu Wünschen und Verfügbarkeit.",
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: "Terminfindung",
      desc: "Automatische Erkennung von Terminüberschneidungen für die ganze Gruppe.",
    },
    {
      icon: <MapPin className="w-6 h-6" />,
      title: "Zielvorschläge",
      desc: "Intelligente Reiseziel-Empfehlungen basierend auf allen Präferenzen.",
    },
    {
      icon: <Plane className="w-6 h-6" />,
      title: "Flüge & Hotels",
      desc: "Vergleich von Flügen und Unterkünften mit direkten Buchungslinks.",
    },
    {
      icon: <Vote className="w-6 h-6" />,
      title: "Abstimmung",
      desc: "Demokratische Abstimmung über die Top-Vorschläge in der Gruppe.",
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "5-20 Personen",
      desc: "Optimiert für große Gruppen mit unterschiedlichen Vorstellungen.",
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 text-white">
        <div className="max-w-5xl mx-auto px-4 pt-12 pb-20 sm:pt-20 sm:pb-32">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm mb-6">
              <Sparkles className="w-4 h-4" />
              KI-gestützter Gruppenurlaub-Planer
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold mb-4 tracking-tight">
              Trip<span className="text-amber-400">Together</span>
            </h1>
            <p className="text-lg sm:text-xl text-indigo-100 max-w-2xl mx-auto mb-8">
              Plant euren perfekten Gruppenurlaub — von der Terminfindung bis
              zur Buchung. Unser KI-Agent macht es einfach.
            </p>
          </div>

          {/* Create / Join Card */}
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-2xl p-6 text-slate-900">
            <div className="flex mb-6 bg-slate-100 rounded-lg p-1">
              <button
                onClick={() => { setActiveTab("create"); setError(""); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                  activeTab === "create"
                    ? "bg-white shadow text-indigo-600"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Plus className="w-4 h-4" />
                Gruppe erstellen
              </button>
              <button
                onClick={() => { setActiveTab("join"); setError(""); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                  activeTab === "join"
                    ? "bg-white shadow text-indigo-600"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <LogIn className="w-4 h-4" />
                Beitreten
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">
                {error}
              </div>
            )}

            {activeTab === "create" ? (
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Gruppenname
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="z.B. Sommerurlaub 2026"
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Dein Name
                  </label>
                  <input
                    type="text"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    placeholder="Wie heißt du?"
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Wird erstellt..." : (<>Gruppe erstellen <ArrowRight className="w-4 h-4" /></>)}
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Einladungscode
                  </label>
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="z.B. ABC123"
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition uppercase tracking-widest text-center text-lg font-mono"
                    maxLength={6}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Dein Name
                  </label>
                  <input
                    type="text"
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="Wie heißt du?"
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Beitreten..." : (<>Gruppe beitreten <ArrowRight className="w-4 h-4" /></>)}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-5xl mx-auto px-4 py-16 sm:py-24">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
          So funktioniert&apos;s
        </h2>
        <p className="text-slate-500 text-center mb-12 max-w-xl mx-auto">
          In wenigen Schritten vom Chaos zum perfekten Gruppenurlaub
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <div key={i} className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 card-hover">
              <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mb-4">
                {feature.icon}
              </div>
              <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-400">
        <p>TripTogether &mdash; KI-gestützter Gruppenurlaub-Planer</p>
      </footer>
    </div>
  );
}
