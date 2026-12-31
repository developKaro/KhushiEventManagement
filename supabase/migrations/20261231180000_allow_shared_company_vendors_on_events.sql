alter table public.event_vendors
  drop constraint if exists event_vendors_vendor_owner_fk;

alter table public.event_vendors
  add constraint event_vendors_vendor_id_fkey
  foreign key (vendor_id) references public.vendors(id) on delete cascade;

create or replace function private.ensure_event_vendor_same_company()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  vendor_owner_id uuid;
begin
  select v.owner_id
    into vendor_owner_id
    from public.vendors v
   where v.id = new.vendor_id;

  if vendor_owner_id is null then
    raise exception 'Selected vendor no longer exists.';
  end if;

  if not private.can_read_company_data(vendor_owner_id) then
    raise exception 'Selected vendor does not belong to this company.';
  end if;

  return new;
end;
$$;

revoke all on function private.ensure_event_vendor_same_company() from public, anon;
grant execute on function private.ensure_event_vendor_same_company() to authenticated;

drop trigger if exists event_vendors_same_company_vendor on public.event_vendors;
create trigger event_vendors_same_company_vendor
  before insert or update of vendor_id, owner_id
  on public.event_vendors
  for each row
  execute function private.ensure_event_vendor_same_company();
