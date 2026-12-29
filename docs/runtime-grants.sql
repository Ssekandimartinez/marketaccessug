grant select on all tables in schema public to market_runtime;
grant insert on users,tokens,limits,categories,ads,media,media_files,favorites,events,reports,messages,audit,notices,listing_messages to market_runtime;
grant update on users,limits,categories,settings,ads,media,reports,messages to market_runtime;
grant update(read_at) on listing_messages to market_runtime;
grant delete on tokens,favorites to market_runtime;
grant usage on all sequences in schema public to market_runtime;
