create table seller_reviews (
  seller uuid references users(id) on delete cascade,
  author uuid references users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  feedback text not null check (length(trim(feedback)) between 1 and 1000),
  updated timestamptz not null default now(),
  primary key (seller, author),
  check (seller <> author)
);
create index seller_reviews_recent on seller_reviews(seller, updated desc, author);
grant select, insert, update, delete on seller_reviews to market_runtime;
