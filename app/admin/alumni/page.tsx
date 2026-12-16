"use client";

import Manager, { fmtDate } from "@/components/admin/Manager";
import { now, update } from "@/lib/store";
import type { Row } from "@/components/admin/Manager";

const consented = (r: Row) => r.share !== false;
const shown = (r: Row) => r.published && consented(r);
const status = (r: Row) => !consented(r) ? { cls: "s-private", label: "Private" } : r.published ? { cls: "s-approved", label: "Shown" } : { cls: "s-new", label: "Pending" };
const set = (r: Row, published: boolean) => void update("alumni", r.id, { published }).catch(x => alert((x as Error).message));

export default function AlumniAdmin() {
  return (
    <Manager
      collection="alumni" title="Alumni" noun="alumni" newLabel="Add alum"
      intro="Sign-ups from the Alumni page arrive here as pending. Approve to show them on the Alumni page. Alumni who chose to stay private are marked Private and are never shown, even if approved, unless you record their permission."
      search={r => `${r.name} ${r.email} ${r.program} ${r.year} ${r.now}`}
      sort={(a, b) => Number(shown(a)) - Number(shown(b)) || b.createdAt.localeCompare(a.createdAt)}
      filters={[{ label: "All", test: () => true }, { label: "Pending", test: r => consented(r) && !r.published }, { label: "Shown", test: shown }, { label: "Private", test: r => !consented(r) }]}
      rowActions={r => !consented(r) ? null : r.published
        ? <button type="button" className="link-btn" onClick={() => set(r, false)}>Hide</button>
        : <button type="button" className="link-btn" onClick={() => set(r, true)}>Approve</button>}
      columns={[
        { label: "Name", get: r => <><b>{r.name}</b><small>{r.email}</small></>, csv: r => r.name },
        { label: "Email", get: () => null, csv: r => r.email, className: "hide" },
        { label: "Program", get: r => <>{r.program}{r.year && <small>Class of {r.year}</small>}</>, csv: r => r.program },
        { label: "Year", get: () => null, csv: r => r.year, className: "hide" },
        { label: "Now", get: r => r.now, csv: r => r.now },
        { label: "Joined", get: r => fmtDate(r.createdAt), csv: r => r.createdAt },
        { label: "Status", get: r => <span className={"status " + status(r).cls}>{status(r).label}</span>, csv: r => status(r).label },
        { label: "OK to show", get: () => null, csv: r => (consented(r) ? "Yes" : "No"), className: "hide" },
      ]}
      blank={() => ({ name: "", email: "", program: "", year: "", now: "", story: "", photo: "", share: true, published: true, createdAt: now() })}
      fields={[
        { key: "name", label: "Name", required: true, half: true },
        { key: "email", label: "Email", type: "email", half: true },
        { key: "program", label: "Program", half: true },
        { key: "year", label: "Year finished", half: true },
        { key: "now", label: "What they do now" },
        { key: "story", label: "Story", type: "textarea" },
        { key: "photo", label: "Photo", type: "image" },
        { key: "share", label: "The alum agreed to appear on the site", type: "checkbox", help: "Set by the alum when they sign up. Only tick it if you have their permission." },
        { key: "published", label: "Show on the Alumni page", type: "checkbox", help: "Approved by staff. Shown only when the alum has also agreed above." },
      ]}
    />
  );
}
