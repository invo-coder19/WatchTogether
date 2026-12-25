import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, canModerate, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateInviteCode } from "@/lib/utils";
import { z } from "zod";

const createInviteSchema = z.object({
  role: z.enum(["MEMBER", "MODERATOR"]).default("MEMBER"),
  maxUses: z.number().int().min(1).max(100).default(15),
  expiresInDays: z.number().int().min(1).max(90).default(14),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const membership = await requireGroupMembership(id, user.id);
  if (!membership || !canModerate(membership.role)) {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = createInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invitation settings" }, { status: 400 });
  }

  const invitation = await prisma.invitation.create({
    data: {
      groupId: id,
      code: generateInviteCode(8),
      createdBy: user.id,
      role: parsed.data.role,
      maxUses: parsed.data.maxUses,
      expiresAt: new Date(Date.now() + parsed.data.expiresInDays * 86_400_000),
    },
  });

  return NextResponse.json({ invitation }, { status: 201 });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const membership = await requireGroupMembership(id, user.id);
  if (!membership || !canModerate(membership.role)) {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  const invitationId = req.nextUrl.searchParams.get("invitationId");
  if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });

  await prisma.invitation.update({
    where: { id: invitationId, groupId: id },
    data: { revoked: true },
  });
  return NextResponse.json({ ok: true });
}
