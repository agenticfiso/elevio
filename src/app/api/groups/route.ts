import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import store from "@/lib/store";
import { Group, Member } from "@/types";

// Generate a short invite code
function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// POST /api/groups - Create a new group
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, creatorName, creatorEmail } = body;

  if (!name || !creatorName) {
    return NextResponse.json(
      { error: "Gruppenname und Ersteller-Name sind erforderlich" },
      { status: 400 }
    );
  }

  const creator: Member = {
    id: uuid(),
    name: creatorName,
    email: creatorEmail || "",
    hasCompletedSurvey: false,
    joinedAt: new Date().toISOString(),
  };

  const group: Group = {
    id: uuid(),
    name,
    inviteCode: generateInviteCode(),
    members: [creator],
    preferences: [],
    proposals: [],
    votes: [],
    status: "collecting",
    createdAt: new Date().toISOString(),
  };

  store.createGroup(group);

  return NextResponse.json({
    group,
    memberId: creator.id,
  });
}

// GET /api/groups?code=XXXX - Join a group by invite code
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json(
      { error: "Einladungscode erforderlich" },
      { status: 400 }
    );
  }

  const group = store.getGroupByInviteCode(code.toUpperCase());
  if (!group) {
    return NextResponse.json(
      { error: "Gruppe nicht gefunden" },
      { status: 404 }
    );
  }

  return NextResponse.json({ group });
}
