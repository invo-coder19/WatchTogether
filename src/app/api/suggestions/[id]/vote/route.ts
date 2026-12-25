import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireGroupMembership, canModerate } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { voteSchema } from "@/lib/validators";
import { emitGroupEvent } from "@/lib/events";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: suggestionId } = await context.params;
  const suggestion = await prisma.suggestion.findUnique({
    where: { id: suggestionId },
    include: { title: true },
  });
  if (!suggestion) return NextResponse.json({ error: "Suggestion not found" }, { status: 404 });

  const membership = await requireGroupMembership(suggestion.groupId, user.id);
  if (!membership) return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });

  const body = await req.json();
  const parsed = voteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Vote value must be 1 or -1" }, { status: 400 });
  }

  const existing = await prisma.vote.findUnique({
    where: { suggestionId_userId: { suggestionId, userId: user.id } },
  });

  let myVote: number | null = parsed.data.value;
  if (existing && existing.value === parsed.data.value) {
    // Toggle off vote
    await prisma.vote.delete({ where: { id: existing.id } });
    myVote = null;
  } else {
    await prisma.vote.upsert({
      where: { suggestionId_userId: { suggestionId, userId: user.id } },
      update: { value: parsed.data.value },
      create: { suggestionId, userId: user.id, value: parsed.data.value },
    });
  }

  const allVotes = await prisma.vote.findMany({ where: { suggestionId } });
  const totalScore = allVotes.reduce((sum, v) => sum + v.value, 0);

  if (myVote === 1 && suggestion.suggestedBy !== user.id) {
    await prisma.notification.create({
      data: {
        userId: suggestion.suggestedBy,
        type: "VOTE_RECEIVED",
        title: "Upvote received!",
        message: `${user.name} upvoted your suggestion "${suggestion.title.title}".`,
        link: `/groups/${suggestion.groupId}`,
      },
    });
  }

  emitGroupEvent({
    type: "VOTE_UPDATED",
    groupId: suggestion.groupId,
    payload: { suggestionId, totalScore },
  });

  return NextResponse.json({ totalScore, myVote, voteCount: allVotes.length });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: suggestionId } = await context.params;
  const suggestion = await prisma.suggestion.findUnique({ where: { id: suggestionId } });
  if (!suggestion) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const membership = await requireGroupMembership(suggestion.groupId, user.id);
  if (!membership || (!canModerate(membership.role) && suggestion.suggestedBy !== user.id)) {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  const { status } = await req.json();
  if (!["OPEN", "APPROVED", "ARCHIVED", "WATCHED"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = await prisma.suggestion.update({
    where: { id: suggestionId },
    data: { status },
  });
  emitGroupEvent({ type: "SUGGESTION_ADDED", groupId: suggestion.groupId });
  return NextResponse.json({ suggestion: updated });
}
