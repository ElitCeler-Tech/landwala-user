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
import BudgetSection from "@/components/home/BudgetSection";
import Localities from "@/components/home/Localities";

/** Home (design: Landwalaa homepage final.html). */
export default function Home() {
  return (
    <>
      <Header />
      <main className="wrap lw-home">
        {/* navy search card: headline, location, the five way switch, search, popular searches */}
        <SearchSection>
          <Hero />
        </SearchSection>

        {/* picture cards with live counts per property type */}
        <Categories id="categories" />

        {/* admin banner carousel: one slide = one property or layout banner */}
        <Banners />

        <PropertiesSection id="properties" title="Explore Nearby Properties" variant="nearby" limit={20} viewAllHref="/explore-plot" />

        <BudgetSection />

        <Localities />

        <QuickActions id="services" />

        <PropertiesSection title="Latest Listings" variant="latest" />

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

        <PostPromo />

        {/* Need help (WhatsApp) and Get the app, side by side */}
        <section className="sec" id="get-app">
          <div className="duo">
            <WhatsAppHelp />
            <DownloadApp />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
