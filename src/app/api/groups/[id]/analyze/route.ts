import { NextRequest, NextResponse } from "next/server";
import store from "@/lib/store";
import { analyzePreferences, generateProposals } from "@/lib/analysis";

// POST /api/groups/:id/analyze - Analyze preferences and generate proposals
export async function POST(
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

  if (group.preferences.length === 0) {
    return NextResponse.json(
      { error: "Noch keine Präferenzen vorhanden" },
      { status: 400 }
    );
  }

  // Run analysis
  const analysis = analyzePreferences(group);

  // Generate proposals
  const proposals = generateProposals(group);

  // Update group with proposals and change status
  const updated = store.updateGroup(params.id, {
    proposals,
    status: "voting",
  });

  return NextResponse.json({
    analysis,
    proposals,
    group: updated,
  });
}

// GET /api/groups/:id/analyze - Get current analysis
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

  if (group.preferences.length === 0) {
    return NextResponse.json(
      { error: "Noch keine Präferenzen vorhanden" },
      { status: 400 }
    );
  }

  const analysis = analyzePreferences(group);
  return NextResponse.json({ analysis, proposals: group.proposals });
}
