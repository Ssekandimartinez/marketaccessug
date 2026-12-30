create table trial_promotions (
  owner uuid not null references users(id) on delete cascade,
  ad uuid not null references ads(id) on delete cascade,
  plan text not null check (plan in ('Spotlight','Business Plus')),
  price integer not null check (price > 0),
  started timestamptz not null default now(),
  ends timestamptz not null check (ends > started),
  primary key (owner,ad)
);
create index trial_promotions_expiry on trial_promotions(ends);
grant select, insert, update on trial_promotions to market_runtime;
