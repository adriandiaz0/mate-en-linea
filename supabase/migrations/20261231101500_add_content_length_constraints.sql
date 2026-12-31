-- Enforce server-side limits for user-authored text fields.
-- These limits mirror the Zod validation rules used by the application.

alter table public.exercises
  add constraint exercises_statement_latex_length_check
    check (char_length(statement_latex) <= 10000),
  add constraint exercises_explanation_latex_length_check
    check (char_length(explanation_latex) <= 10000),
  add constraint exercises_answer_latex_length_check
    check (answer_latex is null or char_length(answer_latex) <= 10000);

alter table public.task_submissions
  add constraint task_submissions_content_latex_length_check
    check (content_latex is null or char_length(content_latex) <= 10000),
  add constraint task_submissions_student_notes_length_check
    check (student_notes is null or char_length(student_notes) <= 2000);

alter table public.task_revisions
  add constraint task_revisions_correction_latex_length_check
    check (char_length(correction_latex) <= 10000),
  add constraint task_revisions_teacher_feedback_length_check
    check (teacher_feedback is null or char_length(teacher_feedback) <= 2000);
