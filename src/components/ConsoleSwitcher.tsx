"use client";

import type { ConsoleEntry } from "@/lib/useMe";
import { ConsoleMenu } from "./ConsoleMenu";

export type { ConsoleEntry };

// Keep the order, labels and destinations assigned to this account by /auth/me.
export default function ConsoleSwitcher({ consoles, current }: { consoles: readonly ConsoleEntry[]; current: ConsoleEntry["key"] }) {
  return <ConsoleMenu consoles={consoles} current={current} className="fieldConsoleMenu" />;
}
