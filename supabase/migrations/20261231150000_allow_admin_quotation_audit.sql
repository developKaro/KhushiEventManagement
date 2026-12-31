create or replace function public.log_quotation_field_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb := to_jsonb(old);
  new_row jsonb := to_jsonb(new);
  field text;
begin
  if not private.can_manage_company_data(new.owner_id) then
    raise exception 'Access denied for quotation audit.';
  end if;

  for field in select jsonb_object_keys(old_row)
  loop
    if field in ('id', 'owner_id', 'created_at', 'updated_at') then
      continue;
    end if;

    if old_row -> field is distinct from new_row -> field then
      insert into public.quotation_audit_logs (
        owner_id, quotation_id, edited_by, editor_email, field_name, old_value, new_value
      )
      values (
        new.owner_id,
        new.id,
        auth.uid(),
        coalesce(auth.jwt() ->> 'email', 'Unknown user'),
        field,
        old_row ->> field,
        new_row ->> field
      );
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.log_quotation_field_changes() from public, anon;
grant execute on function public.log_quotation_field_changes() to authenticated;