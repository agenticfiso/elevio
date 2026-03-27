import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import store from "@/lib/store";
import { processMessage, getGreeting } from "@/lib/ai-agent";
import { ChatMessage } from "@/types";

// POST /api/chat - Send a message to the AI agent
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { groupId, memberId, message } = body;

  if (!groupId || !memberId || !message) {
    return NextResponse.json(
      { error: "groupId, memberId und message sind erforderlich" },
      { status: 400 }
    );
  }

  const group = store.getGroup(groupId);
  if (!group) {
    return NextResponse.json(
      { error: "Gruppe nicht gefunden" },
      { status: 404 }
    );
  }

  const member = group.members.find((m) => m.id === memberId);
  if (!member) {
    return NextResponse.json(
      { error: "Mitglied nicht gefunden" },
      { status: 404 }
    );
  }

  // Process message through AI agent
  const result = processMessage(memberId, groupId, member.name, message);

  // If preferences were collected, save them
  if (result.preferences) {
    const existingIdx = group.preferences.findIndex(
      (p) => p.memberId === memberId
    );
    const updatedPrefs = [...group.preferences];
    if (existingIdx >= 0) {
      updatedPrefs[existingIdx] = result.preferences;
    } else {
      updatedPrefs.push(result.preferences);
    }

    // Mark member survey as completed
    const updatedMembers = group.members.map((m) =>
      m.id === memberId ? { ...m, hasCompletedSurvey: true } : m
    );

    store.updateGroup(groupId, {
      preferences: updatedPrefs,
      members: updatedMembers,
    });
  }

  const assistantMessage: ChatMessage = {
    id: uuid(),
    role: "assistant",
    content: result.response,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json({
    message: assistantMessage,
    preferencesCollected: !!result.preferences,
  });
}

// GET /api/chat?groupId=X&memberId=Y - Get greeting message
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const groupId = searchParams.get("groupId");
  const memberId = searchParams.get("memberId");

  if (!groupId || !memberId) {
    return NextResponse.json(
      { error: "groupId und memberId erforderlich" },
      { status: 400 }
    );
  }

  const group = store.getGroup(groupId);
  if (!group) {
    return NextResponse.json(
      { error: "Gruppe nicht gefunden" },
      { status: 404 }
    );
  }

  const member = group.members.find((m) => m.id === memberId);
  if (!member) {
    return NextResponse.json(
      { error: "Mitglied nicht gefunden" },
      { status: 404 }
    );
  }

  // Check if already completed
  if (member.hasCompletedSurvey) {
    return NextResponse.json({
      message: {
        id: uuid(),
        role: "assistant",
        content:
          "Du hast deine Präferenzen bereits abgegeben! 🎉 Schau dir die Ergebnisse auf der Gruppenübersicht an.",
        timestamp: new Date().toISOString(),
      },
      completed: true,
    });
  }

  const greeting = getGreeting(member.name);
  return NextResponse.json({ message: greeting, completed: false });
}
