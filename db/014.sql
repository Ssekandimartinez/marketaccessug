-- Apply in one transaction as migration owner. Runtime has no counter writes.
begin;
lock table public.media_files in share row exclusive mode;
create table public.photo_usage (
  singleton boolean primary key check (singleton),
  used_bytes bigint not null check (used_bytes >= 0)
);
insert into public.photo_usage
select true, coalesce(sum(octet_length(content)),0) from public.media_files;

create function public.track_photo_usage() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare delta bigint;
begin
  if tg_op = 'DELETE' then
    update public.photo_usage set used_bytes = used_bytes - octet_length(old.content);
    return old;
  end if;
  delta := octet_length(new.content);
  if tg_op = 'UPDATE' then
    delta := delta - octet_length(old.content);
  end if;
  update public.photo_usage set used_bytes = used_bytes + delta
    where delta <= 0 or used_bytes + delta <= 200000000;
  if not found then return null; end if;
  return new;
end $$;
revoke all on function public.track_photo_usage() from public;
create trigger photo_quota before insert or update or delete on public.media_files
for each row execute function public.track_photo_usage();
commit;
