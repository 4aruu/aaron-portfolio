import { redirect } from "next/navigation";

/* NutriSwap was renamed Pakaram; old links land on the new page. */
export default function NutriswapPage() {
  redirect("/projects/pakaram");
}
