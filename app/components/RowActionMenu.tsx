"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface RowAction { label: string; onClick: () => void; destructive?: boolean; disabled?: boolean; }

export default function RowActionMenu({ actions }: { actions: RowAction[] }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, right: 0 });
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = button.current?.getBoundingClientRect();
      if (!rect) return;
      const menuHeight = menu.current?.offsetHeight ?? 90;
      const below = rect.bottom + menuHeight + 8 <= window.innerHeight;
      setPosition({ top: below ? rect.bottom + 4 : Math.max(8, rect.top - menuHeight - 4), right: Math.max(8, window.innerWidth - rect.right) });
    };
    const outside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!button.current?.contains(target) && !menu.current?.contains(target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    place();
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", escape); window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); };
  }, [open]);
  return <>
    <button ref={button} type="button" aria-label="Open row actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-400">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>
    </button>
    {open && typeof document !== "undefined" && createPortal(<div ref={menu} role="menu" style={{ top: position.top, right: position.right }} className="fixed z-[1000] min-w-28 rounded-md border border-gray-200 bg-white py-1 shadow-xl">
      {actions.map((action) => <button key={action.label} type="button" role="menuitem" disabled={action.disabled} onClick={() => { setOpen(false); action.onClick(); }} className={`block w-full px-3 py-2 text-left text-xs font-medium disabled:opacity-50 ${action.destructive ? "text-red-600 hover:bg-red-50" : "text-gray-700 hover:bg-gray-50"}`}>{action.label}</button>)}
    </div>, document.body)}
  </>;
}
