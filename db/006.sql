-- Dedicated demo identities. They cannot sign in as real members.
create table if not exists demo_sellers (
  id int primary key, name text not null, kind text not null, town text not null
);
insert into demo_sellers
select n,
  (array['Aisha','Brian','Grace','Denis','Joan','Isaac','Sarah','Moses','Ruth','Emmanuel','Esther','Peter'])[1+n%12] || ' ' ||
  (array['Kato','Nabirye','Okello','Mugisha','Nsubuga','Achieng','Ssemanda','Akello','Namuli','Opio','Kizza'])[1+n/12],
  case when n%3=0 then 'Business' else 'Individual' end,
  (array['Ntinda','Entebbe','Kisaasi','Mukono','Kira','Jinja','Gulu','Mbarara','Bugolobi','Nansana','Mbale','Masaka'])[1+n%12]
from generate_series(0,131) n on conflict do nothing;
create or replace function demo_owner(ad uuid) returns integer language sql immutable strict as
$$ select (('x'||left(ad::text,8))::bit(32)::bigint%132)::int $$;
create index if not exists sample_seller on preview_samples(demo_owner(id),published desc);
create table if not exists demo_messages(
 id bigserial primary key, buyer uuid not null references users(id) on delete cascade,
 ad uuid not null references preview_samples(id) on delete cascade,
 seller int not null references demo_sellers(id), reply boolean not null,
 body text not null check(length(trim(body)) between 1 and 2000),
 created timestamptz default now() not null, check(seller=demo_owner(ad))
);
create index if not exists demo_message_thread on demo_messages(buyer,ad,id desc);
grant select on demo_sellers to market_runtime;
grant select,insert on demo_messages to market_runtime;
grant usage on sequence demo_messages_id_seq to market_runtime;
