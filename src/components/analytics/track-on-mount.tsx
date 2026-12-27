"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/track";
import type { AnalyticsEvent, AnalyticsEvents } from "@/lib/analytics/events";

/**
 * Lets a server page send an event once it is shown. `onceKey` stops a reload from counting twice; it is kept only
 * in this tab's session storage and is never sent.
 */
export function TrackOnMount<E extends AnalyticsEvent>({ event, props, onceKey }: { event: E; props: AnalyticsEvents[E]; onceKey?: string }) {
  const sent = JSON.stringify(props);
  useEffect(() => {
    if (onceKey) {
      const k = `kl-sent:${event}:${onceKey}`;
      try {
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, "1");
      } catch {}
    }
    // The cast gets around the conditional rest-tuple type of track(); `sent` came from typed props.
    (track as (e: E, p: AnalyticsEvents[E]) => void)(event, JSON.parse(sent));
  }, [event, sent, onceKey]);
  return null;
}
