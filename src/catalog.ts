import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";

// A catalog line contains the photographed subject, a typical price in thousands
// of shillings and the item or service. It never creates a seller or a live ad.
const templates: Record<string, string> = {
  property:
    "build 185000 New bungalow under construction|apartment 650 One-bedroom apartment for rent|home 1650 Three-bedroom house for rent|villa 240000 Two-bedroom condominium|boxes 285000 Four-bedroom family home|plants 38000 Residential plot with road access|office 2200 Commercial office for rent|home 150 Secure parking space|apartment 420 Furnished room in shared flat|build 8700 Steel storage container|villa 320 Holiday cottage per night|tools 250 Household moving service|home 900 Self-contained guest wing|apartment 850 Two-bedroom rental flat|home 170000 Detached bungalow|plants 25000 Building plot",
  "home-living":
    "kitchen 480 Kitchen cabinet set|living 950 Three-seater lounge sofa|work 160 Cordless drill kit|plants 25 Indoor plant starter set|bed 680 Double bed frame|living 95 Framed wall print|living 120 Reading lamp|work 80 Home maintenance visit|home 180 Bathroom mirror cabinet|chair 225 Upholstered office chair|bed 85 Cotton sheet set|chair 250 Accent chair|chair 175 Dining chair|kitchen 240 Kitchen shelves|living 120 Wall decor set",
  vehicles:
    "car 24500 Petrol car|cycle 480 Mountain bicycle|tools 265 Replacement tyre set|boat 18200 Fishing boat|motorbike 4200 Commuter motorcycle|tools 110 Motorcycle chain kit|suv 68000 Double-cab work pickup|tools 120 Vehicle service package|camp 32000 Touring camper trailer|suv 54500 Four-wheel drive SUV|motorbike 3600 Road motorcycle|suv 56000 Half-ton pickup truck|tools 210 Replacement brake kit",
  fashion:
    "dress 85 Summer dress|sneaker 125 Women's trainers|clothes 45 Cotton polo shirt|sneaker 140 Men's running shoes|beauty 65 Makeup kit|bag 160 Shoulder bag|watch 180 Analogue wristwatch|clothes 75 Casual shirt set|clothes 40 Cotton T-shirt|sneaker 145 Leather sneakers|bag 125 Crossbody bag",
  jobs: "shopping 450 Weekend shop assistant|car 850 Delivery driver|work 950 Workshop technician|food 680 Restaurant attendant|team 720 Community outreach assistant|office 1100 Office administrator|meeting 900 Field sales representative|study 550 Graduate trainee|desk 800 Customer support agent|computer 350 IT support intern|team 1200 Operations assistant",
  electronics:
    "audio 180 Portable radio|phone 35 USB-C charging kit|phone 620 Android smartphone|watch 175 Fitness watch|watch 35 Replacement watch strap|phone 950 Dual SIM smartphone|kitchen 620 Countertop appliance set|audio 320 Bookshelf speakers|tools 55 Electronics diagnostics|camera 1450 Digital camera with lens|gaming 1350 Game console and controller|computer 1350 Laptop with SSD|computer 980 Business laptop|computer 85 Wireless keyboard and mouse|phone 560 Wi-Fi tablet|screen 880 Smart LED television|gaming 120 Console game bundle|audio 160 Bluetooth speaker|phone 45 Phone accessories bundle",
  family:
    "baby 75 Stroller organizer|school 40 Primary school stationery set|toys 68 Building blocks|clothes 55 Baby cotton outfit bundle|chair 180 Child-sized reading chair|baby 120 Baby care starter kit|sneaker 65 Kids trainers|baby 350 Folding stroller|baby 240 Baby carrier|family 45 Elderly home care visit|baby 40 Daytime childcare|toys 95 Educational play set",
  pets: "dog 380 Family dog for adoption|dog 40 Dog collar and lead|horse 5500 Riding horse|cat 85 Kitten for adoption|bird 95 Birdhouse and feeder|farm 1200 Dairy heifer|plants 175 Aquarium starter kit|camp 70 Small pet enclosure|dog 65 Dog training session|cat 0 Missing cat",
  leisure:
    "camp 280 Camping tent|toys 80 Model building kit|books 45 Collectible print set|living 180 Framed artwork|paper 65 Craft supplies|camp 95 Guided nature walk|van 200 Weekend tour|food 45 Catered lunch platter|guitar 350 Acoustic music performance|chair 80 Second-hand chair|bag 0 Found shoulder bag|books 35 Meditation guide|camera 240 Photography workshop",
  media:
    "guitar 480 Acoustic guitar|books 45 Paperback collection|music 75 Music album collection|screen 55 DVD box set|school 60 Revision textbooks|books 35 Comic book bundle|paper 40 Notebook and pen set|audio 145 Home listening set",
  tickets:
    "concert 75 Live music admission|football 25 Football match admission|gift 100 Gift voucher|concert 60 Theatre evening pass|music 50 Comedy night pass|car 45 Coach travel voucher|toys 20 Children's activity pass|concert 85 Festival day pass",
  services:
    "plants 70 Garden maintenance|suv 150 Local delivery and moving|tools 90 Vehicle inspection|concert 450 Event setup|computer 85 Laptop servicing|guitar 250 Live acoustic set|family 75 Home care visit|dog 55 Pet sitting|baby 45 Childcare shift|work 65 Handyman callout|tools 75 Appliance repair|car 100 Local transport|meeting 180 Business consultation",
  swap: "books 0 Free used books|cycle 0 Bicycle for exchange|work 0 Drill available to borrow",
  lessons:
    "school 35 Maths tutoring|guitar 45 Beginner guitar class|books 40 French conversation lesson|computer 55 Computer skills class|study 50 Exam preparation lesson",
  agriculture:
    "produce 55 Fresh vegetable crate|farm 1450 Dairy cow|tools 110 Farm tool set",
  construction: "work 240 Power drill|build 65 Construction materials bundle",
  "beauty-care":
    "beauty 80 Hair styling kit|skin 55 Skincare set|beauty 85 Cosmetics bundle",
  sports: "gym 130 Dumbbell set|football 75 Training football",
  "office-business": "paper 45 Office stationery|computer 870 Office laptop",
  other: "gift 50 Gift hamper",
};
export const areas = [
  "Kampala:Ntinda",
  "Wakiso:Entebbe",
  "Kampala:Kisaasi",
  "Mukono:Mukono",
  "Wakiso:Kira",
  "Jinja:Jinja",
  "Gulu:Gulu",
  "Mbarara:Mbarara",
  "Kampala:Bugolobi",
  "Wakiso:Nansana",
  "Mbale:Mbale",
  "Masaka:Masaka",
  "Kampala:Kansanga",
  "Fort Portal:Fort Portal",
  "Wakiso:Namugongo",
  "Lira:Lira",
  "Kampala:Nakawa",
  "Wakiso:Kajjansi",
  "Kampala:Rubaga",
  "Hoima:Hoima",
];
export function catalogSeeds(cats: { slug: string; subs: string[] }[]) {
  return cats.flatMap((c) =>
    c.subs.map((sub, i) => {
      const [photo, price, ...title] = (
        templates[c.slug]?.split("|")[i] || "gift 75 " + sub
      ).split(" ");
      return {
        category: c.slug,
        sub,
        photo,
        price: Number(price) * 1000,
        title: title.join(" "),
      };
    }),
  );
}
export const sampleSQL = `
create table preview_samples as
with seed as (select row_number() over()::int n,* from jsonb_to_recordset($1::jsonb) as x(category text,sub text,photo text,price int,title text)),
inventory as (select *,($2::text[])[1+((i*7+n*13)%20)] area, (i*157+n*13)%1000 variant,category in ('services','jobs','lessons','tickets','property','pets') as service from seed cross join generate_series(0,999) i)
select md5(category||':'||sub||':'||i)::uuid id,category,sub,
title||case
when photo='phone' and price>400000 then (array[' 64GB',' 128GB',' 256GB',' 512GB'])[1+(variant/5)%4]
when photo='computer' and price>600000 then (array[' 8GB RAM, 256GB SSD',' 16GB RAM, 512GB SSD',' 8GB RAM, 512GB SSD',' 16GB RAM, 1TB SSD'])[1+(variant/5)%4]
when sub='Cars' then (array[' 2014 automatic',' 2016 petrol',' 2015 manual',' 2018 automatic'])[1+(variant/5)%4]
when category='jobs' then (array[' - evening shift',' - part time',' - day shift',' - weekends'])[1+(variant/5)%4]
else '' end ||' - '||split_part(area,':',2) as title,
sub||' in '||split_part(area,':',2)||'. '||case
when category='jobs' then 'Monthly pay shown. Based at the local branch.'
when category='property' then (array['Near public transport.','Easy access to the main road.','Quiet residential area.','Close to local shops.'])[1+variant%4]
when category='lessons' then 'Individual session, materials included.'
when service then 'By appointment. Available on '||(array['weekdays','weekends','Saturday mornings','weekday afternoons'])[1+variant%4]||'.'
else (array['Local pickup available.','Can be inspected before collection.','Collection near the trading centre.','Available for pickup this week.'])[1+variant%4] end as description,
round(price::numeric*(75+variant%51)/100000)*1000 as price,
case when price=0 then 'No cash payment' when category='jobs' then 'Monthly' when variant%3=0 then 'Negotiable' else 'Fixed' end pricing,
case when service then 'Not applicable' when variant%3=0 then 'Used' else 'New' end as condition,
split_part(area,':',1) district,split_part(area,':',2) town,
jsonb_build_object('Reference',upper(left(category,3))||'-'||(100000+n*1000+i)) specs,
array['/catalog/'||(case
when sub='Cars' then (array['car','car2','car3','car4','car5','car6','suv'])[1+i%7]
when photo='computer' then (array['computer','laptop2','laptop3','laptop4','laptop5'])[1+(i+n)%5]
when photo='phone' then (array['phone','phone2','phone3','phone4','phone5'])[1+(i+n)%5]
when category='jobs' and photo in('desk','meeting','team','office') then (array['team','meeting','desk','office','office2','office3','office4','office5'])[1+(i+n)%8]
when photo in ('home','villa','boxes') then (array['house2','house3','house5','villa','home','boxes'])[1+(i+n)%6]
when sub='Living room' and i=0 then 'room2'
when sub='Rental apartments' and i=0 then 'apartment'
when photo in ('living','apartment','bed') then (array['living','apartment','bed','house4','room2','room3','room4','room5'])[1+(i+n)%8]
when photo='sneaker' then (array['sneaker','shoe2','shoe3'])[1+i%3]
when photo='cycle' then (array['cycle','bike2','bike3'])[1+i%3]
else photo end)||'.webp'] images,
i=0 and sub in ('Cars','Smartphones','Rental apartments','Bicycles & accessories','Living room') sponsored,
now()-((i*300+(n*61)%293)*interval '10 seconds') published,
'Sample seller'::text name,case when variant%3=0 then 'Business' else 'Individual' end kind,'None'::text verification,true demo
from inventory`;
async function sellerSchema(){
  const migrations = await Promise.all(["006","007"].map(async n=>(await readFile("db/"+n+".sql","utf8")).split("grant select")[0]));
  return migrations.join("\n");
}
export async function seedCatalog(pg: PGlite) {
  const cats = (
    await pg.query<{ slug: string; subs: string[] }>(
      "select slug,subs from categories where enabled order by pos,name",
    )
  ).rows;
  const seeds = catalogSeeds(cats);
  const key = JSON.stringify({ seeds, areas, version: 6 });
  await pg.exec("create table if not exists catalog_version(key text)");
  if (
    (await pg.query("select 1 from catalog_version where key=$1", [key])).rows
      .length
  ) {
    await pg.exec(await sellerSchema());
    return;
  }
  await pg.transaction(async (tx) => {
    await tx.exec(
      "drop view if exists preview_listings; drop table if exists demo_messages; drop table if exists demo_favorites; drop table if exists preview_samples; delete from catalog_version",
    );
    await tx.query(sampleSQL, [JSON.stringify(seeds), areas]);
    await tx.exec(
      (await readFile("db/005.sql", "utf8")).split("grant select")[0],
    );
    await tx.exec(await sellerSchema());
    const totals = await tx.query<{ n: number; featured: number }>(
      "select count(*)::int n,count(*) filter(where sponsored)::int featured from preview_samples",
    );
    if (totals.rows[0].n !== seeds.length * 1000)
      throw Error("Incomplete preview catalog");
    console.log(totals.rows[0]);
    await tx.query("insert into catalog_version values($1)", [key]);
  });
}
