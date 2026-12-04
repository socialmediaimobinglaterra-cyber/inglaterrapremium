"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";

type Item = { label: string; icon: LucideIcon; href?: string; target?: string; onSelect?: () => void; danger?: boolean; separator?: boolean };
export function DropdownMenu({ label, trigger, items, className = "cms-button", title }: { label: string; trigger: ReactNode; items: Item[]; className?: string; title?: string }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({left: 0, top: 0});
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const first = useRef(0);
  const id = useId();
  function close(restore = false) { setOpen(false); if (restore) button.current?.focus(); }
  useLayoutEffect(() => {
    if (!open || !menu.current || !button.current) return;
    const update = () => {
      const anchor = button.current!.getBoundingClientRect();
      const box = menu.current!.getBoundingClientRect();
      const viewport = button.current!.ownerDocument.defaultView!;
      const top = anchor.bottom + 6 + box.height <= viewport.innerHeight - 8 ? anchor.bottom + 6 : anchor.top - 6 - box.height;
      setPosition({left: Math.max(8, Math.min(anchor.right - box.width, viewport.innerWidth - box.width - 8)), top: Math.max(8, top)});
    };
    update();
    const entries = menu.current.querySelectorAll<HTMLElement>('[role="menuitem"]');
    entries[first.current === -1 ? entries.length - 1 : 0]?.focus();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node) && !button.current?.contains(event.target as Node)) close(); };
    const focusOutside = (event: FocusEvent) => { if (!menu.current?.contains(event.target as Node) && event.target !== button.current) close(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", focusOutside);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", focusOutside); };
  }, [open]);
  return <><button ref={button} type="button" title={title} className={className} aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => {first.current = 0; setOpen(!open);}} onKeyDown={event => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {event.preventDefault(); first.current = event.key === "ArrowUp" ? -1 : 0; setOpen(true);}
    if (event.key === "Escape") close(true);
  }}>{trigger}</button>{open && createPortal(<div ref={menu} id={id} role="menu" aria-label={label} className="cms-dropdown" style={position} onKeyDown={event => {
    const entries = Array.from(menu.current!.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const index = entries.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {event.preventDefault(); event.stopPropagation(); close(true);}
    else if (event.key === "Tab") {close(true);}
    else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      entries[event.key === "Home" ? 0 : event.key === "End" ? entries.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + entries.length) % entries.length]?.focus();
    } else if (event.key.length === 1 && event.key !== " ") {
      const matching = [...entries.slice(index + 1), ...entries.slice(0, index + 1)].find(el => el.textContent?.trim().toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));
      matching?.focus();
    }
  }}>{items.map(({label: text, icon: Icon, href, target, onSelect, danger, separator}, index) => <div key={`${text}-${index}`} role="none">{separator && <div role="separator" className="cms-dropdown-divider"/>}{href ? <a role="menuitem" tabIndex={-1} className="cms-dropdown-item" href={href} target={target} rel={target === "_blank" ? "noopener noreferrer" : undefined} onClick={() => close(true)} onKeyDown={event => {if(event.key === " "){event.preventDefault();event.currentTarget.click();}}}><Icon size={16} aria-hidden="true"/>{text}</a> : <button role="menuitem" tabIndex={-1} type="button" className={`cms-dropdown-item ${danger ? "cms-dropdown-danger" : ""}`} onClick={() => {close(true); onSelect?.();}}><Icon size={16} aria-hidden="true"/>{text}</button>}</div>)}</div>, button.current!.ownerDocument.body)}</>;
}
