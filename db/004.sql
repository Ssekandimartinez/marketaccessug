create extension if not exists pgcrypto;
create table media_files (
  id text primary key references media(id) on delete cascade,
  content bytea not null check(octet_length(content) between 30 and 1500000)
);
