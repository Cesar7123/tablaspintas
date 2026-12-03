import { Brand } from "../atoms/Brand";
import { homeCopy } from "../../lib/home-copy";
import type { HomeFooterSection } from "../../lib/api";

export function Footer({ copy }: { copy?: HomeFooterSection }) {
  const f = copy ?? homeCopy.footer;
  return (
    <footer className="footer">
      <a href="#inicio">
        <Brand />
      </a>
      <p>{f.slogan}</p>
      <span>{f.copyright}</span>
    </footer>
  );
}
