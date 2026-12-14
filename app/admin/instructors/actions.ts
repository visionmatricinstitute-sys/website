"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { logAudit } from "@/lib/audit-log"

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  if (profile?.role !== "admin") throw new Error("Only admins can manage instructors.")

  return { supabase, user }
}

// Row-level security only lets a person edit their own profile row, so an admin's own session
// cannot change someone else's role: the update matches 0 rows and reports no error. (This used
// to show "success" and write an audit entry while changing nothing.) The change is therefore
// made with the service-role client, only after requireAdmin() has passed, and it fails loudly
// unless exactly one row changed. The database also refuses role changes from anyone who is not
// an admin or the server (trigger block_profile_role_change).
async function changeRole(personId: string, from: "student" | "instructor", to: "student" | "instructor") {
  const service = createServiceClient()
  const { data, error } = await service
    .from("profiles")
    .update({ role: to })
    .eq("id", personId)
    .eq("role", from)
    .select("id")
  if (error) throw new Error(error.message)
  if (!data || data.length !== 1) throw new Error(`Could not change the role: that person is not a ${from}.`)
}

export async function promoteToInstructor(studentId: string) {
  const { user } = await requireAdmin()

  await changeRole(studentId, "student", "instructor")

  await logAudit({ actorId: user.id, action: "instructor.promoted", entityType: "profile", entityId: studentId })

  revalidatePath("/admin/instructors")
  revalidatePath("/admin/students")
}

export async function demoteInstructor(instructorId: string) {
  const { user } = await requireAdmin()

  await changeRole(instructorId, "instructor", "student")

  await logAudit({ actorId: user.id, action: "instructor.demoted", entityType: "profile", entityId: instructorId })

  revalidatePath("/admin/instructors")
  revalidatePath("/admin/students")
}

export async function assignInstructorToCourse(formData: FormData) {
  const { supabase, user } = await requireAdmin()

  const instructorId = String(formData.get("instructorId") || "")
  const courseId = String(formData.get("courseId") || "")
  if (!instructorId || !courseId) throw new Error("Choose both an instructor and a course.")

  const { error } = await supabase
    .from("course_instructors")
    .upsert({ instructor_id: instructorId, course_id: courseId }, { onConflict: "course_id,instructor_id", ignoreDuplicates: true })
  if (error) throw new Error(error.message)

  await logAudit({
    actorId: user.id,
    action: "instructor.assigned",
    entityType: "course_instructors",
    metadata: { instructorId, courseId },
  })

  revalidatePath("/admin/instructors")
}

export async function removeInstructorAssignment(assignmentId: string) {
  const { supabase, user } = await requireAdmin()

  const { error } = await supabase.from("course_instructors").delete().eq("id", assignmentId)
  if (error) throw new Error(error.message)

  await logAudit({ actorId: user.id, action: "instructor.unassigned", entityType: "course_instructors", entityId: assignmentId })

  revalidatePath("/admin/instructors")
}
