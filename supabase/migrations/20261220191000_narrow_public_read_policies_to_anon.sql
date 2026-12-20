drop policy if exists "Authors linked to public research are readable" on public.authors;
create policy "Authors linked to public research are readable"
on public.authors for select to anon
using (
  exists (
    select 1 from public.record_authors ra
    join public.research_records rr on rr.id = ra.record_id
    where ra.author_id = authors.id and rr.is_public = true
  )
);

drop policy if exists "Public domains are readable" on public.domains;
create policy "Public domains are readable"
on public.domains for select to anon
using (true);

drop policy if exists "Papers for public records are readable" on public.papers;
create policy "Papers for public records are readable"
on public.papers for select to anon
using (
  exists (
    select 1 from public.research_records rr
    where rr.id = papers.record_id and rr.is_public = true
  )
);

drop policy if exists "Publications for public records are readable" on public.publications;
create policy "Publications for public records are readable"
on public.publications for select to anon
using (
  exists (
    select 1 from public.research_records rr
    where rr.id = publications.record_id and rr.is_public = true
  )
);

drop policy if exists "Public record authors are readable" on public.record_authors;
create policy "Public record authors are readable"
on public.record_authors for select to anon
using (
  exists (
    select 1 from public.research_records rr
    where rr.id = record_authors.record_id and rr.is_public = true
  )
);

drop policy if exists "Public record domains are readable" on public.record_domains;
create policy "Public record domains are readable"
on public.record_domains for select to anon
using (
  exists (
    select 1 from public.research_records rr
    where rr.id = record_domains.record_id and rr.is_public = true
  )
);

drop policy if exists "Versions for public records are readable" on public.record_versions;
create policy "Versions for public records are readable"
on public.record_versions for select to anon
using (
  exists (
    select 1 from public.research_records rr
    where rr.id = record_versions.record_id and rr.is_public = true
  )
);

drop policy if exists "Public research records are readable" on public.research_records;
create policy "Public research records are readable"
on public.research_records for select to anon
using (is_public = true);

drop policy if exists "References for public records are readable" on public.research_references;
create policy "References for public records are readable"
on public.research_references for select to anon
using (
  exists (
    select 1 from public.research_records rr
    where rr.id = research_references.record_id and rr.is_public = true
  )
);
