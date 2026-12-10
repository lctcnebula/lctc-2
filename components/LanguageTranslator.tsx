"use client";

// Site translation with our own picker. Google's translation engine runs hidden underneath: its toolbar, banner,
// hover tooltips and highlight are suppressed in globals.css, so visitors only ever see this control.

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";

type Lang = { code: string; name: string; native: string };

// Languages most spoken at home in Lake County, Illinois, then other common ones.
const LANGS: Lang[] = [
  { code: "en", name: "English", native: "English" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "pl", name: "Polish", native: "Polski" },
  { code: "tl", name: "Tagalog", native: "Tagalog" },
  { code: "zh-CN", name: "Chinese", native: "中文" },
  { code: "ko", name: "Korean", native: "한국어" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "ur", name: "Urdu", native: "اردو" },
  { code: "ar", name: "Arabic", native: "العربية" },
  { code: "ru", name: "Russian", native: "Русский" },
  { code: "uk", name: "Ukrainian", native: "Українська" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt" },
  { code: "fr", name: "French", native: "Français" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "it", name: "Italian", native: "Italiano" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "ja", name: "Japanese", native: "日本語" },
];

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
  const code = m ? decodeURIComponent(m[1]) : "en";
  return LANGS.some(l => l.code === code) ? code : "en";
}

function writeCookie(code: string) {
  const host = location.hostname;
  const domains = ["", host, "." + host.split(".").slice(-2).join(".")];
  for (const d of domains) {
    const dom = d ? `;domain=${d}` : "";
    document.cookie = code === "en"
      ? `googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/${dom}`
      : `googtrans=/en/${code};path=/${dom}`;
  }
}

export default function LanguageTranslator() {
  const pathname = usePathname();
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState("en");
  const [engine, setEngine] = useState<"idle" | "ready" | "error">("idle");
  const [busy, setBusy] = useState(false);

  // Restore the visitor's language and start the hidden engine only if a translation is already active.
  useEffect(() => {
    patchDomForTranslation();
    setLang(readCookieLang());
  }, []);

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

  // Engine bootstrap callback.
  useEffect(() => {
    const w = window as TranslateWindow;
    w.lctcTranslateReady = () => {
      const T = w.google?.translate?.TranslateElement;
      const host = document.getElementById("lctc-translate-engine");
      if (!T || !host || host.hasChildNodes()) return;
      try { new T({ pageLanguage: "en", autoDisplay: false }, "lctc-translate-engine"); setEngine("ready"); }
      catch { setEngine("error"); }
    };
    return () => { delete w.lctcTranslateReady; };
  }, []);

  // New content after client-side navigation gets translated too.
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) { firstPath.current = false; return; }
    if (lang === "en") return;
    const t = window.setTimeout(() => apply(lang), 400);
    return () => window.clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close on outside click and Escape.
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (e.target instanceof Node && !menu.current?.contains(e.target)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    window.setTimeout(() => menu.current?.querySelector<HTMLButtonElement>("[aria-checked='true']")?.focus(), 0);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", esc); };
  }, [open]);

  function choose(code: string) {
    setOpen(false);
    trigger.current?.focus();
    if (code === lang) return;
    writeCookie(code);
    setLang(code);
    // Returning to English is cleanest as a fresh load of the original page.
    if (code === "en") { location.reload(); return; }
    setBusy(true);
    apply(code);
  }

  const current = LANGS.find(l => l.code === lang) ?? LANGS[0];
  const needsEngine = lang !== "en" || open || busy;

  return (
    <div className="translation-widget notranslate" translate="no" ref={menu}>
      <button ref={trigger} type="button" className="translation-trigger" aria-haspopup="true" aria-expanded={open}
        aria-label={`Language: ${current.name}. Change language`} onClick={() => setOpen(o => !o)}>
        {busy ? <span className="translation-spinner" aria-hidden="true" /> : <Icon name="languages" />}
        <span>{lang === "en" ? "Translate" : current.native}</span>
      </button>
      {open && (
        <div className="translation-panel" role="group" aria-label="Choose a language">
          <p className="translation-title">Choose your language</p>
          <ul className="translation-list" role="radiogroup">
            {LANGS.map(l => (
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
      {/* The engine's own controls live here, hidden from view. */}
      <div id="lctc-translate-engine" className="translation-engine" aria-hidden="true" />
      {needsEngine && <Script
        id="lctc-translate-engine-script"
        src="https://translate.google.com/translate_a/element.js?cb=lctcTranslateReady"
        strategy="afterInteractive"
        onReady={() => (window as TranslateWindow).lctcTranslateReady?.()}
        onError={() => { setEngine("error"); setBusy(false); }}
      />}
    </div>
  );
}
