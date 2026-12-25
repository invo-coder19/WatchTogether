import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { watchPartySchema } from "@/lib/validators";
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
  const parsed = watchPartySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid watch party data" }, { status: 400 });
  }

  const d = parsed.data;
  const proposedDate = new Date(d.proposedDate);
  const altDate = new Date(proposedDate.getTime() + 86_400_000);

  const dateOptions =
    d.dateOptions && d.dateOptions.length > 0
      ? d.dateOptions.map((o, idx) => ({
          id: `opt-${idx}-${Date.now()}`,
          label: o.label,
          isoDate: o.isoDate,
          voterIds: idx === 0 ? [user.id] : [],
        }))
      : [
          {
            id: `opt-0-${Date.now()}`,
            label: proposedDate.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
            isoDate: proposedDate.toISOString(),
            voterIds: [user.id],
          },
          {
            id: `opt-1-${Date.now()}`,
            label: altDate.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
            isoDate: altDate.toISOString(),
            voterIds: [],
          },
        ];

  const party = await prisma.watchParty.create({
    data: {
      groupId,
      titleId: d.titleId,
      hostId: user.id,
      name: d.name.trim(),
      description: d.description?.trim() || null,
      proposedDate,
      dateOptions: JSON.stringify(dateOptions),
      locationType: d.locationType,
      locationNote: d.locationNote?.trim() || null,
      status: "PROPOSED",
      rsvps: {
        create: { userId: user.id, status: "GOING" },
      },
    },
    include: {
      title: true,
      host: { select: { id: true, name: true, username: true, avatarUrl: true } },
      rsvps: {
        include: { user: { select: { id: true, name: true, username: true, avatarUrl: true } } },
      },
    },
  });

  await prisma.activityLog.create({
    data: {
      groupId,
      userId: user.id,
      action: "PARTY_CREATED",
      summary: `proposed Watch Party: ${party.name}`,
    },
  });

  const others = await prisma.groupMember.findMany({
    where: { groupId, userId: { not: user.id } },
    select: { userId: true },
  });
  if (others.length > 0) {
    await prisma.notification.createMany({
      data: others.map((m) => ({
        userId: m.userId,
        type: "PARTY_INVITE",
        title: "New Watch Party proposed!",
        message: `${user.name} proposed "${party.name}". Vote on a date & RSVP!`,
        link: `/groups/${groupId}`,
      })),
    });
  }

  emitGroupEvent({ type: "PARTY_UPDATED", groupId, payload: { partyId: party.id } });
  return NextResponse.json({ party }, { status: 201 });
}
