import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [notifications, activity] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.activityLog.findMany({
      where: {
        OR: [
          { userId: user.id },
          { group: { members: { some: { userId: user.id } } } },
        ],
      },
      include: {
        user: { select: { id: true, name: true, username: true, avatarUrl: true } },
        group: { select: { id: true, name: true, accentColor: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  return NextResponse.json({ notifications, activity, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { notificationId } = await req.json().catch(() => ({}));
  if (notificationId) {
    await prisma.notification.update({
      where: { id: notificationId, userId: user.id },
      data: { read: true },
    });
  } else {
    await prisma.notification.updateMany({
      where: { userId: user.id, read: false },
      data: { read: true },
    });
  }

  return NextResponse.json({ ok: true });
}
