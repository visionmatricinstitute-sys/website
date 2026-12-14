import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"

export const metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
}

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/#courses", label: "Courses" },
  { href: "/engineers-toolkit", label: "Engineer's Toolkit" },
  { href: "/blog", label: "Blog" },
  { href: "/#contact", label: "Contact us" },
]

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="min-h-[60vh] bg-gradient-to-br from-background to-muted flex items-center justify-center py-20 px-4">
        <div className="max-w-xl text-center space-y-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">Error 404</p>
          <h1 className="text-3xl lg:text-4xl font-black font-sans text-foreground">We could not find that page</h1>
          <p className="text-muted-foreground font-serif">
            The address may have changed or been typed wrongly. These links should help:
          </p>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-foreground underline underline-offset-4 hover:no-underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </>
  )
}
