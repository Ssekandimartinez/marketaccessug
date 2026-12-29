-- A seller login may only answer its explicitly paired test buyer.
create table if not exists demo_access(
 account uuid primary key references users(id) on delete cascade,
 seller int unique not null references demo_sellers(id),
 buyer uuid not null references users(id) on delete cascade,
 check(account<>buyer)
);
grant select on demo_access to market_runtime;
