import type { Metadata } from "next"
import { ogImagePath } from "@/lib/og-image"
import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { WhatsAppButton } from "@/components/whatsapp-button"
import { DemoCta } from "@/components/demo-cta"
import { ArticleShell } from "@/components/blog/article-shell"
import { breadcrumbJsonLd } from "@/lib/breadcrumb-schema"
import { getAdjacentPosts } from "@/lib/blog-posts"

const slug = "electrical-equipment-standards-is-iec-list"
const title = "Electrical Equipment and Their Standards: IS and IEC List"
const description = "Which IS and IEC standard applies to transformers, switchgear, cables, earthing, UPS and batteries. Editions checked November 2026."

const heroImageSrc = "/data-center-single-line-diagram.jpg"
const heroImageAlt = "Surge protective devices, circuit breakers, relays and terminal blocks inside an electrical control panel"

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `/blog/${slug}` },
  openGraph: {
    type: "article",
    url: `/blog/${slug}`,
    title,
    description,
    images: [{ url: ogImagePath(heroImageSrc), width: 1200, height: 630, alt: heroImageAlt }],
  },
  twitter: { card: "summary_large_image", title, description, images: [ogImagePath(heroImageSrc)] },
}

const faqs = [
  {
    "question": "What is the current earthing standard in India?",
    "answer": "IS 3043:2026, Code of Practice for Earthing. The BIS portal shows it as superseding the 2018 edition. Some projects may still name IS 3043:2018, so check what yours calls for."
  },
  {
    "question": "Which standard covers LV panels and switchboards?",
    "answer": "IEC 61439, adopted in India as IS/IEC 61439. Part 1 gives the general rules and Part 2 covers power switchgear and controlgear assemblies."
  },
  {
    "question": "Are IS and IEC standards the same?",
    "answer": "Not always. An IS/IEC number is an Indian adoption of an IEC standard, often of an earlier edition. Other Indian standards are written separately and can differ."
  },
  {
    "question": "Is this list complete?",
    "answer": "No. It covers the common equipment. Utility, mining, marine and railway work have more standards."
  }
]

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: title,
  description,
  image: `https://www.visionmatrixinstitute.com${heroImageSrc}`,
  author: { "@type": "Organization", name: "Vision Matrix Institute" },
  publisher: {
    "@type": "Organization",
    name: "Vision Matrix Institute",
    logo: { "@type": "ImageObject", url: "https://www.visionmatrixinstitute.com/icon.png" },
  },
  datePublished: "2026-11-28",
  dateModified: "2026-11-28",
  mainEntityOfPage: `https://www.visionmatrixinstitute.com/blog/${slug}`,
}

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
}

const { prev, next } = getAdjacentPosts(slug)

const breadcrumbs = breadcrumbJsonLd([
  { name: "Home", path: "/" },
  { name: "Blog", path: "/blog" },
  { name: title, path: `/blog/${slug}` },
])

