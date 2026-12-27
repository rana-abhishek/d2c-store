"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { track } from "@/lib/analytics/track";
import { finishGiftBox } from "@/server/gift-box";

/**
 * One GET form holds the whole builder, so it works with JavaScript off (the server turns the buttons into the
 * canonical URL). With JavaScript, the size, add and remove buttons update the URL in place with no page reload.
 * The finish button posts to the server action instead.
 */
export function GiftForm({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (!submitter || submitter.dataset.finish !== undefined || !submitter.name || submitter.name.startsWith("$ACTION")) return; // finish button: let the server action run
    e.preventDefault();
    const q = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget)) if (typeof v === "string" && !k.startsWith("$ACTION")) q.append(k, v);
    q.append(submitter.name, submitter.value);
    router.replace(`/gift-box?${q.toString()}`, { scroll: false });
  }
  return (
    <form method="get" action="/gift-box" onSubmit={onSubmit}>
      {children}
    </form>
  );
}

export function FinishButton({ disabled, className, jars }: { disabled: boolean; className: string; jars: number }) {
  return (
    <button type="submit" data-finish onClick={() => track("gift_box_added", { jars })} formAction={finishGiftBox} formMethod="post" disabled={disabled} className={className}>
      Add box to cart
    </button>
  );
}
