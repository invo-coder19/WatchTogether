import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, canModerate, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emitGroupEvent } from "@/lib/events";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; categoryId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: groupId, categoryId } = await context.params;
  const membership = await requireGroupMembership(groupId, user.id);
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();

  // Toggle follow
  if (body.action === "TOGGLE_FOLLOW") {
    const existing = await prisma.categoryFollow.findUnique({
      where: { categoryId_userId: { categoryId, userId: user.id } },
    });
    if (existing) {
      await prisma.categoryFollow.delete({ where: { id: existing.id } });
      return NextResponse.json({ following: false });
    }
    await prisma.categoryFollow.create({ data: { categoryId, userId: user.id } });
    return NextResponse.json({ following: true });
  }

  // Add title to category
  if (body.action === "ADD_TITLE" && body.titleId) {
    const ct = await prisma.categoryTitle.upsert({
      where: { categoryId_titleId: { categoryId, titleId: body.titleId } },
      update: { archived: false, note: body.note ?? null },
      create: { categoryId, titleId: body.titleId, addedBy: user.id, note: body.note ?? null },
      include: { title: true },
    });
    emitGroupEvent({ type: "CATEGORY_UPDATED", groupId });
    return NextResponse.json({ categoryTitle: ct });
  }

  // Remove title from category
  if (body.action === "REMOVE_TITLE" && body.titleId) {
    await prisma.categoryTitle.deleteMany({
      where: { categoryId, titleId: body.titleId },
    });
    emitGroupEvent({ type: "CATEGORY_UPDATED", groupId });
    return NextResponse.json({ ok: true });
  }

  // Move title to another category
  if (body.action === "MOVE_TITLE" && body.titleId && body.targetCategoryId) {
    await prisma.$transaction([
      prisma.categoryTitle.deleteMany({ where: { categoryId, titleId: body.titleId } }),
      prisma.categoryTitle.upsert({
        where: { categoryId_titleId: { categoryId: body.targetCategoryId, titleId: body.titleId } },
        update: { archived: false },
        create: { categoryId: body.targetCategoryId, titleId: body.titleId, addedBy: user.id },
      }),
    ]);
    emitGroupEvent({ type: "CATEGORY_UPDATED", groupId });
    return NextResponse.json({ ok: true });
  }

  // Rename / edit category
  const updated = await prisma.category.update({
    where: { id: categoryId, groupId },
    data: {
      ...(body.name ? { name: String(body.name).trim() } : {}),
      ...(body.description !== undefined ? { description: String(body.description).trim() } : {}),
      ...(body.emoji ? { emoji: String(body.emoji) } : {}),
      ...(body.color ? { color: String(body.color) } : {}),
    },
  });
  emitGroupEvent({ type: "CATEGORY_UPDATED", groupId });
  return NextResponse.json({ category: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string; categoryId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: groupId, categoryId } = await context.params;
  const membership = await requireGroupMembership(groupId, user.id);
  if (!membership || !canModerate(membership.role)) {
    return NextResponse.json({ error: "Only admins/moderators can delete categories" }, { status: 403 });
  }

  await prisma.category.delete({ where: { id: categoryId, groupId } });
  emitGroupEvent({ type: "CATEGORY_UPDATED", groupId });
  return NextResponse.json({ ok: true });
}
