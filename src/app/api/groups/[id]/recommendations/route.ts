import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireGroupMembership } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeGroupOverlap, getGroupRecommendations } from "@/lib/ai-engine";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: groupId } = await context.params;
  const membership = await requireGroupMembership(groupId, user.id);
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) return NextResponse.json({ error: "Group not found" }, { status: 404 });
  if (group.visibility === "PRIVATE" && !membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const mode = (req.nextUrl.searchParams.get("mode") || "PERFECT_MATCH") as
    | "PERFECT_MATCH"
    | "TASTE_CLASH"
    | "HIDDEN_GEM"
    | "GROUP_DECISION";

  const [recommendations, overlap] = await Promise.all([
    getGroupRecommendations(groupId, mode, 10),
    analyzeGroupOverlap(groupId),
  ]);

  // Persist top recommendation snapshot for history (best-effort)
  if (recommendations.length > 0 && mode === "PERFECT_MATCH") {
    const top = recommendations[0];
    await prisma.recommendationHistory
      .create({
        data: {
          groupId,
          userId: user.id,
          titleId: top.titleId,
          mode,
          score: top.score,
          explanation: top.explanation,
          metadata: JSON.stringify(top.breakdown),
        },
      })
      .catch(() => null);
  }

  return NextResponse.json({
    mode,
    recommendations,
    overlap,
    llmEnabled: Boolean(process.env.OPENAI_API_KEY),
  });
}
