export { languages } from "@short-news/contracts";
export { copy } from "@short-news/i18n";
export const tabs = ["home", "explore", "saved", "settings"] as const;
export type Tab = (typeof tabs)[number];
