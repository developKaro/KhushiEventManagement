CREATE OR REPLACE FUNCTION private.settle_event_when_collected(p_event_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.events%rowtype; a record; received numeric;
begin
  select * into e from public.events where id=p_event_id for update;
  if not found then return; end if;
  if auth.uid() is null or not private.can_manage_company_data(e.owner_id) then
    raise exception 'Settlement requires an authorized workspace administrator.';
  end if;
  if e.status <> 'Completed' or e.budget <= 0 then return; end if;
  select coalesce(sum(amount),0) into received from public.payments
    where event_id=e.id and owner_id=e.owner_id;
  if received < e.budget then return; end if;
  for a in select * from public.investor_event_allocations
    where event_id=e.id and owner_id=e.owner_id and voided_at is null order by investor_id
  loop
    perform 1 from public.investors where id=a.investor_id and owner_id=e.owner_id for update;
    insert into public.investor_event_settlements
      (owner_id,allocation_id,investor_id,event_id,principal_released,interest_earned)
      values(e.owner_id,a.id,a.investor_id,e.id,a.allocated_amount,a.expected_return_amount)
      on conflict (allocation_id) do nothing;
  end loop;
end $function$
;
