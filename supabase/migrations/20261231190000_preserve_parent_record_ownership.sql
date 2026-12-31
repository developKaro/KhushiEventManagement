-- Keep linked records under the parent record's owner for legacy member-owned rows.
create or replace function private.set_company_owner_id()
returns trigger language plpgsql security definer set search_path = '' as $$
declare company_owner_id uuid; parent_owner_id uuid;
begin
  if tg_table_name = 'events' then
    select c.owner_id into parent_owner_id from public.clients c where c.id = new.client_id;
  elsif tg_table_name in ('event_vendors','quotations','payments') then
    select e.owner_id into parent_owner_id from public.events e where e.id = new.event_id;
  end if;
  if parent_owner_id is not null then
    if auth.uid() is not null and not private.can_manage_company_data(parent_owner_id) and parent_owner_id <> auth.uid() then
      raise exception 'You do not have permission to manage the linked record.';
    end if;
    new.owner_id := parent_owner_id;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    return new;
  end if;
  select cu.owner_id into company_owner_id from private.company_users cu
  where cu.user_id = auth.uid() and cu.is_active
  order by (cu.access_role = 'owner') desc limit 1;
  if company_owner_id is not null then new.owner_id := company_owner_id; end if;
  return new;
end; $$;