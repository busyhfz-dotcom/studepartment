"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { suggestKeywords, type KeywordIndex } from "@/lib/title-keywords";
import styles from "./keyword-search.module.css";

type Props = {
  scope?: string;
  index?: KeywordIndex;
  value: string;
  onChange?: (text: string) => void;
  onSelect?: (text: string) => void;
  inputClass?: string;
  className?: string;
  placeholder: string;
  label: string;
  maxLength?: number;
};

export function KeywordSearch({ scope, index, value, onChange, onSelect, inputClass, className,
  placeholder, label, maxLength = 240 }: Props) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const text = onChange ? value : draft;
  const [cache, setCache] = useState<{ key: string; until: number; index: KeywordIndex }>();
  const ready = index ?? (cache && cache.key === scope ? cache.index : undefined);
  const options = useMemo(() => open && ready ? suggestKeywords(ready, text).filter(t => t.length <= maxLength) : [],
    [open, ready, text, maxLength]);
  const expanded = !!options.length;

  useEffect(() => {
    if (!open || scope === undefined || index || (cache?.key === scope && cache.until > Date.now())) return;
    const controller = new AbortController();
    fetch("/api/v1/opportunities/keywords?" + scope, { signal: controller.signal })
      .then(async r => r.ok ? r.json() : null)
      .then(data => {
        if (!controller.signal.aborted && Array.isArray(data?.titles) && Array.isArray(data.words))
          setCache({ key: scope, until: Date.now() + 45000, index: data });
      })
      .catch(() => { /* Keep ordinary search usable when suggestions are unavailable. */ });
    return () => controller.abort();
  }, [scope, open, cache, index]);

  function close() { setOpen(false); setActive(-1); }
  function choose(term: string) {
    close();
    if (onSelect) onSelect(term);
    else if (onChange) onChange(term);
    else if (field.current) {
      setDraft(term);
      field.current.value = term;
      field.current.form?.requestSubmit();
    }
  }

  return <span className={[styles.field, className].filter(Boolean).join(" ")}>
    <input className={inputClass} ref={field} name="q" maxLength={maxLength} value={text}
      role="combobox" aria-label={label} aria-autocomplete="list" aria-expanded={expanded}
      aria-controls={expanded ? id : undefined} aria-activedescendant={options[active] ? id + "-" + active : undefined}
      placeholder={placeholder} autoComplete="off" enterKeyHint="search"
      onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={close}
      onChange={event => {
        setActive(-1); setOpen(true);
        (onChange ?? setDraft)(event.target.value);
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Escape" && open) { event.preventDefault(); close(); }
        if (event.key === "Enter") {
          if (options[active]) { event.preventDefault(); choose(options[active]); }
          else close();
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          setOpen(true);
          if (!expanded) return;
          const next = event.key === "ArrowDown" ? (active + 1) % options.length : active <= 0 ? options.length - 1 : active - 1;
          setActive(next);
          document.getElementById(id + "-" + next)?.scrollIntoView({ block: "nearest" });
        }
      }} />
    {expanded && <span id={id} role="listbox" aria-label="Suggested keywords" className={styles.menu} translate="no">
      {options.map((term, i) => <span key={term} role="option" aria-selected={active === i} id={id + "-" + i}
        className={styles.option} onMouseDown={e => e.preventDefault()}
        onClick={e => { e.preventDefault(); choose(term); }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5" strokeLinecap="round"/>
        </svg>
        <span dir="auto">{term}</span>
      </span>)}
    </span>}
  </span>;
}
