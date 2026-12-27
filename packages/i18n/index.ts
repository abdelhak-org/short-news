import ar from "./ar.ts";
import de from "./de.ts";
import en from "./en.ts";
export const copy = { en, de, ar } satisfies Record<
  import("@short-news/contracts").Language,
  typeof en
>;
