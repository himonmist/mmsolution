import type { Settings } from "@/lib/settings";

/** Homepage FAQ — factual answers only (rendered visibly and as FAQPage structured data). */
export function buildFaq(s: Settings): { q: string; a: string }[] {
  const c = s.contact;
  return [
    { q: "Can I buy products online on this website?", a: "No. MM Business Solution sells by quotation, not through an online shop. Browse the catalogue, send a product inquiry or quotation request, and our team confirms specifications, availability and pricing with you." },
    { q: "How do I get a price quotation?", a: `Use "Request Product Inquiry" on any product, the quotation form on the Request a Quote page, call ${c.phone}, message us on WhatsApp, or e-mail ${c.email}.` },
    { q: "Do you supply Canon printers, photocopiers and toner?", a: "Yes. Our catalogue includes Canon printers and photocopiers, Canon NPG-67, NPG-88 and NPG-51 toners and Canon cartridges. Send an inquiry to confirm current availability." },
    { q: "Do you supply Autodesk and Adobe software?", a: "Yes. We supply Autodesk and Adobe software. Contact us with the products and number of users you need and we will advise on licensing options." },
    { q: "Do you install networks, CCTV and servers?", a: "Yes. Our solutions include office networking and structured cabling, CCTV and security systems, server and data infrastructure, and printing and document solutions, planned and installed by our team." },
    { q: "Where is your office and when are you open?", a: `${c.address.replace(/\s*\n\s*/g, " ")} Opening hours: ${c.hours}.` },
  ];
}
