create table demo_reviews (
  seller int not null check (seller between 0 and 131),
  author uuid references users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  feedback text not null check (length(trim(feedback)) between 1 and 1000),
  updated timestamptz not null default now(),
  primary key (seller, author)
);
create index demo_reviews_recent on demo_reviews(seller, updated desc, author);
grant select, insert, update, delete on demo_reviews to market_runtime;
