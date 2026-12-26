import Link from "next/link"
import { blogPosts } from "@/lib/blog-posts"

// "Start here" topic index, shown on the home page, the blog index and the data center design guide.
// It links the blog posts and checklists that Google had found but not yet crawled on 2026-12-26,
// grouped by topic, so each of them has a link from pages Google already crawls often.
// Blog posts are looked up by slug: the link text is always the post's own title, and a slug that no
// longer exists is skipped instead of rendering a broken link.

type StartLink = { href: string; label: string }
type StartItem = { slug: string } | StartLink

const TITLES = new Map<string, string>(blogPosts.map((post): [string, string] => [post.slug, post.title]))

const GROUPS: { heading: string; items: StartItem[] }[] = [
  {
    heading: "Basics",
    items: [
      { slug: "types-of-data-centers-enterprise-colocation-hyperscale-edge" },
      { slug: "ai-data-centers-explained" },
      { slug: "how-to-read-a-data-center-electrical-drawing-set" },
    ],
  },
  {
    heading: "Power systems",
    items: [
      { slug: "ups-topologies-explained" },
      { slug: "single-line-diagrams-explained" },
      { slug: "pdu-power-distribution-unit-explained" },
      { slug: "cable-sizing-basics-for-data-center-electrical-design" },
      { slug: "earthing-and-bonding-basics-for-data-centers" },
      { slug: "battery-energy-storage-in-data-centers" },
    ],
  },
  {
    heading: "Cooling and efficiency",
    items: [{ slug: "data-center-cooling-systems-explained" }, { slug: "pue-power-usage-effectiveness-explained" }],
  },
  {
    heading: "Standards and checklists",
    items: [
      { slug: "electrical-equipment-standards-is-iec-list" },
      { slug: "nfpa-75-and-76-fire-protection-it-spaces" },
      { slug: "generator-commissioning-checklist" },
      { href: "/resources/data-center-design-basics-checklist", label: "Data Center Design Basics Checklist" },
      {
        href: "/resources/data-center-commissioning-handover-checklist",
        label: "Data Center Commissioning and Handover Checklist",
      },
    ],
  },
  {
    heading: "BIM and design software",
    items: [
      { slug: "data-center-bim-why-it-matters" },
      { slug: "bim-coordination-meeting-process" },
      { slug: "navisworks-clash-detection-workflow" },
      { slug: "dynamo-for-electrical-engineers-revit" },
    ],
  },
  {
    heading: "Careers",
    items: [
      { slug: "data-center-engineer-skills-roadmap" },
      { slug: "data-center-engineer-interview-questions-electrical" },
      { slug: "data-center-certifications-what-is-worth-it" },
      { slug: "mep-engineer-to-data-center-engineer-transition-guide" },
      { slug: "data-center-jobs-uae-saudi-arabia-electrical-engineers" },
    ],
  },
]

function resolve(item: StartItem): StartLink | null {
  if ("slug" in item) {
    const label = TITLES.get(item.slug)
    return label ? { href: `/blog/${item.slug}`, label } : null
  }
  return item
}

export function StartHereSection() {
  return (
    <section id="start-here" aria-labelledby="start-here-heading" className="py-16 bg-background">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="rounded-2xl border bg-card p-6 lg:p-10 shadow-sm">
          <h2 id="start-here-heading" className="text-2xl lg:text-3xl font-serif font-medium text-foreground mb-2">
            Start here
          </h2>
          <p className="text-muted-foreground font-body leading-relaxed max-w-2xl">
            New to data center electrical design? Pick the topic you work on. Each link opens one explainer or
            checklist.
          </p>
          <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {GROUPS.map((group) => {
              const links = group.items.map(resolve).filter((link): link is StartLink => link !== null)
              if (links.length === 0) return null
              return (
                <div key={group.heading}>
                  <h3 className="text-base font-bold font-sans text-foreground mb-3">{group.heading}</h3>
                  <ul className="space-y-2">
                    {links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          prefetch={false}
                          className="text-sm text-foreground underline underline-offset-4 hover:no-underline"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
