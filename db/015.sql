create or replace function notify_ad() returns trigger language plpgsql as $$
begin
 if tg_op='UPDATE' and old.status='Removed' then raise exception 'Removed';end if;
 new.updated=now();
 if new.status='Active' and (tg_op='INSERT' or old.status!='Active') then
  if tg_op='INSERT' or old.status!='Pending' then raise exception 'Review required';end if;
  update ads set status='Paused',slot=null where owner=new.owner and status='Active' and expires<=now();
  select i into new.slot from generate_series(1,5) i where not exists(select 1 from ads where owner=new.owner and status='Active' and slot=i) limit 1;
  if new.slot is null then raise exception 'Five active listings';end if;
  new.published=now(); new.expires='infinity'::timestamptz;
 end if;
 insert into notices values(new.owner,new.title||' • '||new.status||' '||new.reason,now());
 return new;
end$$;

-- Preserve publication dates and avoid sending duplicate approval notices.
alter table ads disable trigger lifecycle;
update ads set expires='infinity' where status='Active' and expires>now() and isfinite(expires);
alter table ads enable trigger lifecycle;
