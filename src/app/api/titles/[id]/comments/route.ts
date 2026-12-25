import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commentSchema } from "@/lib/validators";
import { emitGroupEvent } from "@/lib/events";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: titleId } = await context.params;
  const body = await req.json();
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid comment" }, { status: 400 });
  }

  const comment = await prisma.comment.create({
    data: {
      userId: user.id,
      titleId,
      groupId: parsed.data.groupId ?? null,
      parentId: parsed.data.parentId ?? null,
      body: parsed.data.body.trim(),
    },
    include: {
      user: { select: { id: true, name: true, username: true, avatarUrl: true } },
      reactions: true,
      replies: true,
    },
  });

  if (parsed.data.groupId) {
    emitGroupEvent({ type: "COMMENT_ADDED", groupId: parsed.data.groupId, payload: { titleId } });
  }

  // Notify parent comment author on reply
  if (parsed.data.parentId) {
    const parent = await prisma.comment.findUnique({ where: { id: parsed.data.parentId } });
    if (parent && parent.userId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: parent.userId,
          type: "COMMENT_REPLY",
          title: "New reply to your comment",
          message: `${user.name} replied: "${parsed.data.body.slice(0, 60)}"`,
          link: `/discover?title=${titleId}`,
        },
      });
    }
  }

  return NextResponse.json({ comment }, { status: 201 });
}
