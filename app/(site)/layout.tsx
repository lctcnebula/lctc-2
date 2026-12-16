import Header from "@/components/Header";
import LanguageTranslator from "@/components/LanguageTranslator";
import Footer from "@/components/Footer";
import { GivingSidebar } from "@/components/CartButton";
import { SeasonSwitcher } from "@/components/Seasons";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <LanguageTranslator />
      <SeasonSwitcher />
      <GivingSidebar />
    </>
  );
}
