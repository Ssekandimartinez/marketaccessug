create function delete_seller(account_id uuid, expected_hash text) returns text[]
language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare
  listing_ids uuid[];
  uploads text[];
begin
  perform 1 from users where id=account_id and hash=expected_hash
    and role='member' and not buyer_only and not blocked for update;
  if not found then return null; end if;

  listing_ids := array(select id from ads where owner=account_id for update);
  uploads := array(select id from media where owner=account_id and bytes is not null);
  delete from tokens where owner=account_id;
  delete from notices where owner=account_id;
  delete from favorites where owner=account_id or ad=any(listing_ids);
  delete from listing_messages where sender=account_id or recipient=account_id or ad=any(listing_ids);
  delete from reports where ad=any(listing_ids);
  delete from events where ad=any(listing_ids);
  delete from ads where owner=account_id;
  delete from media where owner=account_id;
  if to_regclass('public.demo_favorites') is not null then
    delete from demo_favorites where owner=account_id;
  end if;

  -- Former staff may have immutable audit entries. Retain only a disabled identity.
  if exists(select from audit where actor=account_id) then
    delete from seller_reviews where seller=account_id or author=account_id;
    delete from demo_reviews where author=account_id;
    if to_regclass('public.demo_access') is not null then
      delete from demo_access where account=account_id or buyer=account_id;
      delete from demo_messages where buyer=account_id;
    end if;
    update users set login='deleted:'||id, hash='', name='Deleted account', kind='Individual',
      bio='',location='',phone='',avatar='',visible=false,blocked=true,alerts=false,
      verification='None',updated=now() where id=account_id;
  else
    delete from users where id=account_id;
  end if;
  return uploads;
end $$;
revoke all on function delete_seller(uuid,text) from public;
do $$begin
  if exists(select from pg_roles where rolname='market_runtime') then
    grant execute on function delete_seller(uuid,text) to market_runtime;
  end if;
end$$;
