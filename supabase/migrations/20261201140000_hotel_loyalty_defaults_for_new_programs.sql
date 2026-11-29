create or replace function public.seed_hotel_loyalty_tiers_and_activities(target_organization_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.hotel_loyalty_tiers (organization_id, name, min_lifetime_points, benefits, display_order)
  values
    (target_organization_id, 'Gold Special', 0, array[
      'Priority booking access',
      '25% off dining',
      'Free room upgrades (subject to availability)',
      'Late checkout until 2 PM',
      'Complimentary spa access',
      'Personal concierge service'
    ]::text[], 1),
    (target_organization_id, 'Platinum Special', 50000, array[
      'All Gold benefits',
      '50% off dining',
      'Guaranteed room upgrades',
      'Late checkout until 4 PM',
      'Free airport transfers',
      'Annual free night stay'
    ]::text[], 2)
  on conflict (organization_id, name) do nothing;

  insert into public.hotel_loyalty_earning_activities (organization_id, activity, points_label, icon_key, display_order)
  values
    (target_organization_id, 'Room Booking', '10 points per $1 spent', 'Hotel', 1),
    (target_organization_id, 'Dining', '5 points per $1 spent', 'Utensils', 2),
    (target_organization_id, 'Spa Services', '8 points per $1 spent', 'Sparkles', 3),
    (target_organization_id, 'Events & Activities', '6 points per $1 spent', 'Calendar', 4),
    (target_organization_id, 'Reviews with Photos', '200 bonus points', 'Star', 5),
    (target_organization_id, 'Friend Referrals', '1000 bonus points', 'Users', 6)
  on conflict (organization_id, activity) do nothing;
end;
$$;
revoke all on function public.seed_hotel_loyalty_tiers_and_activities(uuid) from public, anon, authenticated;

do $$
declare program record;
begin
  for program in select organization_id from public.hotel_loyalty_programs loop
    perform public.seed_hotel_loyalty_tiers_and_activities(program.organization_id);
  end loop;
end;
$$;

create or replace function public.seed_new_hotel_loyalty_tiers_and_activities()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  perform public.seed_hotel_loyalty_tiers_and_activities(new.organization_id);
  return new;
end;
$$;
revoke all on function public.seed_new_hotel_loyalty_tiers_and_activities() from public, anon, authenticated;
drop trigger if exists hotel_loyalty_tiers_activities_seed_program on public.hotel_loyalty_programs;
create trigger hotel_loyalty_tiers_activities_seed_program
after insert on public.hotel_loyalty_programs
for each row execute function public.seed_new_hotel_loyalty_tiers_and_activities();

notify pgrst, 'reload schema';
