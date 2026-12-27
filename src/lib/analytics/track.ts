import { isAdminPath, routePattern, sanitizeProperties } from "./sanitize";
import type { AnalyticsEvent, AnalyticsEvents } from "./events";

type PostHog = typeof import("posthog-js").default;
let loading: Promise<PostHog> | null = null;

/** Both variables must be set, and this must be the browser. Read inline so Next can bake the values in. */
function enabled(): boolean {
  return typeof window !== "undefined" && !!process.env.NEXT_PUBLIC_POSTHOG_KEY && !!process.env.NEXT_PUBLIC_POSTHOG_HOST;
}

function load(): Promise<PostHog> {
  loading ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      // No cookie, no local storage: nothing is stored, so no banner is needed.
      persistence: "memory",
      person_profiles: "identified_only",
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      // Dashboard settings must never switch these on: heatmaps key data by raw URL, exceptions carry free text.
      capture_heatmaps: false,
      capture_dead_clicks: false,
      capture_performance: false,
      capture_exceptions: false,
      disable_web_experiments: true,
      save_referrer: false,
      disable_external_dependency_loading: true,
      disable_surveys: true,
      disable_conversations: true,
      advanced_disable_flags: true,
      advanced_disable_decide: true,
      ip: false,
      before_send: (event) => {
        if (!event || isAdminPath(window.location.pathname)) return null;
        event.properties = sanitizeProperties(event.properties ?? {});
        // Person info would carry the initial URL and referrer.
        delete event.$set;
        delete event.$set_once;
        return event;
      },
    });
    return posthog;
  });
  return loading;
}

/** Sends one named event. Does nothing without a key, on the server, or on /admin. Never throws. */
export function track<E extends AnalyticsEvent>(event: E, ...props: AnalyticsEvents[E] extends Record<string, never> ? [] : [AnalyticsEvents[E]]): void {
  if (!enabled() || isAdminPath(window.location.pathname)) return;
  load().then((ph) => ph.capture(event, sanitizeProperties(props[0] ?? {}))).catch(() => {});
}

/** A page view that carries the route pattern only. */
export function trackPageview(pathname: string): void {
  if (!enabled() || isAdminPath(pathname)) return;
  load().then((ph) => ph.capture("$pageview", { $current_url: routePattern(pathname), $pathname: routePattern(pathname) })).catch(() => {});
}
