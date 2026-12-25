import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createCategorySchema } from "@/lib/validators";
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
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid category" }, { status: 400 });
  }

  try {
    const category = await prisma.category.create({
      data: {
        groupId,
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() || null,
        emoji: parsed.data.emoji || "🎬",
        color: parsed.data.color || "#8B5CF6",
        createdBy: user.id,
      },
      include: { titles: true, follows: true },
    });

    await prisma.activityLog.create({
      data: {
        groupId,
        userId: user.id,
        action: "CATEGORY_CREATED",
        summary: `created category ${category.name}`,
      },
    });
    emitGroupEvent({ type: "CATEGORY_UPDATED", groupId, payload: { categoryId: category.id } });
    return NextResponse.json({ category }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "A category with this name already exists" }, { status: 409 });
  }
}
