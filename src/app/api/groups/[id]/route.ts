import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdmin, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateGroupSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(400).optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const membership = await requireGroupMembership(id, user.id);

  const group = await prisma.group.findUnique({
    where: { id },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatarUrl: true,
              bio: true,
              preferences: true,
            },
          },
        },
        orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
      },
      categories: {
        include: {
          follows: { select: { userId: true } },
          titles: {
            where: { archived: false },
            include: { title: true },
            orderBy: [{ sortOrder: "asc" }, { addedAt: "desc" }],
          },
        },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      },
      suggestions: {
        include: {
          title: true,
          author: { select: { id: true, name: true, username: true, avatarUrl: true } },
          votes: true,
        },
        orderBy: { createdAt: "desc" },
      },
      invitations: {
        where: { revoked: false },
        orderBy: { createdAt: "desc" },
      },
      watchParties: {
        include: {
          title: true,
          host: { select: { id: true, name: true, username: true, avatarUrl: true } },
          rsvps: {
            include: {
              user: { select: { id: true, name: true, username: true, avatarUrl: true } },
            },
          },
        },
        orderBy: { proposedDate: "asc" },
      },
      activityLogs: {
        include: {
          user: { select: { id: true, name: true, username: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      },
    },
  });

  if (!group) return NextResponse.json({ error: "Group not found" }, { status: 404 });

  // Protect private groups
  if (group.visibility === "PRIVATE" && !membership) {
    return NextResponse.json({ error: "This group is private" }, { status: 403 });
  }

  // Fetch watch progress for all members on titles in this group
  const memberIds = group.members.map((m) => m.userId);
  const titleIdSet = new Set<string>();
  group.categories.forEach((c) => c.titles.forEach((ct) => titleIdSet.add(ct.titleId)));
  group.suggestions.forEach((s) => titleIdSet.add(s.titleId));

  const progressRecords = await prisma.watchProgress.findMany({
    where: {
      userId: { in: memberIds },
      titleId: { in: [...titleIdSet] },
    },
    include: {
      user: { select: { id: true, name: true, username: true } },
    },
  });

  return NextResponse.json({
    group,
    myRole: membership?.role ?? null,
    progressRecords,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const membership = await requireGroupMembership(id, user.id);
  if (!membership || !isAdmin(membership.role)) {
    return NextResponse.json({ error: "Only group admins can update settings" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateGroupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const updated = await prisma.group.update({
    where: { id },
    data: parsed.data,
  });
  return NextResponse.json({ group: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const membership = await requireGroupMembership(id, user.id);
  if (!membership || !isAdmin(membership.role)) {
    return NextResponse.json({ error: "Only group admins can delete this group" }, { status: 403 });
  }

  await prisma.group.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
