-- Hardening for the public, unauthenticated "claim a loyalty card" insert
-- (anyone can call it from the published page, no session). Idempotent.
--
-- Reconstructed from the live schema of the `linkhub` Supabase project
-- (rfgmqiuujpngemnngzmo) on 2026-12-26: this was applied directly against
-- that project (likely via the Supabase MCP from another session) without a
-- matching file ever being committed. See docs/CHANGELOG.md and
-- docs/developers/migraciones-y-entornos.md for that reconciliation note.

-- 1) The original 009 insert policy only checked that a new card starts at
--    zero stamps and unredeemed. It didn't validate `code` (so anything could
--    be stored under the public `/l/[code]` route) nor `block_id`, and it let
--    a visitor create cards against any page_id, published or not.
drop policy if exists "Public can create a loyalty card" on public.loyalty_cards;

create policy "Public can create a loyalty card"
  on public.loyalty_cards for insert
  with check (
    stamps_count = 0
    and last_redeemed_at is null
    and code ~ '^[A-Za-z0-9_-]{8,32}$'
    and char_length(block_id) between 1 and 64
    and exists (select 1 from public.pages p where p.id = loyalty_cards.page_id and p.published)
  );

-- 2) Rate-limit card creation per page: without this, a script could flood a
--    page_id with inserts (cheap row spam, no payment/email gate like tickets
--    have). 30/minute is generous for real foot traffic, tight for a bot loop.
create or replace function public.throttle_loyalty_cards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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

create trigger loyalty_cards_throttle
  before insert on public.loyalty_cards
  for each row execute function public.throttle_loyalty_cards();
