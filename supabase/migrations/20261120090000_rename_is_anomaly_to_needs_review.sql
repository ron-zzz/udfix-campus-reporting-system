begin;

-- The flag now means "the AI suggestion needs a staff member to review it"
-- (low NLP confidence, or the model's severity disagrees with the reporter's
-- or the photo's). It no longer means an anomaly or a suspicious report.
-- Column privileges (the insert grant on is_anomaly) carry over on rename.
alter table public.reports rename column is_anomaly to needs_review;

comment on column public.reports.needs_review is
  'True when the AI severity suggestion needs staff review: low NLP confidence, or the model severity differs from the reporter''s or the photo''s. Reasons are stored in ai_assessment.reviewReasons.';

commit;
