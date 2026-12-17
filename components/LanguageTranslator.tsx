"use client";

// Site translation with our own control, floating at the bottom left of every page. Google's translation engine runs hidden underneath (its
// toolbar, banner, tooltips and highlights are suppressed in globals.css), so visitors only ever see this control.
// Staff choose the languages in Admin → Settings. With English plus one other language the control is a
// one-tap EN | ES switch; with more it opens a short menu.

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { useData } from "@/lib/store";
import { siteLanguages } from "@/lib/languages";

type TranslateWindow = Window & {
  lctcTranslateReady?: () => void;
  google?: { translate?: { TranslateElement?: new (options: Record<string, unknown>, elementId: string) => unknown } };
};

// Translation swaps React's text nodes for <font> wrappers. Without this, the next re-render throws
// "removeChild: not a child" and the page stops responding to clicks.
function patchDomForTranslation() {
  const proto = Node.prototype as Node & { __lctcPatched?: boolean };
  if (proto.__lctcPatched) return;
  proto.__lctcPatched = true;
  const removeChild = proto.removeChild;
  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child) as T;
  };
  const insertBefore = proto.insertBefore;
  proto.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return node;
    return insertBefore.call(this, node, ref) as T;
  };
}

function readCookieLang() {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "en";
}

function writeCookie(code: string) {
  const host = location.hostname;
  const domains = ["", host, "." + host.split(".").slice(-2).join(".")];
  for (const d of domains) {
    const dom = d ? `;domain=${d}` : "";
    document.cookie = code === "en"
      ? `googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/${dom}`
      : `googtrans=/en/${code};path=/${dom};max-age=31536000`;
  }
}

// "floating" sits at the bottom left of the public site; "admin" sits in the dashboard sidebar.
export default function LanguageTranslator({ placement = "floating" }: { placement?: "floating" | "admin" }) {
  const settings = useData("settings");
  const langs = siteLanguages(settings.languages);
  const codes = langs.map(l => l.code);
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState("en");
  const [engine, setEngine] = useState<"idle" | "ready" | "error">("idle");
  const [busy, setBusy] = useState(false);
  // Set on hover or focus, so the engine is loading before the visitor clicks.
  const [warm, setWarm] = useState(false);

  useEffect(() => { patchDomForTranslation(); setLang(readCookieLang()); }, []);

  // A language staff have since switched off goes back to English.
  useEffect(() => {
    if (lang !== "en" && !codes.includes(lang)) { writeCookie("en"); location.reload(); }
  }, [lang, codes.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const combo = () => document.querySelector<HTMLSelectElement>("#lctc-translate-engine select.goog-te-combo");

  // Ask the hidden engine to translate the current page.
  const apply = useCallback((code: string, tries = 40) => {
    const select = combo();
    if (!select || !select.options.length) {
      if (tries > 0) window.setTimeout(() => apply(code, tries - 1), 150);
      else { setBusy(false); location.reload(); }
      return;
    }
    select.value = code;
    select.dispatchEvent(new Event("change"));
    window.setTimeout(() => setBusy(false), 600);
  }, []);

  // Engine bootstrap callback, limited to the languages on offer.
  useEffect(() => {
    const w = window as TranslateWindow;
    w.lctcTranslateReady = () => {
      const T = w.google?.translate?.TranslateElement;
      const host = document.getElementById("lctc-translate-engine");
      if (!T || !host || host.hasChildNodes()) return;
      try { new T({ pageLanguage: "en", includedLanguages: codes.join(","), autoDisplay: false }, "lctc-translate-engine"); setEngine("ready"); }
      catch { setEngine("error"); }
    };
    return () => { delete w.lctcTranslateReady; };
  }, [codes.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // New content after client-side navigation gets translated too.
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) { firstPath.current = false; return; }
    if (lang === "en") return;
    const t = window.setTimeout(() => apply(lang), 400);
    return () => window.clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close the menu on outside click and Escape.
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (e.target instanceof Node && !box.current?.contains(e.target)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    window.setTimeout(() => box.current?.querySelector<HTMLButtonElement>(".lang-menu [aria-checked='true']")?.focus(), 0);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", esc); };
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  function choose(code: string) {
    setOpen(false);
    if (code === lang) return;
    writeCookie(code);
    setLang(code);
    // Returning to English is cleanest as a fresh load of the original page.
    if (code === "en") { location.reload(); return; }
    setBusy(true);
    apply(code);
  }

  if (langs.length < 2) return null;
  const current = langs.find(l => l.code === lang) ?? langs[0];
  const needsEngine = lang !== "en" || open || busy || warm;
  const engineEl = <>
    <div id="lctc-translate-engine" className="translation-engine" aria-hidden="true" />
    {needsEngine && <Script
      id="lctc-translate-engine-script"
      src="https://translate.google.com/translate_a/element.js?cb=lctcTranslateReady"
      strategy="afterInteractive"
      onReady={() => (window as TranslateWindow).lctcTranslateReady?.()}
      onError={() => { setEngine("error"); setBusy(false); }}
    />}
  </>;

  // Two languages: a segmented switch.
  if (langs.length === 2) return (
    <div className={"lang-switch " + (placement === "admin" ? "in-admin" : "floating") + " notranslate" + (busy ? " busy" : "")} translate="no" ref={box} role="radiogroup" aria-label="Website language"
      onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)}>
      {langs.map(l => (
        <button key={l.code} type="button" role="radio" aria-checked={l.code === current.code} lang={l.code}
          title={l.native} aria-label={l.native} onClick={() => choose(l.code)}>{l.short}</button>
      ))}
      {busy && <span className="translation-spinner" aria-hidden="true" />}
      {engine === "error" && <span className="sr-only" role="status">Translation isn&apos;t available right now.</span>}
      {engineEl}
    </div>
  );

  return (
    <div className={"lang-switch " + (placement === "admin" ? "in-admin" : "floating") + " menu notranslate"} translate="no" ref={box} onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)}>
      <button ref={trigger} type="button" className="lang-trigger" aria-haspopup="true" aria-expanded={open}
        aria-label={`Website language: ${current.name}. Change language`} onClick={() => setOpen(o => !o)}>
        {busy ? <span className="translation-spinner" aria-hidden="true" /> : <Icon name="languages" />}
        <span>{current.short}</span>
        <Icon name="chevron-down" />
      </button>
      {open && (
        <div className="lang-menu" role="group" aria-label="Choose a language">
          <p className="translation-title">Website language</p>
          <ul role="radiogroup">
            {langs.map(l => (
              <li key={l.code}>
                <button type="button" role="radio" aria-checked={l.code === lang} lang={l.code} onClick={() => choose(l.code)}>
                  <span className="tl-native">{l.native}</span>
                  {l.native !== l.name && <span className="tl-name" lang="en">{l.name}</span>}
                  {l.code === lang && <Icon name="check" />}
                </button>
              </li>
            ))}
          </ul>
          {engine === "error" && <p className="translation-status" role="status">Translation isn&apos;t available right now. Please try again later.</p>}
        </div>
      )}
      {engineEl}
    </div>
  );
}
