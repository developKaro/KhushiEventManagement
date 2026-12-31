CREATE OR REPLACE FUNCTION public.validate_investor_event_allocation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  investor_status text;
  event_status text;
  event_budget numeric(14,2);
  invested_total numeric(14,2);
  principal_adjustments numeric(14,2);
  returned_total numeric(14,2);
  principal_withdrawn numeric(14,2);
  other_allocated numeric(14,2);
  event_allocated_percentage numeric(14,8);
  available_balance numeric(14,2);
begin
  if tg_op = 'INSERT' then
    if new.voided_at is not null or new.void_reason is not null then
      raise exception 'A new allocation cannot be voided.';
    end if;
  elsif tg_op = 'UPDATE' then
    if old.voided_at is not null then
      raise exception 'A voided allocation cannot be edited.';
    end if;
    if new.voided_at is not null then
      if auth.uid() is null or not private.can_manage_company_data(old.owner_id) then
        raise exception 'Cannot void an allocation for another account.';
      end if;
      if coalesce(length(trim(new.void_reason)), 0) = 0 then
        raise exception 'A reason is required to void an allocation.';
      end if;
      if (to_jsonb(new) - array['voided_at','void_reason','updated_at'])
        is distinct from (to_jsonb(old) - array['voided_at','void_reason','updated_at']) then
        raise exception 'Allocation terms cannot change while voiding.';
      end if;
      perform 1 from public.events e where e.id = old.event_id and e.owner_id = old.owner_id
        and e.status <> 'Completed' for update;
      if not found then raise exception 'A completed event allocation cannot be voided.'; end if;
      perform 1 from public.investors i where i.id = old.investor_id and i.owner_id = old.owner_id for update;
      if exists (select 1 from public.investor_event_settlements s where s.allocation_id = old.id) then
        raise exception 'A settled allocation cannot be voided.';
      end if;
      new.voided_at := now();
      new.void_reason := trim(new.void_reason);
      new.updated_at := now();
      return new;
    end if;
    if new.void_reason is not null then raise exception 'A void reason requires a voided allocation.'; end if;
  end if;
  if tg_op = 'UPDATE' and exists (
    select 1 from public.investor_event_settlements s where s.allocation_id = old.id
  ) then
    raise exception 'A settled event allocation cannot be edited.';
  end if;

  select e.status, e.budget
    into event_status, event_budget
    from public.events e
    where e.id = new.event_id and e.owner_id = new.owner_id
    for update;
  if event_status is null then raise exception 'Event not found for this account.'; end if;
  if event_status = 'Completed' then raise exception 'Investor funds cannot be allocated to a completed event.'; end if;
  if event_budget <= 0 then raise exception 'Set a positive event total before allocating investor funds.'; end if;

  select i.status
    into investor_status
    from public.investors i
    where i.id = new.investor_id and i.owner_id = new.owner_id
    for update;
  if investor_status is null then raise exception 'Investor not found for this account.'; end if;
  if investor_status <> 'Active' then raise exception 'Only Active investors can be allocated to events.'; end if;
  if new.return_percentage < 0 or new.return_percentage > 100 then
    raise exception 'Investor return percentage must be between 0 and 100.';
  end if;

  new.event_budget_snapshot := event_budget;
  if new.allocated_amount > 0 then
    if new.allocated_amount > event_budget then
      raise exception 'Investor amount cannot exceed the event total of ₹%.', to_char(event_budget, 'FM999999999999990.00');
    end if;
    new.allocation_percentage := round(new.allocated_amount / event_budget * 100, 8);
  else
    new.allocated_amount := round(event_budget * new.allocation_percentage / 100, 2);
  end if;
  if new.allocated_amount <= 0 then raise exception 'Investor allocation amount must be greater than zero.'; end if;
  new.expected_return_amount := round(new.allocated_amount * new.return_percentage / 100, 2);

  select coalesce(sum(a.allocation_percentage), 0)
    into event_allocated_percentage
    from public.investor_event_allocations a
    where a.voided_at is null and a.event_id = new.event_id and a.owner_id = new.owner_id and a.id is distinct from new.id;
  if event_allocated_percentage + new.allocation_percentage > 100 then
    raise exception 'Combined investor allocations for an event cannot exceed 100%%.';
  end if;
  new.updated_at := now();

  select
    coalesce(sum(t.amount) filter (where t.transaction_type in ('Investment','Top-up')), 0),
    coalesce(sum(t.amount) filter (where t.transaction_type = 'Principal Adjustment'), 0),
    coalesce(sum(t.amount) filter (where t.transaction_type = 'Return'), 0)
    into invested_total, principal_adjustments, returned_total
    from public.investor_transactions t
    where t.investor_id = new.investor_id and t.owner_id = new.owner_id;

  select coalesce(sum(w.principal_component), 0)
    into principal_withdrawn
    from public.investor_withdrawals w
    where w.investor_id = new.investor_id and w.owner_id = new.owner_id;

  select coalesce(sum(a.allocated_amount), 0)
    into other_allocated
    from public.investor_event_allocations a
    where a.voided_at is null and a.investor_id = new.investor_id
      and a.owner_id = new.owner_id
      and a.id is distinct from new.id
      and not exists (select 1 from public.investor_event_settlements s where s.allocation_id = a.id);

  available_balance := invested_total + principal_adjustments - returned_total - principal_withdrawn - other_allocated;
  if new.allocated_amount > available_balance then
    raise exception 'Allocation exceeds investor available balance of ₹%.', to_char(greatest(available_balance,0), 'FM999999999999990.00');
  end if;
  return new;
end;
$function$
;
CREATE OR REPLACE FUNCTION private.audit_investor_event_allocation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null or not private.can_manage_company_data(new.owner_id) then
    raise exception 'Cannot audit an allocation for another account.';
  end if;

  insert into public.investor_event_allocation_audit_logs
    (owner_id, allocation_id, action, changed_by, old_values, new_values)
  values (
    new.owner_id,
    new.id,
    case when tg_op = 'INSERT' then 'CREATED' when new.voided_at is not null and old.voided_at is null then 'VOIDED' else 'UPDATED' end,
    auth.uid(),
    case when tg_op = 'UPDATE' then jsonb_build_object(
      'investor_id', old.investor_id,
      'event_id', old.event_id,
      'allocation_percentage', old.allocation_percentage,
      'event_budget_snapshot', old.event_budget_snapshot,
      'allocated_amount', old.allocated_amount,
      'return_percentage', old.return_percentage,
      'expected_return_amount', old.expected_return_amount,
      'notes', old.notes
    ) else null end,
    jsonb_build_object(
      'investor_id', new.investor_id,
      'event_id', new.event_id,
      'allocation_percentage', new.allocation_percentage,
      'event_budget_snapshot', new.event_budget_snapshot,
      'allocated_amount', new.allocated_amount,
      'return_percentage', new.return_percentage,
      'expected_return_amount', new.expected_return_amount,
      'notes', new.notes, 'voided_at', new.voided_at, 'void_reason', new.void_reason
    )
  );
  return new;
end;
$function$
;