import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { local } from "./local";
import app from "./worker";
import { seedCatalog } from "./catalog";
const catalog = process.argv[2] === "--catalog";
const sandbox = process.argv[2] === "--sandbox";
const port = Number(
  process.env.PORT ||
    (catalog
      ? 4176
      : sandbox
        ? 4174
        : process.argv[2] === "--preview"
          ? 4175
          : 4173),
);
const hostname = sandbox ? "127.0.0.2" : "127.0.0.1";
const { bindings, pg } = await local(
  catalog
    ? "data/catalog-preview"
    : process.argv[2] === "--preview"
      ? "data/preview"
      : sandbox
        ? "data/sandbox"
        : "data",
);
const useCatalog = catalog || process.argv[2] === "--preview";
if (useCatalog) await seedCatalog(pg);
if (
  !catalog &&
  !sandbox &&
  process.argv[2] &&
  process.argv[2] !== "--preview"
) {
  const result = await pg.query(
    "update users set role='super' where login=$1 returning id",
    [process.argv[2]],
  );
  console.log("Accounts elevated", result.rows.length);
  await pg.close();
} else {
  const server = new Hono()
    // Local preview photos never enter the Worker asset bundle.
    .use("/catalog/:photo", useCatalog ? serveStatic({ root: "./.work/review" }) : (_, next) => next())
    .use(
      "*",
      serveStatic({
        root: "./public",
        onFound: (_, c) => c.header("X-Content-Type-Options", "nosniff"),
      }),
    )
    .all("*", (c) => app.fetch(c.req.raw, { ...bindings, CATALOG: useCatalog }));
  serve({ fetch: server.fetch, hostname, port }, () =>
    console.log(`http://${hostname}:${port}`),
  );
}
