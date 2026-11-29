"use client";

import { useLayoutEffect } from "react";
import { OPENING_KEY } from "./CaseLink";

/* When a timeline card opens this case study, start at the top of the page
   before the view transition captures it, so the card unfolds into the opener
   rather than into wherever the homepage was scrolled. Runs once per opening. */
export default function ScrollTopOnOpen({ id }: { id: string }) {
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem(OPENING_KEY) !== id) return;
      sessionStorage.removeItem(OPENING_KEY);
    } catch {
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id]);
  return null;
}
