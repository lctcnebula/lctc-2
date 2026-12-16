"use client";

// Homepage "Need support" list: what students can apply for, and what teachers can apply for.

import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { grantTypes, teacherGrantTypes } from "@/lib/content";

const groups = {
  student: { label: "Student grants", list: grantTypes, href: "/apply?as=student", cta: "Apply as a student" },
  teacher: { label: "Teacher grants", list: teacherGrantTypes, href: "/apply?as=teacher", cta: "Apply as a teacher" },
};

export default function AidTabs() {
  const [who, setWho] = useState<keyof typeof groups>("student");
  const g = groups[who];
  return (
    <div className="aid-tabs reveal">
      <div className="aid-switch" role="tablist" aria-label="Who is applying">
        {(Object.keys(groups) as (keyof typeof groups)[]).map(k => (
          <button key={k} type="button" role="tab" id={"aid-tab-" + k} aria-controls="aid-panel" aria-selected={who === k} onClick={() => setWho(k)}>
            <Icon name={k === "teacher" ? "🍎" : "🎓"} /> {groups[k].label}
          </button>
        ))}
      </div>
      <div className="aid-list" id="aid-panel" role="tabpanel" aria-labelledby={"aid-tab-" + who}>
        {g.list.map(t => (
          <div className="aid-item" key={t.id}>
            <i aria-hidden="true"><Icon name={t.icon} /></i>
            <b>{t.name}</b>
            <span>{t.text}</span>
          </div>
        ))}
      </div>
      <Link className="aid-tab-link" href={g.href}>{g.cta} <Icon name="→" /></Link>
    </div>
  );
}
