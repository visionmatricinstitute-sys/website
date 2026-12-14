import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getZoomStartUrl } from "@/lib/zoom"

// Target of the "Host Link" button on /admin/live-classes.
//
// Zoom's host (start) link lets whoever holds it start the meeting as host, and Zoom stops
// honouring it about two hours after issuing it. So it is not kept in the database: this route
// checks the caller is an admin, asks Zoom for a fresh link and sends the browser straight to it.
// (A route handler is not covered by the admin layout, so it checks the role itself.)
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL("/login", request.url))

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  if (profile?.role !== "admin") return NextResponse.redirect(new URL("/dashboard", request.url))

  const { data: liveClass } = await supabase
    .from("live_classes")
    .select("zoom_meeting_id, join_url")
    .eq("id", id)
    .maybeSingle()
  if (!liveClass) return new NextResponse("Live class not found.", { status: 404 })

  let hostUrl: string | null = null
  if (liveClass.zoom_meeting_id) {
    try {
      hostUrl = await getZoomStartUrl(liveClass.zoom_meeting_id)
    } catch (error) {
      // Most likely Zoom refused the lookup (for example the Zoom app has no permission to read
      // meetings). The join link still starts the class when it is opened while signed in to Zoom
      // as the host, so use it rather than leave the admin with nothing.
      console.error("Could not get a fresh Zoom host link", error)
    }
  }

  const destination = hostUrl ?? liveClass.join_url
  if (!destination) return new NextResponse("No Zoom link is stored for this class.", { status: 404 })

  const response = NextResponse.redirect(destination)
  response.headers.set("Cache-Control", "no-store")
  return response
}
