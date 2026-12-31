create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists private.company_users (
  owner_id uuid not null references auth.users(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  access_role text not null default 'member',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (owner_id, user_id)
);
revoke all on table private.company_users from public, anon, authenticated;

insert into private.company_users (owner_id, user_id, access_role)
select owner_user.id, member_user.id,
       case when owner_user.id = member_user.id then 'owner' else 'member' end
from auth.users owner_user
cross join auth.users member_user
where lower(owner_user.email) = 'satyalanarayanarao@gmail.com'
  and lower(member_user.email) in ('satyalanarayanarao@gmail.com', 'satyalasatish0@gmail.com')
on conflict (owner_id, user_id) do update
set is_active = true,
    access_role = excluded.access_role;

create or replace function private.can_read_company_data(p_owner_id uuid)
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
    ),
    false
  );
$$;
revoke all on function private.can_read_company_data(uuid) from public, anon;
grant execute on function private.can_read_company_data(uuid) to authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'clients', 'event_types', 'event_vendors', 'events', 'expenses',
    'investor_audit_logs', 'investor_event_allocation_audit_logs',
    'investor_event_allocations', 'investor_event_settlements',
    'investor_transaction_audit_logs', 'investor_transactions',
    'investor_withdrawals', 'investors', 'payments', 'quotation_audit_logs',
    'quotations', 'tasks', 'vendors'
  ] loop
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public'
        and tablename = table_name
        and policyname = 'Workspace members can view company data'
    ) then
      execute format(
        'create policy %I on public.%I for select to authenticated using (private.can_read_company_data(owner_id))',
        'Workspace members can view company data', table_name
      );
    end if;
  end loop;
end;
$$;