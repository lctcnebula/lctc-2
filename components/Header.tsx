"use client";
import Icon from "@/components/Icon";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

export default function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // Folded into the menu button whenever the full nav doesn't fit beside the logo and buttons. Measured rather than
  // set by a breakpoint, because translated labels (Spanish, for example) are wider than the English ones.
  const [compact, setCompact] = useState(true);
  const bar = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const b = bar.current, m = measure.current;
    if (!b || !m) return;
    const check = () => {
      const gap = parseFloat(getComputedStyle(b).columnGap) || 0;
      const others = [...b.children].filter(el => el instanceof HTMLElement && !el.matches("nav.main, .menu-toggle, .nav-measure")) as HTMLElement[];
      const need = m.offsetWidth + others.reduce((w, el) => w + el.offsetWidth, 0) + gap * others.length + 8;
      const cs = getComputedStyle(b);
      setCompact(need > b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(b); ro.observe(m);
    for (const el of b.children) ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

  const isOn = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className={"site" + (scrolled ? " scrolled" : "")}>
      <HeaderLights />
      <div className={"wrap bar" + (compact ? " compact" : "")} ref={bar}>
        <Link className="brand" href="/" aria-label="LCTC Foundation home">
          <img src="/assets/logo.png" alt="Lake County Tech Campus Foundation" width={1781} height={483} />
          <LogoSeason />
        </Link>
        <div className="nav-measure" aria-hidden="true"><ul ref={measure}>{links.map(l => <li key={l.href}><span>{l.label}</span></li>)}</ul></div>
        <nav className={"main" + (open ? " open" : "")} id="nav" aria-label="Main">
          <ul>
            {links.map(l => (
              <li key={l.href}>
                <Link href={l.href} className={[l.className, isOn(l.href) && "on"].filter(Boolean).join(" ")} aria-current={isOn(l.href) ? "page" : undefined} onClick={() => setOpen(false)}>{l.label}</Link>
              </li>
            ))}
          </ul>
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
  );
}
