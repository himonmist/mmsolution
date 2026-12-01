import { HeroExperience } from "@/components/home/HeroExperience";
import { ProductFilm } from "@/components/home/ProductFilm";
import { IntroSection, CategoriesSection, FeaturedSection, ServicesSection, WhySection, BrandsSection, ProjectsSection, ProcessSection, TestimonialsSection, NewsSection, FinalCta, FaqSection } from "@/components/home/Sections";
import { getSettings } from "@/lib/settings";
import { getBrands, getCategories, getFeaturedProducts, getPosts, getProjects, getServices, getTestimonials } from "@/lib/queries";
import { prisma } from "@/lib/db";
import { cached } from "@/lib/cache";

const countPublished = cached(() => prisma.product.count({ where: { isPublished: true } }), "productCount");
import { buildFaq } from "@/lib/faq";
import { JsonLd } from "@/components/site/JsonLd";
import { absUrl } from "@/lib/seo";

export default async function Home() {
  const [s, categories, featured, services, brands, projects, testimonials, posts, productCount] = await Promise.all([
    getSettings(), getCategories(), getFeaturedProducts(8), getServices(), getBrands(), getProjects(7), getTestimonials(), getPosts(4),
    countPublished(),
  ]);
  // Statistics: only verifiable live counts + figures the company enters in the CMS.
  const stats = [
    ...(s.stats.showLiveCounts ? [
      { label: "Product categories", value: categories.length },
      { label: "Products in catalogue", value: productCount },
      { label: "Technology brands", value: brands.length },
      { label: "Service lines", value: services.length },
    ] : []),
    ...s.stats.custom,
  ].slice(0, 8);
  const faq = buildFaq(s);
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      { "@type": "ItemList", name: "Featured products", itemListElement: featured.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(`/products/${p.slug}`), name: p.name })) },
      { "@type": "OfferCatalog", name: "IT solutions & services", itemListElement: services.map((x) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: x.title, description: x.summary ?? undefined, url: absUrl(`/solutions/${x.slug}`), provider: { "@id": absUrl("/#organization") }, areaServed: { "@type": "Country", name: "Bangladesh" } } })) },
      ...posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: absUrl(`/news/${p.slug}`), datePublished: p.publishedAt?.toISOString(), publisher: { "@id": absUrl("/#organization") } })),
    ],
  };
  const iconFor = Object.fromEntries(categories.map((c) => [c.slug, c.icon]));
  return (
    <>
      <HeroExperience eyebrow={s.hero.eyebrow} heading={s.hero.heading} description={s.hero.description} primary={s.hero.primaryCta} secondary={s.hero.secondaryCta} />
      <ProductFilm />
      <IntroSection intro={s.intro} stats={stats} />
      <CategoriesSection categories={categories} />
      <FeaturedSection products={featured} iconFor={iconFor} />
      <ServicesSection services={services} />
      <WhySection />
      <BrandsSection brands={brands} />
      <ProjectsSection projects={projects} />
      <ProcessSection />
      <TestimonialsSection items={testimonials} />
      <NewsSection posts={posts.map(({ id, title, slug, excerpt, coverImage, category, publishedAt }) => ({ id, title, slug, excerpt, coverImage, category, publishedAt }))} />
      <FaqSection items={faq} />
      <FinalCta />
      <JsonLd data={graph} />
    </>
  );
}
