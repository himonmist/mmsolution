import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { FloatingAssist } from "@/components/site/FloatingAssist";
import { JsonLd } from "@/components/site/JsonLd";
import { WebMcpTools } from "@/components/agent/WebMcpTools";
import { getCategories, getServices } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { getDict, getLocale } from "@/lib/i18n/server";
import { whatsappLink } from "@/lib/whatsapp";
import { absUrl, siteUrl } from "@/lib/seo";
import { isSafeUrl } from "@/lib/security/url";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories, services, dict, locale] = await Promise.all([getSettings(), getCategories(), getServices(), getDict(), getLocale()]);
  const c = settings.contact;
  const sameAs = [settings.social.facebook, settings.social.linkedin, settings.social.youtube].filter(isSafeUrl);
  const address = { "@type": "PostalAddress", streetAddress: c.address.replace(/\s*\n\s*/g, " ").replace(/,?\s*Dhaka-1216\.?$/, ""), addressLocality: "Dhaka", postalCode: "1216", addressCountry: "BD" };
  const org = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": absUrl("/#organization"), name: c.companyName, url: siteUrl(), logo: absUrl("/brand/logo.png"), slogan: "Smarter IT | Better Business",
        email: c.email, telephone: c.phone, address, sameAs,
        contactPoint: [{ "@type": "ContactPoint", contactType: "sales", telephone: c.phone, email: c.email, areaServed: "BD", availableLanguage: ["en", "bn"] }] },
      { "@type": ["LocalBusiness", "ComputerStore"], "@id": absUrl("/#store"), name: c.companyName, url: siteUrl(), image: absUrl("/brand/logo.png"), telephone: c.phone, email: c.email,
        address, parentOrganization: { "@id": absUrl("/#organization") }, sameAs,
        openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "09:30", closes: "19:00" }] },
      { "@type": "WebSite", "@id": absUrl("/#website"), url: siteUrl(), name: c.companyName, publisher: { "@id": absUrl("/#organization") }, inLanguage: "en",
        potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${siteUrl()}/products?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
    ],
  };
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <Header
        dict={dict} locale={locale}
        categories={categories.map((x) => ({ name: x.name, slug: x.slug, icon: x.icon, count: x._count.products }))}
        services={services.map((x) => ({ title: x.title, slug: x.slug, icon: x.icon, summary: x.summary }))}
      />
      <main id="main">{children}</main>
      <Footer settings={{ contact: c, social: settings.social }} dict={{ nav: dict.nav }} categories={categories.map((x) => ({ name: x.name, slug: x.slug }))} services={services.map((x) => ({ title: x.title, slug: x.slug }))} />
      <FloatingAssist whatsapp={whatsappLink(c.whatsapp, "Hello MM Business Solution, I'd like to know more.")} greeting={settings.integrations.chatbotGreeting} chatbot={settings.integrations.chatbotEnabled} />
      <JsonLd data={org} />
      <WebMcpTools />
    </>
  );
}
