-- Auth user deletion should also remove records that require the user to exist.
alter table public.reports
  drop constraint reports_owner_id_fkey,
  add constraint reports_owner_id_fkey
    foreign key (owner_id) references auth.users (id) on delete cascade;

alter table public.report_comments
  drop constraint report_comments_author_id_fkey,
  add constraint report_comments_author_id_fkey
    foreign key (author_id) references auth.users (id) on delete cascade;

alter table public.report_images
  drop constraint report_images_uploaded_by_fkey,
  add constraint report_images_uploaded_by_fkey
    foreign key (uploaded_by) references auth.users (id) on delete cascade;
