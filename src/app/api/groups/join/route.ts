import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emitGroupEvent } from "@/lib/events";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code, groupId } = await req.json();

  // Join public group directly
  if (groupId && !code) {
    const group = await prisma.group.findUnique({ where: { id: groupId } });
    if (!group || group.visibility !== "PUBLIC") {
      return NextResponse.json({ error: "Group is private or not found" }, { status: 403 });
    }
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId, userId: user.id } },
      update: {},
      create: { groupId, userId: user.id, role: "MEMBER" },
    });
    await prisma.activityLog.create({
      data: { groupId, userId: user.id, action: "JOINED_GROUP", summary: `joined ${group.name}` },
    });
    emitGroupEvent({ type: "MEMBER_UPDATED", groupId });
    return NextResponse.json({ groupId });
  }

  // Join via invite code
  const normalized = String(code ?? "").trim().toUpperCase();
  if (!normalized) return NextResponse.json({ error: "Invite code is required" }, { status: 400 });

  const invite = await prisma.invitation.findUnique({
    where: { code: normalized },
    include: { group: true },
  });

  if (!invite || invite.revoked) {
    return NextResponse.json({ error: "Invalid or revoked invitation code" }, { status: 404 });
  }
  if (invite.expiresAt < new Date()) {
    return NextResponse.json({ error: "This invitation has expired" }, { status: 410 });
  }
  if (invite.uses >= invite.maxUses) {
    return NextResponse.json({ error: "This invitation has reached its usage limit" }, { status: 410 });
  }

  const existingMember = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId: invite.groupId, userId: user.id } },
  });

  if (!existingMember) {
    await prisma.$transaction([
      prisma.groupMember.create({
        data: { groupId: invite.groupId, userId: user.id, role: invite.role },
      }),
      prisma.invitation.update({
        where: { id: invite.id },
        data: { uses: { increment: 1 } },
      }),
      prisma.activityLog.create({
        data: {
          groupId: invite.groupId,
          userId: user.id,
          action: "JOINED_GROUP",
          summary: `joined ${invite.group.name} via invite`,
        },
      }),
    ]);
    emitGroupEvent({ type: "MEMBER_UPDATED", groupId: invite.groupId });
  }

  return NextResponse.json({ groupId: invite.groupId, groupName: invite.group.name });
}
