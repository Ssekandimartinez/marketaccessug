create table survey_responses (
  id uuid primary key default gen_random_uuid(),
  audience text not null,
  task text not null,
  outcome text not null check (outcome in ('Yes','Partly','No')),
  ease smallint not null check (ease between 1 and 5),
  feedback text not null check (length(feedback) <= 1500),
  created timestamptz not null default now()
);
create index survey_recent on survey_responses(created desc, id);
grant select, insert on survey_responses to market_runtime;
