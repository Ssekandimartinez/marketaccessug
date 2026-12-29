-- Supply a JSON array of [title, photo keys, group index, position] as $1.
with input as (
  select (x->1->>0 || '-ab00-4000-8000-000000000001')::uuid id,
    x->>0 title, x->1 photos, (x->>2)::int+1 g, (x->>3)::int pos
  from jsonb_array_elements($1::jsonb) as x
)
insert into preview_samples (id,category,sub,title,description,price,pricing,condition,district,town,specs,images,sponsored,published,name,kind,verification,demo,hidden)
select i.id,
 (array['home-living','fashion','home-living','electronics','home-living','fashion','leisure','office-business','pets','other'])[g],
 (array['Living room','More fashion & beauty','More home & garden','Other electronics','Kitchen & Dining Room','More fashion & beauty','Sport & Camping','Supplies','Accessories','General'])[g],
 title,'Available for collection in '||s.town||'. Ask about condition and collection times before making an offer.',
 (array[480,95,150,195,65,85,110,120,60,80])[g]*500 + (pos%31)*2000,
 case when pos%3=0 then 'Fixed' else 'Negotiable' end,
 case when pos%4=0 then 'Used' else 'New' end,
 (array['Kampala','Wakiso','Kampala','Mukono','Wakiso','Jinja','Gulu','Mbarara','Kampala','Wakiso','Mbale','Masaka'])[1+s.id%12],
 s.town,'{}'::jsonb,
 array(select 'https://amazon-berkeley-objects.s3.amazonaws.com/images/small/'||left(key,2)||'/'||key||'.jpg' from jsonb_array_elements_text(photos) as key),
 false, timestamp with time zone '2026-12-29 21:00:00+00' - (pos*10+g)*interval '1 minute',s.name,s.kind,'None',true,false
from input i join demo_sellers s on s.id=demo_owner(i.id)
on conflict (id) do nothing
