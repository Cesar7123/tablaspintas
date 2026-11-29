import { ComingSoon } from "@/components/organisms/ComingSoon";
import { LandingPage } from "@/components/sections/LandingPage";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#contenido">
        Ir al contenido
      </a>
      <LandingPage />
    </>
  );
}
