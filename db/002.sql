-- Extend existing categories without invalidating listing subcategories.
insert into categories(slug,name,subs,attrs,pos) values
('property','Property',array['New construction projects','Rental apartments','Houses for rent','Condominiums','Houses for sale','Land & gardens','Commercial real estate','Garages & parking spaces','Temporary & shared accommodation','Containers','Holiday & overseas properties','Moving & transport','Other properties'],'{}',-30),
('home-living','Home & Garden',array['Kitchen & Dining Room','Living room','DIY','Garden accessories & plants','Bedroom','Decoration','Lamps & Lighting','Home & Garden Services','Bathroom','Office','Home textiles','More home & garden'],'{}',-29),
('vehicles','Car, Bike & Boat',array['Cars','Bicycles & accessories','Car parts & tyres','Boats & accessories','Motorcycles & scooters','Motorcycle parts','Commercial vehicles & trailers','Repairs & services','Caravans & motorhomes','Other vehicles'],'{}',-28),
('fashion','Fashion & Beauty',array['Women''s clothing','Women''s shoes','Men''s clothing','Men''s shoes','Beauty & Health','Bags & Accessories','Watches & Jewelry','More fashion & beauty'],'{}',-27),
('jobs','Jobs',array['Part-time and side jobs','Transport, Logistics & Traffic','Construction, Crafts & Production','Gastronomy & Tourism','Social Sector & Care','Office work & administration','Distribution, Purchasing & Sales','Training','Customer Service & Call Center','Internships','More jobs'],'{}',-26),
('electronics','Electronics',array['Communication & radio','Smartphone accessories','Phones','Wearables','Wearable accessories','Smartphones','Appliances','Audio','Electronics services','Photography','Consoles','Laptops & notebooks','Computers','PC accessories & software','Tablets & readers','TVs','Video games','Other electronics'],'{}',-25),
('family','Family, Child & Baby',array['Stroller accessories','School supplies','Toys','Baby & children''s clothing','Children''s furniture','Baby equipment & care','Baby & children''s shoes','Strollers & buggies','Baby carriers & car seats','Elderly care','Babysitting & childcare','Other family, child & baby'],'{}',-24),
('pets','Pets',array['Dogs','Accessories','Horses','Cats','Birds','Livestock','Fish','Small animals','Pet care & training','Lost pets'],'{}',-23),
('leisure','Leisure, Hobbies & Neighborhood',array['Sport & Camping','Model making','Collectibles','Art & Antiques','Crafts & needlework','Leisure activities','Travel & events','Food & Drink','Artists & musicians','Flea market','Lost & found','Spirituality','Other hobbies'],'{}',-22),
('media','Music, Films & Books',array['Musical instruments','Books & magazines','Music & CDs','Film & DVD','Textbooks, school & university','Comics','Office & stationery','More music, films & books'],'{}',-21),
('tickets','Tickets & Admission Tickets',array['Concerts','Sport','Vouchers','Theatre & musicals','Comedy & cabaret','Rail & public transport','Children','Other tickets'],'{}',-20),
('services','Services',array['Home & garden','Moving & transport','Car, bike & boat','Travel & events','Electronics','Artists & musicians','Elderly care','Pet care & training','Babysitting & childcare','Other services'],'{}',-19),
('swap','Give away & swap',array['Give away','Swap','Lend'],'{}',-18),
('lessons','Lessons & Courses',array['Tutoring','Music lessons','Language courses','Computer courses','Other lessons'],'{}',-17)
on conflict(slug) do update set name=excluded.name,pos=excluded.pos,
subs=excluded.subs || array(select x from unnest(categories.subs) x where not x=any(excluded.subs));
