begin;
create table users(
 id uuid primary key default gen_random_uuid(), login text unique not null, hash text not null,
 name text not null, kind text not null check(kind in ('Individual','Business')),
 role text default 'member' check(role in ('member','super','moderator','support')),
 bio text default '', location text default '', phone text default '', avatar text default '',
 visible boolean default false, blocked boolean default false, alerts boolean default true,
 verification text default 'None', created timestamptz default now(), updated timestamptz default now());
create table tokens(key text primary key, owner uuid references users, purpose text, expires timestamptz);
create index on tokens(expires);
create table limits(key text primary key,n int, expires timestamptz);
create table categories(slug text primary key,name text unique,subs text[],attrs text[],pos int,enabled boolean default true);
insert into categories(slug,name,subs,attrs,pos) values
('electronics','Electronics','{Phones,Computers,Audio,TVs,Accessories}','{Brand,Model,Storage,RAM}',1),
('fashion','Fashion','{Clothing,Shoes,Bags}','{Size,Colour}',2),
('vehicles','Vehicles','{Cars,Motorcycles,Trucks,Parts}','{Make,Model,Year,Mileage,Transmission}',3),
('property','Property','{Rentals,Sale,Land}','{Property type,Bedrooms,Land size,Location}',4),
('home-living','Home & Living','{Furniture,Kitchen,Decor}','{Material}',5),
('agriculture','Agriculture','{Produce,Livestock,Equipment}','{Quantity}',6),
('construction','Construction','{Tools,Materials}','{Quantity}',7),
('beauty-care','Beauty & Care','{Hair,Skincare,Cosmetics}','{Brand}',8),
('sports','Sports','{Fitness,Equipment}','{Brand}',9),
('office-business','Office & Business','{Supplies,Equipment}','{Brand}',10),
('services','Services','{Repairs,Transport,Professional}','{Availability}',11),
('other','Other','{General}','{}',12);
create table settings(id int primary key,demo boolean default true);
insert into settings values(1,true);
create table ads(
 id uuid primary key default gen_random_uuid(),owner uuid not null references users,
 category text references categories,sub text,title text,description text,price bigint check(price>=0),pricing text,
 condition text,district text,town text,phone text, specs jsonb,images text[] not null check(cardinality(images)<=8),
 status text not null check(status in ('Draft','Pending','Active','Rejected','Paused','Sold','Removed')),
 reason text default '', sponsored boolean default false, created timestamptz default now(),updated timestamptz default now(),
 published timestamptz,expires timestamptz, slot int check(slot between 1 and 5),
 check(status!='Active' or (slot is not null and published is not null and expires is not null)),
 check(status!='Rejected' or length(trim(reason))>0));
create unique index active_slots on ads(owner,slot) where status='Active';
create index on ads(category,status,published desc);
create index on ads(owner);
create index on ads(price);
create index on ads using gin(to_tsvector('simple',title||' '||description));
create view inventory as select a.*,case when status='Active' and expires<=now() then 'Expired' else status end as state from ads a;
create view live as select a.*,u.name,u.kind,u.verification,u.avatar from inventory a join users u on owner=u.id join categories c on category=c.slug where state='Active' and not blocked and enabled;
create table media(id text primary key,owner uuid references users,ad uuid,expires timestamptz default now()+interval '10 minutes',ready boolean default false,bytes int,created timestamptz default now());
create table favorites(owner uuid references users,ad uuid references ads,primary key(owner,ad));
create table events(ad uuid references ads,kind text check(kind in ('View','Telephone','WhatsApp')),created timestamptz default now());
create index on events(ad,created);
create table reports(id uuid primary key default gen_random_uuid(),ad uuid references ads,reason text,status text default 'New',created timestamptz default now());
create table messages(id uuid primary key default gen_random_uuid(),name text,email text,subject text,message text,closed boolean default false,created timestamptz default now());
create table audit(id uuid primary key default gen_random_uuid(),actor uuid references users,action text,target text,detail text,created timestamptz default now());
create function protect() returns trigger language plpgsql as $$begin raise exception 'Protected log';end$$;
create trigger immutable before update or delete or truncate on audit for each statement execute function protect();
create table notices(owner uuid references users,message text,created timestamptz default now());
create function notify_ad() returns trigger language plpgsql as $$
begin
 if tg_op='UPDATE' and old.status='Removed' then raise exception 'Removed';end if;
 new.updated=now();
 if new.status='Active' and (tg_op='INSERT' or old.status!='Active') then
  if tg_op='INSERT' or old.status!='Pending' then raise exception 'Review required';end if;
  update ads set status='Paused',slot=null where owner=new.owner and status='Active' and expires<=now();
  select i into new.slot from generate_series(1,5) i where not exists(select 1 from ads where owner=new.owner and status='Active' and slot=i) limit 1;
  if new.slot is null then raise exception 'Five active listings';end if;
  new.published=now(); new.expires=now()+interval '30 days';
 end if;
 insert into notices values(new.owner,new.title||' • '||new.status||' '||new.reason,now());
 return new;
end$$;
create trigger lifecycle before insert or update on ads for each row execute function notify_ad();
commit;
