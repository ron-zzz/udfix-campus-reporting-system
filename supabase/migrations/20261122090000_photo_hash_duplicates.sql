-- Perceptual hashes of evidence photos, used to flag a photo reused from another report.
-- The hash (a 64-bit dHash as 16 hex characters) is computed in the browser by
-- src/lib/imageProcessing.js. It only flags a report for staff review, never blocks it.

alter table public.report_images
  add column if not exists perceptual_hash text
  constraint report_images_perceptual_hash_format
    check (perceptual_hash ~ '^[0-9a-f]{16}$');

comment on column public.report_images.perceptual_hash is
  'dHash of the uploaded photo (16 hex characters), or null if it could not be computed or the image is too uniform.';

grant insert (report_id, uploaded_by, storage_path, file_name, mime_type, size_bytes, perceptual_hash)
  on public.report_images to authenticated;

-- Returns the 1-based positions of the given hashes that are within a Hamming distance
-- of 6 bits of any reporter photo on an existing report. Repair photos uploaded by staff
-- are excluded. Only positions are returned, so callers learn nothing about other
-- users' reports.
create or replace function public.find_reused_report_photos(p_hashes text[])
returns integer[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(candidate.photo_index::integer order by candidate.photo_index), '{}'::integer[])
  from unnest(coalesce(p_hashes, '{}'::text[])) with ordinality as candidate(photo_hash, photo_index)
  where (select auth.uid()) is not null
    and candidate.photo_hash ~ '^[0-9a-f]{16}$'
    and exists (
      select 1
      from public.report_images as image
      join public.reports as report on report.id = image.report_id
      where image.uploaded_by = report.owner_id
        and image.perceptual_hash is not null
        and bit_count(
          ('x' || image.perceptual_hash)::bit(64) # ('x' || candidate.photo_hash)::bit(64)
        ) <= 6
    );
$$;

revoke all on function public.find_reused_report_photos(text[]) from public, anon;
grant execute on function public.find_reused_report_photos(text[]) to authenticated;
