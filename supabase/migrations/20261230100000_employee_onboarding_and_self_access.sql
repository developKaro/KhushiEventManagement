alter table public.team_members
  add column auth_user_id uuid references auth.users(id) on delete set null,
  add column employee_details jsonb not null default '{}'::jsonb,
  add column bank_information jsonb not null default '{}'::jsonb,
  add column salary_details jsonb not null default '{}'::jsonb,
  add column salary_history jsonb not null default '[]'::jsonb,
  add column bonus_details jsonb not null default '[]'::jsonb,
  add constraint team_members_employee_details_object check (jsonb_typeof(employee_details) = 'object'),
  add constraint team_members_bank_information_object check (jsonb_typeof(bank_information) = 'object'),
  add constraint team_members_salary_details_object check (jsonb_typeof(salary_details) = 'object'),
  add constraint team_members_salary_history_array check (jsonb_typeof(salary_history) = 'array'),
  add constraint team_members_bonus_details_array check (jsonb_typeof(bonus_details) = 'array');

create unique index team_members_auth_user_id_unique
  on public.team_members (auth_user_id)
  where auth_user_id is not null;

create policy "Employees can view their own onboarding record"
  on public.team_members
  for select
  to authenticated
  using (auth_user_id = (select auth.uid()));
