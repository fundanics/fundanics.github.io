drop policy if exists "FUNDANICS published PDFs readable" on storage.objects;
create policy "FUNDANICS published PDFs readable"
on storage.objects
for select
to anon
using (
  bucket_id = 'research-papers'
  and exists (
    select 1
    from public.papers p
    join public.research_records r on r.id = p.record_id
    where p.storage_path = storage.objects.name
      and r.is_public = true
  )
);

drop policy if exists "FUNDANICS admin PDF read" on storage.objects;
create policy "FUNDANICS admin PDF read"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'research-papers'
  and (select private.is_fundanics_admin())
);

drop policy if exists "FUNDANICS admin PDF uploads" on storage.objects;
create policy "FUNDANICS admin PDF uploads"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'research-papers'
  and (select private.is_fundanics_admin())
  and storage.extension(name) = 'pdf'
);

drop policy if exists "FUNDANICS admin PDF updates" on storage.objects;
create policy "FUNDANICS admin PDF updates"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'research-papers'
  and (select private.is_fundanics_admin())
)
with check (
  bucket_id = 'research-papers'
  and (select private.is_fundanics_admin())
  and storage.extension(name) = 'pdf'
);

drop policy if exists "FUNDANICS admin PDF deletes" on storage.objects;
create policy "FUNDANICS admin PDF deletes"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'research-papers'
  and (select private.is_fundanics_admin())
);
