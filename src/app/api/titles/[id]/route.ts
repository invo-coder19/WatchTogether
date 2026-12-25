import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const title = await prisma.entertainmentTitle.findUnique({
    where: { id },
    include: {
      reviews: {
        include: { user: { select: { id: true, name: true, username: true, avatarUrl: true } } },
        orderBy: { createdAt: "desc" },
      },
      comments: {
        where: { parentId: null },
        include: {
          user: { select: { id: true, name: true, username: true, avatarUrl: true } },
          reactions: true,
          replies: {
            include: {
              user: { select: { id: true, name: true, username: true, avatarUrl: true } },
              reactions: true,
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      watchProgress: {
        include: { user: { select: { id: true, name: true, username: true, avatarUrl: true } } },
      },
    },
  });

  if (!title) return NextResponse.json({ error: "Title not found" }, { status: 404 });

  const myProgress = user
    ? title.watchProgress.find((w) => w.userId === user.id) ?? null
    : null;

  return NextResponse.json({ title, myProgress });
}
