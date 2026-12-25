import { NextRequest } from "next/server";
import { getCurrentUser, requireGroupMembership } from "@/lib/auth";
import { groupEventBus, type GroupRealtimeEvent } from "@/lib/events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await context.params;
  const membership = await requireGroupMembership(id, user.id);
  if (!membership) return new Response("Forbidden", { status: 403 });

  const encoder = new TextEncoder();
  const channel = `group:${id}`;

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          // stream closed
        }
      };

      send({ type: "CONNECTED", groupId: id, timestamp: new Date().toISOString() });

      const onEvent = (event: GroupRealtimeEvent) => send(event);
      groupEventBus.on(channel, onEvent);

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          clearInterval(keepAlive);
        }
      }, 25000);

      req.signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        groupEventBus.off(channel, onEvent);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