// A browser may wrap a line right after a hyphen, which splits a number such as 60364-5-54:2011 on a phone.
// This keeps every hyphenated number in one piece.
function keepWhole(text: string) {
  return text.split(/(\S*(?:\d\S*-|-\S*\d)\S*)/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

// Smaller gaps between columns on narrow screens, so the unbroken numbers still fit.
const phoneTable = "max-sm:[&_td]:pr-2! max-sm:[&_th]:pr-2!"

export default function Post() {
  return (
    <div className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <Header />
      <main>
        <ArticleShell
          category={"Standards"}
          title={title}
          description={"Which Indian and international standard applies to transformers, switchgear, cables, earthing, UPS, batteries and more."}
          faqs={faqs}
          whatsappMessage={"Hi, I read the article on electrical equipment standards and want to know more about the Electrical Design course."}
          heroImage={{ src: heroImageSrc, alt: heroImageAlt }}
          prevPost={prev}
          nextPost={next}
        >
          <div>
            <p>
              Electrical equipment is designed and tested to standards. This is a quick reference for the main equipment in
              buildings, plants and data centres, with the Indian Standard (IS) and the closest international standard (IEC,
              ISO or IEEE).
            </p>
          </div>

          <div>
            <h2 id="read">How to read the tables</h2>
            <ul>
              <li><strong>IS/IEC</strong> means India has adopted the IEC standard. The Indian edition is often older than the latest IEC edition.</li>
              <li>Other pairs are matched by subject. They are not always the same in content.</li>
              <li>Editions are as listed on <strong>28 November 2026</strong>. Standards are revised often. Use the edition your contract or regulation names.</li>
              <li>A dash means we have not listed a standard there, not that none exists.</li>
            </ul>
          </div>

          <div>
            <h2 id="earthing">Earthing, lightning and surge protection</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment or system</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>Earthing</td><td>IS 3043:2026 (replaces 2018)</td><td>{keepWhole("IEC 60364-5-54:2011 + Amd 1:2021")}</td></tr>
                <tr><td>Substation grounding</td><td>—</td><td>{keepWhole("IEEE 80-2013 (IEEE lists it as inactive-reserved)")}</td></tr>
                <tr><td>Lightning protection</td><td>{keepWhole("IS 62305 (Part 1):2010; IS/IEC 62305-2, -3, -4:2010")}</td><td>IEC 62305 series (Part 1:2024)</td></tr>
                <tr><td>Surge protective devices (low voltage)</td><td>IS 16463 (Part 11):2016</td><td>{keepWhole("IEC 61643-11:2025")}</td></tr>
                <tr><td>Surge arresters, metal oxide without gaps (a.c.)</td><td>IS 15086 (Part 4):2017</td><td>{keepWhole("IEC 60099-4:2014")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="transformers">Transformers</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>Power transformers</td><td>IS 2026 series (Part 1:2011)</td><td>IEC 60076 series (Part 1:2011)</td></tr>
                <tr><td>Dry-type transformers</td><td>IS 2026 (Part 11):2021</td><td>{keepWhole("IEC 60076-11:2018")}</td></tr>
                <tr><td>Distribution transformers up to 2,500 kVA, 33 kV</td><td>IS 1180 (Part 1):2014 and (Part 3):2021</td><td>IEC 60076 series</td></tr>
                <tr><td>Insulating oil (new)</td><td>IS 335:2018</td><td>IEC 60296:2020</td></tr>
                <tr><td>Current transformers (CT)</td><td>IS 16227 (Part 2):2016</td><td>{keepWhole("IEC 61869-2:2012")}</td></tr>
                <tr><td>Inductive voltage transformers (VT/PT)</td><td>IS 16227 (Part 3):2015</td><td>{keepWhole("IEC 61869-3:2011")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="hv-mv">HV and MV switchgear (above 1 kV)</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>Common requirements</td><td>{keepWhole("IS/IEC 62271-1:2017")}</td><td>{keepWhole("IEC 62271-1:2017 + Amd 1:2021")}</td></tr>
                <tr><td>AC circuit breakers</td><td>{keepWhole("IS/IEC 62271-100:2021")}</td><td>{keepWhole("IEC 62271-100:2021 + Amd 1:2024")}</td></tr>
                <tr><td>Disconnectors and earthing switches</td><td>{keepWhole("IS/IEC 62271-102:2018")}</td><td>{keepWhole("IEC 62271-102 (edition 2.1, 2022)")}</td></tr>
                <tr><td>Metal-enclosed switchgear, 1 kV to 52 kV</td><td>{keepWhole("IS/IEC 62271-200:2021")}</td><td>{keepWhole("IEC 62271-200:2021 + Amd 1:2024")}</td></tr>
                <tr><td>Power installations above 1 kV a.c.</td><td>—</td><td>{keepWhole("IEC 61936-1:2021")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="lv">LV switchgear and protective devices</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>Switchgear and controlgear assemblies (panels), general rules</td><td>{keepWhole("IS/IEC 61439-1:2020")}</td><td>{keepWhole("IEC 61439-1:2020")}</td></tr>
                <tr><td>Power switchgear and controlgear assemblies</td><td>{keepWhole("IS/IEC 61439-2:2020")}</td><td>{keepWhole("IEC 61439-2:2020")}</td></tr>
                <tr><td>Busbar trunking systems (busways)</td><td>{keepWhole("IS/IEC 61439-6:2012")}</td><td>{keepWhole("IEC 61439-6:2012")}</td></tr>
                <tr><td>Circuit breakers (ACB, MCCB)</td><td>{keepWhole("IS/IEC 60947-2:2016")}</td><td>{keepWhole("IEC 60947-2:2024")}</td></tr>
                <tr><td>Switches, disconnectors, fuse-combination units</td><td>{keepWhole("IS/IEC 60947-3:2020")}</td><td>{keepWhole("IEC 60947-3:2020 + Amd 1:2025")}</td></tr>
                <tr><td>Contactors and motor starters</td><td>{keepWhole("IS/IEC 60947-4-1:2023")}</td><td>{keepWhole("IEC 60947-4-1:2023")}</td></tr>
                <tr><td>Transfer switching equipment (ATS)</td><td>{keepWhole("IS/IEC 60947-6-1:2021")}</td><td>{keepWhole("IEC 60947-6-1:2026")}</td></tr>
                <tr><td>MCB</td><td>{keepWhole("IS/IEC 60898-1:2015")}</td><td>{keepWhole("IEC 60898-1:2015 + Amd 1:2019")}</td></tr>
                <tr><td>RCCB</td><td>IS 12640 (Part 1):2024</td><td>{keepWhole("IEC 61008-1:2024")}</td></tr>
                <tr><td>RCBO</td><td>IS 12640 (Part 2):2016</td><td>{keepWhole("IEC 61009-1:2024")}</td></tr>
                <tr><td>Low-voltage fuses</td><td>{keepWhole("IS/IEC 60269-1:2014")}</td><td>{keepWhole("IEC 60269-1:2024")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="relays-meters">Protection relays and energy meters</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>Protection relays (common requirements)</td><td>{keepWhole("IS/IEC 60255-1:2009")}</td><td>{keepWhole("IEC 60255-1:2022")}</td></tr>
                <tr><td>Static watt-hour meters, class 1 and 2</td><td>IS 13779:2020</td><td>{keepWhole("IEC 62053-21:2020")}</td></tr>
                <tr><td>Transformer-operated meters, class 0.2S and 0.5S</td><td>IS 14697:2021</td><td>{keepWhole("IEC 62053-22:2020")}</td></tr>
                <tr><td>Smart meters</td><td>IS 16444 (Part 1):2015 and (Part 2):2017</td><td>—</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="cables">Cables, wires and containment</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>PVC insulated wires and cables up to 1,100 V</td><td>IS 694:2010</td><td>{keepWhole("IEC 60227-1:2024 (up to 450/750 V)")}</td></tr>
                <tr><td>PVC heavy-duty cables</td><td>IS 1554 (Part 1):1988, up to 1,100 V; (Part 2):1988, 3.3 to 11 kV</td><td>{keepWhole("IEC 60502-1:2021 (1 kV and 3 kV)")}</td></tr>
                <tr><td>XLPE cables up to 1,100 V</td><td>IS 7098 (Part 1):2025</td><td>{keepWhole("IEC 60502-1:2021")}</td></tr>
                <tr><td>XLPE cables, 3.3 to 33 kV</td><td>IS 7098 (Part 2):2011</td><td>{keepWhole("IEC 60502-2:2014 + Amd 1:2024 (6 to 30 kV)")}</td></tr>
                <tr><td>Conductors</td><td>IS 8130:2013</td><td>IEC 60228:2023</td></tr>
                <tr><td>Current ratings</td><td>IS 3961 series</td><td>{keepWhole("IEC 60287-1-1:2023")}</td></tr>
                <tr><td>Laying and maintenance of cables up to 33 kV</td><td>IS 1255:1983</td><td>—</td></tr>
                <tr><td>Conduits</td><td>IS 9537 series</td><td>{keepWhole("IEC 61386-1:2008 + Amd 1:2017")}</td></tr>
                <tr><td>Cable trays and cable ladders</td><td>IS/IEC 61537:2023</td><td>IEC 61537:2023</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="ups-batteries">UPS, batteries and generators</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>UPS, safety</td><td>IS 16242 (Part 1):2025</td><td>{keepWhole("IEC 62040-1:2017 + Amd 1:2021, Amd 2:2022")}</td></tr>
                <tr><td>UPS, performance and tests</td><td>IS 16242 (Part 3):2025</td><td>{keepWhole("IEC 62040-3:2021")}</td></tr>
                <tr><td>Stationary lead-acid batteries, tubular plate</td><td>IS 1651:2013</td><td>{keepWhole("IEC 60896-11:2002 (vented types)")}</td></tr>
                <tr><td>Stationary valve-regulated (VRLA) batteries</td><td>IS 15549:2005</td><td>{keepWhole("IEC 60896-21:2004 (test methods)")}</td></tr>
                <tr><td>Industrial lithium batteries, safety</td><td>IS 16805:2026</td><td>IEC 62619:2022</td></tr>
                <tr><td>Diesel and gas generating sets</td><td>{keepWhole("IS/ISO 8528-1:2018")}</td><td>{keepWhole("ISO 8528-1:2018")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="motors">Motors, drives and capacitors</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>Motors and alternators, rating and performance</td><td>{keepWhole("IS/IEC 60034-1:2022")}</td><td>{keepWhole("IEC 60034-1:2026")}</td></tr>
                <tr><td>Three-phase motor efficiency (IE classes)</td><td>IS 12615:2026</td><td>{keepWhole("IEC 60034-30-1:2025")}</td></tr>
                <tr><td>Variable speed drives, a.c. ratings</td><td>{keepWhole("IS/IEC 61800-2:2015")}</td><td>{keepWhole("IEC 61800-2:2021")}</td></tr>
                <tr><td>LV power factor correction capacitors</td><td>IS 13340 (Part 1 and 2):2024</td><td>{keepWhole("IEC 60831-1:2014")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="accessories">Switches, sockets, lighting, enclosures and hazardous areas</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>Domestic switches</td><td>IS 3854:2023</td><td>{keepWhole("IEC 60669-1:2017")}</td></tr>
                <tr><td>Plugs and sockets up to 250 V, 16 A</td><td>IS 1293:2019</td><td>{keepWhole("IEC 60884-1:2022")}</td></tr>
                <tr><td>Industrial plugs and sockets</td><td>{keepWhole("IS/IEC 60309-1:2021")}</td><td>{keepWhole("IEC 60309-1:2021")}</td></tr>
                <tr><td>Luminaires</td><td>IS 10322 (Part 1):2026</td><td>{keepWhole("IEC 60598-1:2024")}</td></tr>
                <tr><td>Ingress protection (IP code)</td><td>IS/IEC 60529:2001</td><td>IEC 60529:1989 + Amd 1:1999, Amd 2:2013</td></tr>
                <tr><td>Impact protection (IK code)</td><td>—</td><td>IEC 62262:2002 + Amd 1:2021</td></tr>
                <tr><td>Equipment for explosive atmospheres</td><td>{keepWhole("IS/IEC 60079-0:2017; flameproof IS/IEC 60079-1:2014")}</td><td>{keepWhole("IEC 60079-0:2026")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="pv-ev">Solar PV and EV charging</h2>
            <table className={phoneTable}>
              <thead><tr><th>Equipment</th><th>Indian standard</th><th>International standard</th></tr></thead>
              <tbody>
                <tr><td>PV modules</td><td>IS 14286 (Part 1):2023</td><td>{keepWhole("IEC 61215-1:2021")}</td></tr>
                <tr><td>PV inverters and converters, safety</td><td>IS 16221 (Part 1):2016 and (Part 2):2015</td><td>{keepWhole("IEC 62109-1:2026")}</td></tr>
                <tr><td>EV conductive charging</td><td>IS 17017 (Part 1):2018</td><td>{keepWhole("IEC 61851-1:2017")}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 id="codes">Installation codes and rules in India</h2>
            <ul>
              <li><strong>CEA (Measures relating to Safety and Electric Supply) Regulations, 2023.</strong> These are regulations, not just a standard. They replaced the 2010 regulations. Check for later amendments.</li>
              <li><strong>SP 30:2023</strong>, National Electrical Code of India.</li>
              <li><strong>IS 732:2019</strong>, code of practice for electrical wiring installations. International: the IEC 60364 series (Part 1:2025).</li>
              <li><strong>IS 1646:2015</strong>, fire safety of buildings: electrical installations.</li>
            </ul>
          </div>

          <div>
            <h2 id="studies">Design studies and electrical safety</h2>
            <table className={phoneTable}>
              <thead><tr><th>Topic</th><th>Standard</th></tr></thead>
              <tbody>
                <tr><td>Short-circuit current calculation</td><td>{keepWhole("IEC 60909-0:2026")}</td></tr>
                <tr><td>Harmonic limits</td><td>{keepWhole("IEEE 519-2022")}</td></tr>
                <tr><td>Arc-flash hazard calculation</td><td>{keepWhole("IEEE 1584-2018")}</td></tr>
                <tr><td>Electrical safety at work (US)</td><td>NFPA 70E, 2027 edition</td></tr>
                <tr><td>Data centre infrastructure</td><td>{keepWhole("ANSI/TIA-942-C (current since May 2024)")}</td></tr>
              </tbody>
            </table>
            <p>
              TIA-942 uses <strong>Rated</strong> levels. Uptime Institute uses <strong>Tier</strong> levels. They are different
              schemes.
            </p>
          </div>

          <div>
            <h2 id="related">Related reading</h2>
            <ul>
              <li><Link href="/blog/is-3043-earthing-code-summary">IS 3043 earthing summary</Link></li>
              <li><Link href="/blog/iec-60364-data-center-electrical-installations">IEC 60364 for data centres</Link></li>
              <li><Link href="/blog/lv-switchgear-and-mcc-basics-data-center">LV switchgear and MCC basics</Link></li>
              <li><Link href="/blog/mv-switchgear-data-center-ratings-and-selection">MV switchgear ratings</Link></li>
              <li><Link href="/blog/current-transformer-explained">Current transformers</Link></li>
              <li><Link href="/blog/protection-relay-explained">Protection relays</Link></li>
              <li><Link href="/blog/lightning-protection-data-center-basics">Lightning protection</Link></li>
              <li><Link href="/blog/lithium-ion-vs-vrla-batteries-for-ups">Lithium-ion vs VRLA</Link></li>
              <li><Link href="/blog/tia-942-explained-rated-1-to-rated-4">TIA-942 Rated levels</Link></li>
            </ul>
            <p><em>This list is for study and quick reference. Read the standard itself before any design, purchase or testing decision.</em></p>
          </div>
        </ArticleShell>
        <section className="py-12 bg-background border-t border-border">
          <div className="container mx-auto px-4 text-center">
            <p className="text-sm text-muted-foreground font-body">
              Learn to do this on a full project in the{" "}
              <Link href="/programs/electrical-design-data-center" className="text-foreground font-semibold underline underline-offset-4 hover:no-underline">
                Electrical Design – Data Center Specialist
              </Link>{" "}
              program, or read the{" "}
              <Link href="/data-center-design" className="text-foreground font-semibold underline underline-offset-4 hover:no-underline">
                data center design guide
              </Link>
              .
            </p>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppButton />
      <DemoCta />
    </div>
  )
}
