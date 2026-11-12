import Header from "@/components/Header";
import Hero from "@/components/Hero";
import SearchSection from "@/components/SearchSection";
import Banners, { PostPromo, ProtectionPromo } from "@/components/Banners";
import Categories from "@/components/Categories";
import PropertiesSection from "@/components/PropertiesSection";
import QuickActions from "@/components/QuickActions";
import { WhatsAppHelp } from "@/components/Contact";
import DownloadApp from "@/components/DownloadApp";
import Footer from "@/components/Footer";

/** Home (design: source/home.html, app: dashboard_view.dart). */
export default function Home() {
  return (
    <>
      <Header />
      <main className="wrap lw-home">
        {/* greeting, location, search (app: Hello name, LocationShower, search pill) */}
        <Hero />
        <SearchSection />

        {/* B1 admin banner carousel: one slide = one property or layout banner */}
        <Banners />

        <Categories id="categories" />

        <PropertiesSection id="properties" title="Explore Nearby Properties" variant="nearby" limit={20} />

        <QuickActions id="quick-actions" />

        <PropertiesSection title="Latest Listings" variant="latest" />

        {/* B3 Land Protection promo */}
        <ProtectionPromo />

        {/* activity rails, each hides itself when empty (app: PropertySectionSlider) */}
        <PropertiesSection
          title="Hot Sale"
          variant="hot-sale"
          pill={{ icon: "local_fire_department", label: "Hot Sale", tone: "orange", filled: true }}
        />
        <PropertiesSection
          title="Trending Properties"
          variant="trending"
          pill={{ icon: "trending_up", label: "Trending", tone: "soft" }}
        />
        <PropertiesSection
          title="Most Viewed"
          variant="most-viewed"
          pill={{ icon: "visibility", label: "Most Viewed", tone: "soft" }}
        />

        {/* B3 Post for Free promo */}
        <PostPromo />

        <PropertiesSection
          title="Recently Viewed"
          variant="recently-viewed"
          showViewAll={false}
          pill={{ icon: "history", label: "Recently Viewed", tone: "grey" }}
        />

        {/* WhatsApp support (app: whatsapp_support_banner.dart) */}
        <WhatsAppHelp />

        <DownloadApp />
      </main>
      <Footer />
    </>
  );
}
