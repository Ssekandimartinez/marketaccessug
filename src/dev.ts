import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { local } from "./local";
import app from "./worker";
const { bindings, pg } = await local();
if (process.argv[2]) {
  const result = await pg.query(
    "update users set role='super' where login=$1 returning id",
    [process.argv[2]],
  );
  console.log("Accounts elevated", result.rows.length);
  await pg.close();
} else {
  const server = new Hono()
    .use(
      "*",
      serveStatic({
        root: "./public",
        onFound: (_, c) => c.header("X-Content-Type-Options", "nosniff"),
      }),
    )
    .all("*", (c) => app.fetch(c.req.raw, bindings));
  serve({ fetch: server.fetch, hostname: "127.0.0.1", port: 4173 }, () =>
    console.log("http://127.0.0.1:4173"),
  );
}
