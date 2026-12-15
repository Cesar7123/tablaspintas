import { Brand } from "../atoms/Brand";
import { Trazo } from "../atoms/Trazo";
import type { HomeFooterSection } from "../../lib/api";

export function Footer({ copy }: { copy?: HomeFooterSection }) {
  return (
    <footer className="footer trazo-host">
      <Trazo src="queso_3.svg" place="left-mid" />
      <Trazo src="tabla.svg" place="right-mid" />
      <a href="#inicio">
        <Brand />
      </a>
      {copy?.slogan && <p>{copy.slogan}</p>}
      {copy?.copyright && <span>{copy.copyright}</span>}
    </footer>
  );
}
