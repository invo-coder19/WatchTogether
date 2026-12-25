import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdmin, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emitGroupEvent } from "@/lib/events";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const myMembership = await requireGroupMembership(id, user.id);
  if (!myMembership || !isAdmin(myMembership.role)) {
    return NextResponse.json({ error: "Only admins can change member roles" }, { status: 403 });
  }

  const { userId, role } = await req.json();
  if (!["ADMIN", "MODERATOR", "MEMBER"].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const updated = await prisma.groupMember.update({
    where: { groupId_userId: { groupId: id, userId } },
    data: { role },
  });
  emitGroupEvent({ type: "MEMBER_UPDATED", groupId: id });
  return NextResponse.json({ member: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const myMembership = await requireGroupMembership(id, user.id);
  if (!myMembership) return NextResponse.json({ error: "Not a member" }, { status: 403 });

  const targetUserId = req.nextUrl.searchParams.get("userId") || user.id;
  if (targetUserId !== user.id && !isAdmin(myMembership.role)) {
    return NextResponse.json({ error: "Only admins can remove other members" }, { status: 403 });
  }

  await prisma.groupMember.delete({
    where: { groupId_userId: { groupId: id, userId: targetUserId } },
  });
  emitGroupEvent({ type: "MEMBER_UPDATED", groupId: id });
  return NextResponse.json({ ok: true });
}
