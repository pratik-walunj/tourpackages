import { ClientRoot } from "@/components/layout/client-root";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { getSettings } from "@/lib/settings";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <ClientRoot>
      <a href="#main" className="sr-only z-[60] rounded-control bg-white px-4 py-3 font-bold text-navy focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      {s.demoMode && <p className="no-print bg-[#fff3d6] px-4 py-1.5 text-center text-[0.8125rem] text-[#5c3d00]">Demonstration website. Packages, prices, hotels and departure dates are samples, not live offers.</p>}
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer />
    </ClientRoot>
  );
}
