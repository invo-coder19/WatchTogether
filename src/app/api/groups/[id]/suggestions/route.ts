import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSuggestionSchema } from "@/lib/validators";
import { emitGroupEvent } from "@/lib/events";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: groupId } = await context.params;
  const membership = await requireGroupMembership(groupId, user.id);
  if (!membership) return NextResponse.json({ error: "Join this group first" }, { status: 403 });

  const body = await req.json();
  const parsed = createSuggestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid suggestion" }, { status: 400 });
  }

  const title = await prisma.entertainmentTitle.findUnique({ where: { id: parsed.data.titleId } });
  if (!title) return NextResponse.json({ error: "Title not found" }, { status: 404 });

  const suggestion = await prisma.suggestion.upsert({
    where: { groupId_titleId: { groupId, titleId: title.id } },
    update: { pitch: parsed.data.pitch || undefined, status: "OPEN" },
    create: {
      groupId,
      titleId: title.id,
      suggestedBy: user.id,
      categoryId: parsed.data.categoryId ?? null,
      pitch: parsed.data.pitch || null,
      status: "OPEN",
      votes: {
        create: { userId: user.id, value: 1 },
      },
    },
    include: {
      title: true,
      author: { select: { id: true, name: true, username: true, avatarUrl: true } },
      votes: true,
    },
  });

  // Notify other group members
  const otherMembers = await prisma.groupMember.findMany({
    where: { groupId, userId: { not: user.id } },
    select: { userId: true },
  });
  if (otherMembers.length > 0) {
    await prisma.notification.createMany({
      data: otherMembers.map((m) => ({
        userId: m.userId,
        type: "SUGGESTION_ADDED",
        title: "New group suggestion",
        message: `${user.name} suggested ${title.title} in ${membership.group.name}.`,
        link: `/groups/${groupId}`,
      })),
    });
  }

  await prisma.activityLog.create({
    data: {
      groupId,
      userId: user.id,
      action: "SUGGESTED",
      summary: `suggested ${title.title}`,
    },
  });

  emitGroupEvent({ type: "SUGGESTION_ADDED", groupId, payload: { suggestionId: suggestion.id } });
  return NextResponse.json({ suggestion }, { status: 201 });
}
