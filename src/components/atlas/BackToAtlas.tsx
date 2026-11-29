"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { FROM_CARD_KEY } from "./CaseLink";

/* The opener's pieces and the card's pieces that fold into each other. The
   names match the ones React's <ViewTransition> uses on the way in. */
const PIECES: Array<[suffix: string, cls: string, page: string, card: string]> = [
  ["box", "cs-box", ".cs-open-bg", ".tl-card-bg"],
  ["meta", "cs-morph", ".cs-open-meta", ".tl-card-head"],
  ["title", "cs-morph", ".cs-title", ".tl-title"],
];

type Styled = HTMLElement & { style: CSSStyleDeclaration & { viewTransitionClass?: string } };

function name(root: ParentNode | null, side: 2 | 3, id: string, on: boolean) {
  if (!root) return;
  for (const p of PIECES) {
    const el = root.querySelector<Styled>(p[side]);
    if (!el) continue;
    el.style.viewTransitionName = on ? `case-${id}-${p[0]}` : "";
    el.style.viewTransitionClass = on ? p[1] : "";
  }
}

function readFrom(): { id: string; y: number } | null {
  try {
    const raw = sessionStorage.getItem(FROM_CARD_KEY);
    return raw ? (JSON.parse(raw) as { id: string; y: number }) : null;
  } catch {
    return null;
  }
}

/* Resolves once the homepage card is in the DOM, or after a timeout. Polls
   with setTimeout: animation frames are paused while a view transition is
   waiting for its update, so requestAnimationFrame would never fire here. */
function waitForCard(id: string, ms = 1500): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = () => {
      const card = document.querySelector<HTMLElement>(`[data-case-card="${id}"]`);
      if (card && location.pathname === "/") return resolve(card);
      if (performance.now() - start > ms) return resolve(null);
      window.setTimeout(tick, 16);
    };
    tick();
  });
}

/* Fold the case study back into its card: go back in history, put the
   homepage at the scroll position the card was opened from, reveal and focus
   the card, and let a view transition morph the opener into it. */
async function foldBack(id: string, y: number, go: () => void) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const land = async () => {
    const card = await waitForCard(id);
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
    if (!card) return null;
    // Focusing the card's link reveals it at once (TimelineReveal listens for
    // focusin) and leaves keyboard users where they were.
    card.querySelector<HTMLElement>(".tl-go")?.focus({ preventScroll: true });
    return card;
  };
  if (reduce || !document.startViewTransition) {
    go();
    await land();
    return;
  }
  name(document.querySelector(".cs-open"), 2, id, true);
  let card: HTMLElement | null = null;
  const vt = document.startViewTransition(async () => {
    name(document.querySelector(".cs-open"), 2, id, false);
    go();
    card = await land();
    name(card, 3, id, true);
  });
  try {
    await vt.finished;
  } finally {
    name(card, 3, id, false);
  }
}

/* "Back to the atlas". If this case study was opened from its timeline card,
   it folds back into that card. Otherwise it is a plain link to the project's
   plate. The browser's own Back button folds back too, where it can. */
export default function BackToAtlas({
  id,
  href,
  className,
  children,
}: {
  id: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const folding = useRef(false);

  // Browser Back from a case study opened by its card: the same fold. It
  // listens to the Navigation API's "navigate" event, which fires while this
  // page is still on screen (popstate comes too late: Next.js has already
  // swapped the page by then). Browsers without it just go back.
  useEffect(() => {
    type NavEvent = Event & { navigationType?: string; destination?: { url: string } };
    const nav = (window as unknown as { navigation?: EventTarget }).navigation;
    if (!nav) return;
    const onNavigate = (e: Event) => {
      const ev = e as NavEvent;
      if (folding.current || ev.navigationType !== "traverse" || !ev.destination) return;
      const from = readFrom();
      if (!from || from.id !== id || new URL(ev.destination.url).pathname !== "/") return;
      folding.current = true;
      void foldBack(id, from.y, () => {});
    };
    nav.addEventListener("navigate", onNavigate);
    return () => nav.removeEventListener("navigate", onNavigate);
  }, [id]);

  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        const from = readFrom();
        if (!from || from.id !== id || window.history.length < 2 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        folding.current = true;
        void foldBack(id, from.y, () => router.back());
      }}
    >
      {children}
    </Link>
  );
}
