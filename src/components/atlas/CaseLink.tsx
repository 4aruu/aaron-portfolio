"use client";

import Link from "next/link";

/* Session keys shared by the card-to-case-study transition:
   FROM_CARD_KEY  which card opened the case study, and the homepage scroll
                  position at that moment, so Back can return to that card;
   OPENING_KEY    one-shot flag: the case study should start at the top before
                  the transition captures it (see ScrollTopOnOpen). */
export const FROM_CARD_KEY = "atlas:from-card";
export const OPENING_KEY = "atlas:opening";

/* A link from a timeline card to its case study. It notes which card was
   opened; React's <ViewTransition> does the unfolding (see Plate06). */
export default function CaseLink({
  href,
  id,
  className,
  children,
}: {
  href: string;
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={className}
      scroll={false}
      onClick={() => {
        try {
          sessionStorage.setItem(FROM_CARD_KEY, JSON.stringify({ id, y: window.scrollY }));
          sessionStorage.setItem(OPENING_KEY, id);
        } catch {
          /* storage blocked: Back falls back to the plate link */
        }
      }}
    >
      {children}
    </Link>
  );
}
