alter table public.events
  drop constraint if exists events_status_check;

alter table public.events
  add constraint events_status_check
  check (status = any (array[
    'New'::text,
    'Confirmed'::text,
    'Inprogress'::text,
    'Completed'::text,
    'Planning'::text,
    'Pending'::text
  ]));
