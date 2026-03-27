import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import store from "@/lib/store";
import { Member } from "@/types";

// GET /api/groups/:id - Get group details
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const group = store.getGroup(params.id);
  if (!group) {
    return NextResponse.json(
      { error: "Gruppe nicht gefunden" },
      { status: 404 }
    );
  }
  return NextResponse.json({ group });
}

// PUT /api/groups/:id - Add member to group
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const group = store.getGroup(params.id);
  if (!group) {
    return NextResponse.json(
      { error: "Gruppe nicht gefunden" },
      { status: 404 }
    );
  }

  const body = await request.json();
  const { action } = body;

  if (action === "join") {
    const { memberName, memberEmail } = body;
    if (!memberName) {
      return NextResponse.json(
        { error: "Name ist erforderlich" },
        { status: 400 }
      );
    }

    // Check if member already exists by name
    const existing = group.members.find(
      (m) => m.name.toLowerCase() === memberName.toLowerCase()
    );
    if (existing) {
      return NextResponse.json({ group, memberId: existing.id });
    }

    if (group.members.length >= 20) {
      return NextResponse.json(
        { error: "Maximale Gruppengröße (20) erreicht" },
        { status: 400 }
      );
    }

    const newMember: Member = {
      id: uuid(),
      name: memberName,
      email: memberEmail || "",
      hasCompletedSurvey: false,
      joinedAt: new Date().toISOString(),
    };

    const updated = store.updateGroup(params.id, {
      members: [...group.members, newMember],
    });

    return NextResponse.json({ group: updated, memberId: newMember.id });
  }

  if (action === "updateStatus") {
    const { status } = body;
    const updated = store.updateGroup(params.id, { status });
    return NextResponse.json({ group: updated });
  }

  return NextResponse.json({ error: "Unbekannte Aktion" }, { status: 400 });
}
