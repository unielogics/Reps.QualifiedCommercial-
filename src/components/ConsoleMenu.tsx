"use client";

// Vendored from QCDashboard/src/components alongside ConsoleMenu.module.css
// in Field Desk, Audit and Capital Partners. Hosts supply authorized links.
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./ConsoleMenu.module.css";

type Props = {
  consoles: ReadonlyArray<{ key: string; label: string; url: string }>;
  current: string;
  className?: string;
  extraGroup?: { label: string; links: ReactNode };
};

const margin = 12;
const gap = 8;

export function ConsoleMenu(props: Props) {
  if (props.consoles.length < 2 && !props.extraGroup) return null;
  return <Dropdown {...props} />;
}

function Dropdown({ consoles, current, className, extraGroup }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const startAtEnd = useRef(false);
  const menuId = useId();
  const labelId = useId();
  const active = consoles.find(item => item.key === current);
  const choices = () => Array.from(panel.current?.querySelectorAll<HTMLAnchorElement>('a[role="menuitem"]') ?? []);

  useLayoutEffect(() => {
    const button = trigger.current;
    const menu = panel.current;
    if (!open || !button || !menu) return;
    const place = () => {
      const rect = button.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
        setOpen(false);
        return;
      }
      const width = document.documentElement.clientWidth;
      const below = window.innerHeight - rect.bottom - margin - gap;
      const above = rect.top - margin - gap;
      const flip = below < menu.scrollHeight && above > below;
      menu.style.maxHeight = Math.max(0, flip ? above : below) + "px";
      menu.style.top = (flip ? rect.top - gap - menu.offsetHeight : rect.bottom + gap) + "px";
      menu.style.left = Math.max(margin, Math.min(rect.right, width - margin) - menu.offsetWidth) + "px";
    };
    place();
    const items = choices();
    const initial = startAtEnd.current ? items[items.length - 1] : items[0];
    (initial ?? menu).focus();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Tab") {
      close();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    const items = choices();
    if (event.key === " " && event.target instanceof HTMLAnchorElement) {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (!items.length || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = items.indexOf(document.activeElement as HTMLAnchorElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next].focus();
  }

  return (
    <span className={[styles.root, className].filter(Boolean).join(" ")}>
      <button
        type="button" ref={trigger} className={styles.trigger}
        aria-label="Switch view" aria-describedby={labelId} aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          startAtEnd.current = false;
          setOpen(!open);
        }}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            startAtEnd.current = event.key === "ArrowUp";
            setOpen(true);
          }
        }}
      >
        <span id={labelId}>{active?.label ?? "Switch view"}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && createPortal(
        <>
          <div className={styles.scrim} onClick={close} />
          <div
            id={menuId} ref={panel} className={styles.panel} role="menu" aria-label="Switch view"
            tabIndex={-1} onKeyDown={onKeyDown}
            onClick={event => { if ((event.target as Element).closest("a")) close(); }}
          >
            {consoles.length > 0 && (
              <div role="group" aria-label="Consoles">
                <div className={styles.heading} aria-hidden="true">Consoles</div>
                {consoles.map(item => item.key === current ? (
                  <span key={item.key} role="menuitem" aria-disabled="true" aria-current="page">
                    {item.label}
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  </span>
                ) : (
                  <a key={item.key} role="menuitem" tabIndex={-1} href={item.url}>{item.label}</a>
                ))}
              </div>
            )}
            {extraGroup && (
              <div role="group" aria-label={extraGroup.label}>
                <div className={styles.heading} aria-hidden="true">{extraGroup.label}</div>
                {extraGroup.links}
              </div>
            )}
          </div>
        </>,
        trigger.current?.closest('.app[data-dark="1"]') ?? document.body,
      )}
    </span>
  );
}
