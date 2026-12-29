create table listing_messages (
  id bigserial primary key,
  ad uuid not null references ads(id),
  buyer uuid not null references users(id),
  sender uuid not null references users(id),
  recipient uuid not null references users(id),
  body text not null check (length(trim(body)) between 1 and 2000),
  created timestamptz not null default now(),
  read_at timestamptz,
  check (sender <> recipient and buyer in (sender,recipient))
);
create index listing_messages_thread on listing_messages(ad,buyer,id desc);
create index listing_messages_sent on listing_messages(sender,id desc);
create index listing_messages_received on listing_messages(recipient,read_at,id desc);
