import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emitGroupEvent } from "@/lib/events";

interface DateOption {
  id: string;
  label: string;
  isoDate: string;
  voterIds: string[];
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: partyId } = await context.params;
  const party = await prisma.watchParty.findUnique({ where: { id: partyId } });
  if (!party) return NextResponse.json({ error: "Watch party not found" }, { status: 404 });

  const membership = await requireGroupMembership(party.groupId, user.id);
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();

  // RSVP toggle
  if (body.action === "RSVP" && ["GOING", "MAYBE", "DECLINED"].includes(body.status)) {
    const rsvp = await prisma.watchPartyRsvp.upsert({
      where: { partyId_userId: { partyId, userId: user.id } },
      update: { status: body.status },
      create: { partyId, userId: user.id, status: body.status },
    });
    emitGroupEvent({ type: "PARTY_UPDATED", groupId: party.groupId });
    return NextResponse.json({ rsvp });
  }

  // Date option vote toggle
  if (body.action === "VOTE_DATE" && body.optionId) {
    let options: DateOption[] = [];
    try {
      options = JSON.parse(party.dateOptions);
    } catch {
      options = [];
    }
    options = options.map((opt) => {
      if (opt.id !== body.optionId) return opt;
      const set = new Set(opt.voterIds ?? []);
      if (set.has(user.id)) set.delete(user.id);
      else set.add(user.id);
      return { ...opt, voterIds: [...set] };
    });
    const updated = await prisma.watchParty.update({
      where: { id: partyId },
      data: { dateOptions: JSON.stringify(options) },
    });
    emitGroupEvent({ type: "PARTY_UPDATED", groupId: party.groupId });
    return NextResponse.json({ party: updated, dateOptions: options });
  }

  // Confirm status
  if (body.action === "SET_STATUS" && ["PROPOSED", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(body.status)) {
    const updated = await prisma.watchParty.update({
      where: { id: partyId },
      data: { status: body.status },
    });
    emitGroupEvent({ type: "PARTY_UPDATED", groupId: party.groupId });
    return NextResponse.json({ party: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: partyId } = await context.params;
  const party = await prisma.watchParty.findUnique({ where: { id: partyId } });
  if (!party) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (party.hostId !== user.id) {
    return NextResponse.json({ error: "Only the host can delete this watch party" }, { status: 403 });
  }
  await prisma.watchParty.delete({ where: { id: partyId } });
  emitGroupEvent({ type: "PARTY_UPDATED", groupId: party.groupId });
  return NextResponse.json({ ok: true });
}
