-- Existing accounts keep their current posting access.
alter table users add column buyer_only boolean not null default false;
