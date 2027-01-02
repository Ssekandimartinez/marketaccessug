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
  await pg.exec(
    "create table if not exists local_migrations(version int primary key)",
  );
  if (
    !(await pg.query("select 1 from local_migrations where version=2")).rows
      .length
  ) {
    const migration = await readFile("db/002.sql", "utf8");
    await pg.exec(
      "begin;" + migration + "insert into local_migrations values(2);commit;",
    );
  }
  if (!(await pg.query("select 1 from local_migrations where version=3")).rows.length) {
    const migration = await readFile("db/003.sql", "utf8");
    await pg.exec("begin;" + migration + "insert into local_migrations values(3);commit;");
  }
  for (const version of [8, 9, 10, 11, 12, 13, 15]) {
    if ((await pg.query("select 1 from local_migrations where version=$1", [version])).rows.length) continue;
    const migration = (await readFile(`db/${String(version).padStart(3, "0")}.sql`, "utf8")).split("grant select")[0];
    await pg.exec(`begin;${migration}insert into local_migrations values(${version});commit;`);
  }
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
