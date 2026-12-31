CREATE OR REPLACE FUNCTION private.set_company_owner_id()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare company_owner_id uuid; parent_owner_id uuid;
begin
  if tg_table_name = 'events' then
    select c.owner_id into parent_owner_id from public.clients c where c.id = new.client_id;
  elsif tg_table_name in ('event_vendors','quotations','payments') then
    select e.owner_id into parent_owner_id from public.events e where e.id = new.event_id;
  elsif tg_table_name in ('investor_transactions','investor_withdrawals') then
    select i.owner_id into parent_owner_id from public.investors i where i.id = new.investor_id;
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
end; $function$
;
ALTER TRIGGER set_company_owner_id ON public.investor_transactions RENAME TO a_set_company_owner_id;
