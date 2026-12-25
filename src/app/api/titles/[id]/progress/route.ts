import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { progressSchema } from "@/lib/validators";
import { emitGroupEvent } from "@/lib/events";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: titleId } = await context.params;
  const body = await req.json();
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const title = await prisma.entertainmentTitle.findUnique({ where: { id: titleId } });
  if (!title) return NextResponse.json({ error: "Title not found" }, { status: 404 });

  const { status, episodesWatched, personalRating, notes } = parsed.data;

  const progress = await prisma.watchProgress.upsert({
    where: { userId_titleId: { userId: user.id, titleId } },
    create: {
      userId: user.id,
      titleId,
      status,
      episodesWatched: episodesWatched ?? (status === "WATCHED" ? title.episodeCount ?? 0 : 0),
      personalRating: personalRating ?? null,
      notes: notes ?? null,
      startedAt: status === "WATCHING" ? new Date() : null,
      completedAt: status === "WATCHED" ? new Date() : null,
    },
    update: {
      status,
      ...(episodesWatched !== undefined ? { episodesWatched } : {}),
      ...(personalRating !== undefined ? { personalRating } : {}),
      ...(notes !== undefined ? { notes } : {}),
      ...(status === "WATCHED" ? { completedAt: new Date() } : {}),
    },
  });

  // Broadcast to user's groups
  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    select: { groupId: true },
  });

  const actionLabel =
    status === "WATCHED"
      ? `finished ${title.title}${personalRating ? ` (${personalRating}/10)` : ""}`
      : status === "WATCHING"
      ? `started watching ${title.title}`
      : `marked ${title.title} as ${status.replaceAll("_", " ").toLowerCase()}`;

  await prisma.activityLog.create({
    data: {
      userId: user.id,
      groupId: memberships[0]?.groupId ?? null,
      action: status === "WATCHED" ? "WATCHED" : "UPDATED_PROGRESS",
      summary: actionLabel,
      meta: JSON.stringify({ titleId, status, personalRating }),
    },
  });

  for (const m of memberships) {
    emitGroupEvent({
      type: "PROGRESS_UPDATED",
      groupId: m.groupId,
      payload: { userId: user.id, titleId, status },
    });
  }

  return NextResponse.json({ progress });
}
