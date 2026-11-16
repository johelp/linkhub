-- Loyalty cards are created by anonymous visitors. Before this migration anyone
-- could insert unlimited cards for ANY page id (even unpublished ones).
-- Idempotent.

-- 1) Only for published pages, with a sane code and block id.
drop policy if exists "Public can create a loyalty card" on public.loyalty_cards;
create policy "Public can create a loyalty card"
  on public.loyalty_cards for insert
  with check (
    stamps_count = 0 and last_redeemed_at is null
    and code ~ '^[A-Za-z0-9_-]{8,32}$'
    and char_length(block_id) between 1 and 64
    and exists (select 1 from public.pages p where p.id = page_id and p.published)
  );

-- 2) Rolling limit per page (same idea as the 013 throttle).
create or replace function public.throttle_loyalty_cards()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.loyalty_cards
        where page_id = new.page_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'rate_limited: too many cards, try again shortly';
  end if;
  return new;
end;
$$;
revoke execute on function public.throttle_loyalty_cards() from public, anon, authenticated;
drop trigger if exists loyalty_cards_throttle on public.loyalty_cards;
create trigger loyalty_cards_throttle before insert on public.loyalty_cards
  for each row execute procedure public.throttle_loyalty_cards();
