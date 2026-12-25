import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createGroupSchema } from "@/lib/validators";
import { generateInviteCode, slugify } from "@/lib/utils";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [myMemberships, publicGroups] = await Promise.all([
    prisma.groupMember.findMany({
      where: { userId: user.id },
      include: {
        group: {
          include: {
            _count: {
              select: {
                members: true,
                categories: true,
                suggestions: true,
                watchParties: true,
              },
            },
            members: {
              take: 5,
              include: {
                user: { select: { id: true, name: true, username: true, avatarUrl: true } },
              },
            },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    }),
    prisma.group.findMany({
      where: {
        visibility: "PUBLIC",
        members: { none: { userId: user.id } },
      },
      include: {
        _count: { select: { members: true, categories: true, suggestions: true } },
      },
      take: 10,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    groups: myMemberships.map((m) => ({
      ...m.group,
      myRole: m.role,
      joinedAt: m.joinedAt,
    })),
    discoverGroups: publicGroups,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const baseSlug = slugify(parsed.data.name) || "group";
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    const inviteCode = generateInviteCode(8);

    const group = await prisma.group.create({
      data: {
        name: parsed.data.name.trim(),
        slug,
        description: parsed.data.description?.trim() || null,
        visibility: parsed.data.visibility,
        accentColor: parsed.data.accentColor,
        creatorId: user.id,
        members: {
          create: { userId: user.id, role: "ADMIN" },
        },
        categories: {
          create: [
            {
              name: "Weekend Watchlist",
              description: "Approved titles queued for our next hangout.",
              emoji: "🍿",
              color: parsed.data.accentColor,
              createdBy: user.id,
              isDefault: true,
            },
            {
              name: "Underrated Gems",
              description: "Hidden favorites worth sharing with the crew.",
              emoji: "💎",
              color: "#10B981",
              createdBy: user.id,
            },
          ],
        },
        invitations: {
          create: {
            code: inviteCode,
            createdBy: user.id,
            role: "MEMBER",
            maxUses: 25,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        },
        activityLogs: {
          create: {
            userId: user.id,
            action: "JOINED_GROUP",
            summary: `created the group ${parsed.data.name.trim()}`,
          },
        },
      },
      include: {
        invitations: true,
        _count: { select: { members: true, categories: true, suggestions: true } },
      },
    });

    return NextResponse.json({ group }, { status: 201 });
  } catch (err) {
    console.error("Create group error:", err);
    return NextResponse.json({ error: "Failed to create group" }, { status: 500 });
  }
}
