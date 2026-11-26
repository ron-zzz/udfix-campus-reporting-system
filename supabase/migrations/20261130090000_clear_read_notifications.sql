-- Lets users delete their own notifications (the "Clear read" button).
create policy "Users can delete their own notifications"
  on public.notifications for delete to authenticated
  using (recipient_id = (select auth.uid()));

grant delete on public.notifications to authenticated;
