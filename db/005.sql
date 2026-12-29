alter table preview_samples add column hidden boolean not null default false;
create unique index sample_id on preview_samples(id);
create index sample_recent on preview_samples(published desc,id);
create index sample_sub on preview_samples(lower(category),lower(sub),published desc,id);
create index sample_category on preview_samples(lower(category),published desc,id);
create index sample_featured on preview_samples(published desc) where sponsored;
create index sample_price on preview_samples(price);
create index sample_admin on preview_samples(category,published desc,id);
analyze preview_samples;
create view preview_listings as
select id,category,sub,title,description,price,pricing,condition,district,town,specs,images,sponsored,published,name,kind,verification,demo
from preview_samples where not hidden and (select demo from settings where id=1)
union all select id,category,sub,title,description,price::numeric,pricing,condition,district,town,specs,images,sponsored,published,name,kind,verification,false from live;
create table demo_favorites(owner uuid references users(id),ad uuid references preview_samples(id),primary key(owner,ad));
grant select,update(hidden) on preview_samples to market_runtime;
grant select on preview_listings to market_runtime;
grant select,insert,delete on demo_favorites to market_runtime;
