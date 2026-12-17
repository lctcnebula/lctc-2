"use client";
import Icon from "@/components/Icon";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { HeaderCart } from "./CartButton";
import { HeaderLights, LogoSeason } from "./Seasons";

const links = [
  { href: "/about", label: "About" },
  { href: "/programs", label: "Programs" },
  { href: "/events", label: "Events" },
  { href: "/alumni", label: "Alumni" },
  { href: "/get-involved", label: "Get involved" },
  { href: "/contact", label: "Contact" },
  { href: "/apply", label: "Apply for aid", className: "apply-link" },
];

// Shown beside each link in the folded (phone and tablet) menu only.
const icons: Record<string, string> = {
  "/raffle": "car", "/about": "building", "/programs": "wrench", "/events": "calendar",
  "/alumni": "graduation", "/get-involved": "users", "/contact": "mail", "/apply": "certificate",
};

export default function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // The menu button is for phones and tablets only: on a laptop or desktop the menu always shows, even in a long language.
  const LAPTOP = 900;
  // How the nav fits beside the logo and buttons, measured in the current language (translated labels, Spanish for
  // example, are wider than the English ones): one row, one tighter row, two rows, and only when even two rows can't
  // fit (phones) the menu button.
  const [fit, setFit] = useState<"full" | "tight" | "rows" | "compact">("full");
  const compact = fit === "compact";
  const bar = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLUListElement>(null);
  const measureTight = useRef<HTMLUListElement>(null);
  const cols = Math.ceil(links.length / 2);

  useEffect(() => {
    const b = bar.current, m = measure.current, t = measureTight.current;
    if (!b || !m || !t) return;
    const check = () => {
      const cs = getComputedStyle(b);
      const gap = parseFloat(cs.columnGap) || 0;
      const others = [...b.children].filter(el => el instanceof HTMLElement && !el.matches("nav.main, .menu-toggle, .nav-measure")) as HTMLElement[];
      const room = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        - others.reduce((w, el) => w + el.offsetWidth, 0) - gap * others.length - 8;
      const items = [...t.children].map(li => (li as HTMLElement).offsetWidth);
      let rows = 2 * (cols - 1);
      for (let c = 0; c < cols; c++) rows += Math.max(items[c] ?? 0, items[c + cols] ?? 0);
      setFit(m.offsetWidth <= room ? "full" : t.offsetWidth <= room ? "tight" : rows <= room || innerWidth >= LAPTOP ? "rows" : "compact");
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(b); ro.observe(m); ro.observe(t);
    for (const el of b.children) ro.observe(el);
    return () => ro.disconnect();
  }, [cols]);

  useEffect(() => {
    // Two thresholds, so resting near one edge can't flip the state back and forth.
    const onScroll = () => setScrolled(was => was ? scrollY > 4 : scrollY > 24);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  // The open menu closes on Escape, on a click outside it, and when there is room for the full nav again.
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); bar.current?.querySelector<HTMLButtonElement>(".menu-toggle")?.focus(); } };
    const outside = (e: PointerEvent) => { if (e.target instanceof Node && !bar.current?.querySelector("nav.main")?.contains(e.target) && !bar.current?.querySelector(".menu-toggle")?.contains(e.target)) setOpen(false); };
    document.addEventListener("keydown", esc);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", esc); document.removeEventListener("pointerdown", outside); };
  }, [open]);
  useEffect(() => { if (!compact) setOpen(false); }, [compact]);
  // The page behind the open menu doesn't scroll.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement, was = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = was; };
  }, [open]);

  const isOn = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
    <header className={"site" + (scrolled ? " scrolled" : "")}>
      <HeaderLights />
      <div className={"wrap bar" + (fit === "full" ? "" : " " + fit)} ref={bar} style={{ "--nav-cols": cols } as CSSProperties}>
        <Link className="brand" href="/" aria-label="LCTC Foundation home">
          <img src="/assets/logo.png" alt="Lake County Tech Campus Foundation" width={1781} height={483} />
          <LogoSeason />
        </Link>
        <div className="nav-measure" aria-hidden="true">
          <ul ref={measure}>{links.map(l => <li key={l.href}><span>{l.label}</span></li>)}</ul>
          <ul ref={measureTight} className="tight">{links.map(l => <li key={l.href}><span>{l.label}</span></li>)}</ul>
        </div>
        <nav className={"main" + (open ? " open" : "")} id="nav" aria-label="Main">
          <ul>
            {links.map(l => (
              <li key={l.href}>
                <Link href={l.href} className={[l.className, isOn(l.href) && "on"].filter(Boolean).join(" ")} aria-current={isOn(l.href) ? "page" : undefined} onClick={() => setOpen(false)}>
                  <span className="nav-ic"><Icon name={icons[l.href] ?? "arrow-right"} /></span>
                  <span className="nav-text">{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="menu-actions">
            <Link className="btn blue" href="/donate" onClick={() => setOpen(false)}><Icon name="heart" /> Donate</Link>
          </div>
        </nav>
        <Link className={"pill-btn" + (isOn("/donate") ? " on" : "")} href="/donate">
          <Icon name="heart" />
          <span className="pill-label">Donate</span>
        </Link>
        <HeaderCart />
        <button className="menu-toggle" type="button" aria-controls="nav" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(o => !o)}>
          <span /><span /><span />
        </button>
      </div>
    </header>
    {compact && <div className={"menu-scrim" + (open ? " on" : "")} aria-hidden="true" />}
    </>
  );
}
