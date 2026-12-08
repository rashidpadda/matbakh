"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type State = "idle" | "loading" | "done";

/** A thin bar at the top of the window from the moment a link is clicked until the new page is in. */
export function NavigationProgress() {
  const pathname = usePathname();
  const [state, setState] = useState<State>("idle");
  const [shown, setShown] = useState(pathname);

  // The new page is in: finish the bar. Adjusting state during render avoids an extra effect pass.
  if (shown !== pathname) {
    setShown(pathname);
    if (state === "loading") setState("done");
  }

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same page (only the #section changes): nothing to load.
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      setState("loading");
    }
    function onPopState() {
      setState("loading");
    }
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useEffect(() => {
    if (state === "idle") return;
    // "done" fades out; a navigation that never lands (offline, cancelled) gives up after 12s.
    const timer = window.setTimeout(() => setState("idle"), state === "done" ? 600 : 12_000);
    return () => window.clearTimeout(timer);
  }, [state]);

  return <div className="nav-progress" data-state={state} aria-hidden="true" />;
}
