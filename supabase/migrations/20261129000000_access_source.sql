-- my_access säger också varifrån tillgången kommer, så att Mitt konto kan
-- visa "med koden PINK-2026" eller att den är köpt. Bara koden lämnas ut:
-- ett köps ref är Stripes id och stannar i databasen.
--
-- Returtypen ändras, och det går inte med create or replace. Gamla
-- versioner av appen läser bara course_id och valid_until och fungerar
-- som förut.
drop function if exists public.my_access();

create function public.my_access()
returns table (
  course_id text,
  valid_until timestamptz,
  source text,
  code text
)
language sql
stable
security definer
set search_path = public
as $$
  select '*'::text, null::timestamptz, 'admin'::text, null::text
  from public.admins a
  where a.user_id = auth.uid()
  union all
  select e.course_id,
         e.valid_until,
         e.source,
         case when e.source = 'code' then e.ref end
  from public.entitlements e
  where e.user_id = auth.uid()
    and (e.valid_until is null or e.valid_until > now());
$$;

revoke all on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;
