import { EventEmitter } from "events";

export interface GroupRealtimeEvent {
  type:
    | "SUGGESTION_ADDED"
    | "VOTE_UPDATED"
    | "CATEGORY_UPDATED"
    | "PROGRESS_UPDATED"
    | "COMMENT_ADDED"
    | "PARTY_UPDATED"
    | "MEMBER_UPDATED"
    | "ACTIVITY";
  groupId: string;
  payload?: Record<string, unknown>;
  timestamp: string;
}

const globalForEvents = globalThis as unknown as {
  wtEventBus: EventEmitter | undefined;
};

export const groupEventBus = globalForEvents.wtEventBus ?? new EventEmitter();
groupEventBus.setMaxListeners(100);

if (process.env.NODE_ENV !== "production") {
  globalForEvents.wtEventBus = groupEventBus;
}

export function emitGroupEvent(event: Omit<GroupRealtimeEvent, "timestamp">) {
  groupEventBus.emit(`group:${event.groupId}`, {
    ...event,
    timestamp: new Date().toISOString(),
  } satisfies GroupRealtimeEvent);
}
