update private.company_users cu
set access_role = 'admin', is_active = true
from auth.users owner_user, auth.users satish_user
where cu.owner_id = owner_user.id
  and cu.user_id = satish_user.id
  and lower(owner_user.email) = 'satyalanarayanarao@gmail.com'
  and lower(satish_user.email) = 'satyalasatish0@gmail.com';

update public.team_members tm
set auth_user_id = satish_user.id
from auth.users satish_user
where lower(satish_user.email) = 'satyalasatish0@gmail.com'
  and lower(trim(tm.name)) = 'satish satyala'
  and tm.owner_id = (
    select owner_user.id from auth.users owner_user
    where lower(owner_user.email) = 'satyalanarayanarao@gmail.com'
  );

create or replace function private.can_manage_company_data(p_owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    auth.uid() = p_owner_id
    or exists (
      select 1
      from private.company_users cu
      where cu.owner_id = p_owner_id
        and cu.user_id = auth.uid()
        and cu.is_active
        and cu.access_role in ('owner', 'admin')
    ),
    false
  );
$$;
revoke all on function private.can_manage_company_data(uuid) from public, anon;
grant execute on function private.can_manage_company_data(uuid) to authenticated;

create or replace function private.set_company_owner_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  company_owner_id uuid;
begin
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    return new;
  end if;

  select cu.owner_id
    into company_owner_id
  from private.company_users cu
  where cu.user_id = auth.uid()
    and cu.is_active
  order by (cu.access_role = 'owner') desc
  limit 1;

  if company_owner_id is not null then
    new.owner_id := company_owner_id;
  end if;
  return new;
end;
$$;
revoke all on function private.set_company_owner_id() from public, anon, authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'clients', 'event_types', 'event_vendors', 'events', 'expenses',
    'investor_event_allocations', 'investor_transactions', 'investor_withdrawals',
    'investors', 'payments', 'quotations', 'tasks', 'team_members', 'vendors'
  ] loop
    execute format('drop trigger if exists set_company_owner_id on public.%I', table_name);
    execute format(
      'create trigger set_company_owner_id before insert or update on public.%I for each row execute function private.set_company_owner_id()',
      table_name
    );

    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = table_name
        and policyname = 'Workspace admins can insert company data'
    ) then
      execute format(
        'create policy %I on public.%I for insert to authenticated with check (private.can_manage_company_data(owner_id))',
        'Workspace admins can insert company data', table_name
      );
    end if;

    if table_name <> 'investor_withdrawals' then
      if not exists (
        select 1 from pg_policies
        where schemaname = 'public' and tablename = table_name
          and policyname = 'Workspace admins can update company data'
      ) then
        execute format(
          'create policy %I on public.%I for update to authenticated using (private.can_manage_company_data(owner_id)) with check (private.can_manage_company_data(owner_id))',
          'Workspace admins can update company data', table_name
        );
      end if;

      if not exists (
        select 1 from pg_policies
        where schemaname = 'public' and tablename = table_name
          and policyname = 'Workspace admins can delete company data'
      ) then
        execute format(
          'create policy %I on public.%I for delete to authenticated using (private.can_manage_company_data(owner_id))',
          'Workspace admins can delete company data', table_name
        );
      end if;
    end if;
  end loop;
end;
$$;

create policy "Company admins can view all team member records"
on public.team_members for select to authenticated
using (private.can_manage_company_data(owner_id));

create or replace function public.current_company_access_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select cu.access_role
  from private.company_users cu
  where cu.user_id = auth.uid() and cu.is_active
  order by (cu.access_role = 'owner') desc
  limit 1;
$$;
revoke all on function public.current_company_access_role() from public, anon;
grant execute on function public.current_company_access_role() to authenticated;

create or replace function public.void_investor_event_allocation(p_allocation_id uuid, p_reason text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  result_id uuid;
  allocation_owner_id uuid;
begin
  if auth.uid() is null or coalesce(length(trim(p_reason)), 0) = 0 then
    raise exception 'A signed-in admin and a reason are required.';
  end if;

  select owner_id into allocation_owner_id
  from public.investor_event_allocations
  where id = p_allocation_id and voided_at is null;

  if allocation_owner_id is null
     or not private.can_manage_company_data(allocation_owner_id) then
    raise exception 'Active allocation not found or access denied.';
  end if;

  update public.investor_event_allocations
  set voided_at = now(), void_reason = trim(p_reason)
  where id = p_allocation_id
    and owner_id = allocation_owner_id
    and voided_at is null
  returning id into result_id;

  if result_id is null then
    raise exception 'Active allocation not found or access denied.';
  end if;
  return result_id;
end;
$$;
revoke all on function public.void_investor_event_allocation(uuid, text) from public, anon;
grant execute on function public.void_investor_event_allocation(uuid, text) to authenticated;
