"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, GraduationCap } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { TurnstileWidget } from "@/components/turnstile-widget"

const captchaRequired = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)

// Only ever follow a same-origin relative path. Rejects absolute URLs and
// protocol-relative ones (//evil.com), which the browser's own origin parsing
// would otherwise treat as "go to this other host."
function safeRedirect(target: string | null): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) return "/dashboard"
  return target
}

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken: captchaToken ?? undefined },
    })

    if (signInError) {
      setError(signInError.message)
      setCaptchaToken(null)
      setSubmitting(false)
      return
    }

    router.push(safeRedirect(searchParams.get("redirect")))
    router.refresh()
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center space-y-2">
        <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full bg-accent/10">
          <GraduationCap className="h-6 w-6 text-accent" />
        </div>
        <CardTitle role="heading" aria-level={1} className="text-2xl font-sans">Student Login</CardTitle>
        <p className="text-sm text-muted-foreground font-serif">Sign in to continue your program.</p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{error}</p>
          )}

          <TurnstileWidget onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />

          <Button
            type="submit"
            disabled={submitting || (captchaRequired && !captchaToken)}
            className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
            size="lg"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>

        <p className="text-sm text-center text-muted-foreground font-serif mt-6">
          New student?{" "}
          <Link href="/signup" className="text-foreground font-medium underline underline-offset-4 hover:no-underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
