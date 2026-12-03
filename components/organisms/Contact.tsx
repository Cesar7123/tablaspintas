import { ArrowIcon } from "../atoms/ArrowIcon";
import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { ContactForm } from "./ContactForm";
import { homeCopy } from "../../lib/home-copy";
import type { HomeContactSection } from "../../lib/api";

export function Contact({ copy }: { copy?: HomeContactSection }) {
  const c = copy ?? homeCopy.contact;
  return (
    <section id="contacto" className="section contact">
      <SectionHeader eyebrow={c.eyebrow} description={c.description}>
        <EditorialTitle title={c.title} />
      </SectionHeader>
      <div className="contact-body">
        <ContactForm />
        <aside className="contact-aside">
          <span className="aside-stamp">TP</span>
          <p>
            <EditorialTitle title={c.aside_title} />
          </p>
          <a href={`mailto:${c.email}`}>
            {c.email} <ArrowIcon />
          </a>
          <span>{c.location}</span>
        </aside>
      </div>
    </section>
  );
}
