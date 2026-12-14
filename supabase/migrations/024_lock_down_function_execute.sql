-- Applied to the live database on 2026-12-15 as the migration "lock_down_function_execute".
--
-- Removes execute rights that nobody needs:
--  * The two quiz functions already refuse anyone who is not enrolled (they check auth.uid()),
--    so they are only meant for signed-in students. Anonymous callers lose the right to call them.
--  * block_profile_role_change() (migration 022) only ever runs as a trigger, so no one needs to
--    call it directly.
revoke all on function public.get_quiz_for_student(uuid) from public, anon;
revoke all on function public.submit_quiz_attempt(uuid, jsonb) from public, anon;
grant execute on function public.get_quiz_for_student(uuid) to authenticated, service_role;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated, service_role;

revoke all on function public.block_profile_role_change() from public, anon, authenticated;
