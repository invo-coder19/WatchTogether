import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: commentId } = await context.params;
  const { emoji } = await req.json();
  if (!emoji || typeof emoji !== "string") {
    return NextResponse.json({ error: "Emoji is required" }, { status: 400 });
  }

  const existing = await prisma.reaction.findUnique({
    where: { userId_commentId_emoji: { userId: user.id, commentId, emoji } },
  });

  if (existing) {
    await prisma.reaction.delete({ where: { id: existing.id } });
    return NextResponse.json({ toggled: "removed" });
  }

  const reaction = await prisma.reaction.create({
    data: { userId: user.id, commentId, emoji },
  });
  return NextResponse.json({ toggled: "added", reaction }, { status: 201 });
}
