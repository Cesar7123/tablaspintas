import { ArrowIcon } from "../atoms/ArrowIcon";
import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { ContactForm } from "./ContactForm";
import { Trazo } from "../atoms/Trazo";
import type { HomeContactSection } from "../../lib/api";

export function Contact({ copy }: { copy?: HomeContactSection }) {
  return (
    <section id="contacto" className="section contact trazo-host">
      <Trazo src="cuchillo.svg" place="left-top" />
      <Trazo src="mano_queso.svg" place="right-top" />
      <Trazo src="mano_f_1.svg" place="left-bottom" />
      <SectionHeader eyebrow={copy?.eyebrow} description={copy?.description}>
        <EditorialTitle title={copy?.title} />
      </SectionHeader>
      <div className="contact-body">
        <ContactForm />
        <aside className="contact-aside">
          <span className="aside-stamp">TP</span>
          {copy?.aside_title && (
            <p>
              <EditorialTitle title={copy.aside_title} />
            </p>
          )}
          {copy?.email && (
            <a href={`mailto:${copy.email}`}>
              {copy.email} <ArrowIcon />
            </a>
          )}
          {copy?.location && <span>{copy.location}</span>}
        </aside>
      </div>
    </section>
  );
}
