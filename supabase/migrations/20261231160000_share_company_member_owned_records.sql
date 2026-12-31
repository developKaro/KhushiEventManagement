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
      from private.company_users viewer
      join private.company_users record_owner
        on record_owner.owner_id = viewer.owner_id
       and record_owner.user_id = p_owner_id
       and record_owner.is_active
      where viewer.user_id = auth.uid()
        and viewer.is_active
    ),
    false
  );
$$;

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
      from private.company_users actor
      join private.company_users record_owner
        on record_owner.owner_id = actor.owner_id
       and record_owner.user_id = p_owner_id
       and record_owner.is_active
      where actor.user_id = auth.uid()
        and actor.is_active
        and actor.access_role in ('owner', 'admin')
    ),
    false
  );
$$;

revoke all on function private.can_read_company_data(uuid) from public, anon;
grant execute on function private.can_read_company_data(uuid) to authenticated;
revoke all on function private.can_manage_company_data(uuid) from public, anon;
grant execute on function private.can_manage_company_data(uuid) to authenticated;
