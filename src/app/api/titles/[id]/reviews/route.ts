import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validators";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: titleId } = await context.params;
  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid review" }, { status: 400 });
  }

  const review = await prisma.review.upsert({
    where: { userId_titleId: { userId: user.id, titleId } },
    create: {
      userId: user.id,
      titleId,
      rating: parsed.data.rating,
      body: parsed.data.body.trim(),
      spoilers: Boolean(parsed.data.spoilers),
    },
    update: {
      rating: parsed.data.rating,
      body: parsed.data.body.trim(),
      spoilers: Boolean(parsed.data.spoilers),
    },
    include: {
      user: { select: { id: true, name: true, username: true, avatarUrl: true } },
    },
  });

  // Also sync rating to watch progress
  await prisma.watchProgress.upsert({
    where: { userId_titleId: { userId: user.id, titleId } },
    create: { userId: user.id, titleId, status: "WATCHED", personalRating: parsed.data.rating, completedAt: new Date() },
    update: { personalRating: parsed.data.rating },
  });

  return NextResponse.json({ review }, { status: 201 });
}
