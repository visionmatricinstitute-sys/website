-- Applied to the live database on 2026-12-14 (Supabase migration "block_student_self_grading").
--
-- A student may submit and re-submit their own work but may not write the grade, the feedback
-- or the graded time. Only admins and the course's instructors grade; their own UPDATE
-- policies are unchanged.
--
-- Undo: alter the same two policies back to "with check (auth.uid() = student_id)".

alter policy "Students insert their own submissions" on public.assignment_submissions
  with check (auth.uid() = student_id and grade is null and feedback is null and graded_at is null);

alter policy "Students update their own ungraded submissions" on public.assignment_submissions
  with check (auth.uid() = student_id and grade is null and feedback is null and graded_at is null);
