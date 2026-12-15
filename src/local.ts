import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readFile, mkdir, writeFile, unlink } from "node:fs/promises";
import type { Query, Bucket } from "./core";
export async function local(dir = "data") {
  await mkdir(dir + "/media", { recursive: true });
  const pg = new PGlite(dir.startsWith(".work/") ? "memory://" : dir + "/db");
  if (
    !(await pg.query("select 1 from pg_tables where tablename='users'")).rows
      .length
  )
    await pg.exec(await readFile("db/001.sql", "utf8"));
  const db = drizzle(pg);
  const LOCAL: Query = async (s) => (await db.execute(s)).rows;
  const file = (key: string) => {
    if (!/^[a-f0-9-]+$/.test(key)) throw Error();
    return dir + "/media/" + key;
  };
  const MEDIA: Bucket = {
    put: (k, b) => writeFile(file(k), new Uint8Array(b)),
    get: async (k) => ({ body: new Uint8Array(await readFile(file(k))) }),
    delete: (k) => unlink(file(k)),
  };
  return { pg, bindings: { LOCAL, MEDIA, DATABASE_URL: "" } };
}
