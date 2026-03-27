import { NextRequest, NextResponse } from "next/server";
import store from "@/lib/store";
import { Vote } from "@/types";

// POST /api/vote - Submit a vote
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { groupId, memberId, proposalId, score, comment } = body;

  if (!groupId || !memberId || !proposalId || !score) {
    return NextResponse.json(
      { error: "groupId, memberId, proposalId und score sind erforderlich" },
      { status: 400 }
    );
  }

  if (score < 1 || score > 5) {
    return NextResponse.json(
      { error: "Score muss zwischen 1 und 5 liegen" },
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

  const vote: Vote = {
    memberId,
    proposalId,
    score,
    comment: comment || undefined,
  };

  // Remove existing vote from this member for this proposal
  const updatedVotes = [
    ...group.votes.filter(
      (v) => !(v.memberId === memberId && v.proposalId === proposalId)
    ),
    vote,
  ];

  const updated = store.updateGroup(groupId, { votes: updatedVotes });

  // Calculate vote summary
  const voteSummary = group.proposals.map((proposal) => {
    const proposalVotes = updatedVotes.filter(
      (v) => v.proposalId === proposal.id
    );
    const avgScore =
      proposalVotes.length > 0
        ? proposalVotes.reduce((sum, v) => sum + v.score, 0) /
          proposalVotes.length
        : 0;
    return {
      proposalId: proposal.id,
      destination: proposal.destination,
      voteCount: proposalVotes.length,
      averageScore: Math.round(avgScore * 10) / 10,
      votes: proposalVotes,
    };
  });

  return NextResponse.json({
    group: updated,
    voteSummary,
  });
}

// GET /api/vote?groupId=X - Get vote results
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const groupId = searchParams.get("groupId");

  if (!groupId) {
    return NextResponse.json(
      { error: "groupId erforderlich" },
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

  const voteSummary = group.proposals.map((proposal) => {
    const proposalVotes = group.votes.filter(
      (v) => v.proposalId === proposal.id
    );
    const avgScore =
      proposalVotes.length > 0
        ? proposalVotes.reduce((sum, v) => sum + v.score, 0) /
          proposalVotes.length
        : 0;
    return {
      proposalId: proposal.id,
      destination: proposal.destination,
      voteCount: proposalVotes.length,
      averageScore: Math.round(avgScore * 10) / 10,
      votes: proposalVotes,
    };
  });

  return NextResponse.json({ voteSummary, proposals: group.proposals });
}
