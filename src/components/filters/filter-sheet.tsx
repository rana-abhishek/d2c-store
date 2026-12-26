"use client";

import { useEffect, useRef, useState } from "react";

/** Phone filters: a button that opens the filter form in a modal sheet. <dialog> traps focus, handles Escape and returns focus to the button. */
export function FilterSheet({ count, children }: { count: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 64rem)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-controls="filter-sheet"
        className="min-h-11 rounded-pill border-[1.5px] border-plum px-5 font-semibold"
      >
        {count > 0 ? `Filters (${count})` : "Filters"}
      </button>
      <dialog
        ref={ref}
        id="filter-sheet"
        aria-label="Filters"
        onClose={close}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0 text-plum"
      >
        <div className="flex h-full flex-col overflow-y-auto">
          <div className="flex items-center justify-between border-b border-rule px-gutter py-3">
            <span className="font-display text-[1.6875rem]">Filters</span>
            <button type="button" onClick={close} className="min-h-11 px-2 font-semibold">
              Close
            </button>
          </div>
          <div className="px-gutter py-5">{children}</div>
        </div>
      </dialog>
    </div>
  );
}
