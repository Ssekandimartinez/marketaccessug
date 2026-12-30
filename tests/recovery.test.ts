import test from "node:test";
import assert from "node:assert/strict";
import { local } from "../src/local";
import { action } from "../src/actions";
import { digest, type C } from "../src/core";
import { recoverySender } from "../src/recovery";

test("Gmail sends one reset link to one mailbox and never handles phone numbers", async () => {
  const env = { DATABASE_URL: "", MEDIA: {} as C["env"]["MEDIA"],
    GMAIL_USER: "sender@gmail.com", GMAIL_APP_PASSWORD: "aaaa bbbb cccc dddd" };
  const calls: string[][] = [];
  const smtp = async (...args: string[]) => { calls.push(args); };
  const link = "https://example.org/reset#example";
  await recoverySender(env, "buyer@example.org", smtp)(link);
  await recoverySender(env, "other,buyer@example.org", smtp)(link);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].slice(0,3), [env.GMAIL_USER, "aaaabbbbccccdddd", "buyer@example.org"]);
  assert.ok(calls[0][4].includes(link));
  assert.throws(() => recoverySender(env, "256700000000"), /Phone recovery/);
});

test("recovery sends one private email only to an eligible account", async (t) => {
  const { pg, bindings } = await local(".work/recovery-test");
  t.after(() => pg.close());
  const env = { ...bindings, LOCAL: undefined, RESEND_API_KEY: "test", RECOVERY_FROM: "reset@example.org" };
  const login = "buyer@example.org";
  const url = new URL("https://example.org/api/forgot");
  const jobs: Promise<void>[] = [];
  const request = (value: string) => action({
    url, q: bindings.LOCAL,
    c: {
      env, req: { formData: async () => new URLSearchParams({ login: value }) },
      executionCtx: { waitUntil: (job: Promise<void>) => jobs.push(job) },
    } as unknown as C,
  }, "forgot");
  const send = t.mock.method(globalThis, "fetch", async () => new Response("{}"));
  await pg.query("insert into users(login,hash,name,kind) values($1,'disabled','Test','Individual')",[login]);
  assert.equal(await request("unknown@example.org"), "/forgot?sent=1");
  assert.equal(jobs.length, 0);
  assert.equal(await request(login), "/forgot?sent=1");
  assert.equal(await request(login), "/forgot?sent=1");
  await Promise.all(jobs);
  assert.equal(send.mock.callCount(), 1);
  const [endpoint, init] = send.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.equal(endpoint, "https://api.resend.com/emails");
  assert.equal(init.redirect, "error");
  const body = JSON.parse(String(init.body));
  assert.deepEqual(body.to, [login]);
  const token = body.text.match(/https:\/\/example\.org\/reset#(\S+)/)?.[1];
  assert.ok(token);
  assert.equal((await pg.query("select owner from tokens where key=$1 and purpose='reset' and expires>now()", [await digest(token)])).rows.length, 1);
  assert.equal((await pg.query("select * from notices")).rows.length, 1);
  const failed = "failed@example.org";
  await pg.query("insert into users(login,hash,name,kind) values($1,'disabled','Test','Individual')",[failed]);
  send.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  assert.equal(await request(failed), "/forgot?sent=1");
  await Promise.all(jobs);
  assert.equal((await pg.query("select * from tokens")).rows.length, 1);
  assert.equal((await pg.query("select * from notices")).rows.length, 1);
  await request(failed);
  await Promise.all(jobs);
  assert.equal((await pg.query("select * from notices")).rows.length, 2);
  assert.throws(() => recoverySender(env, "256700000000"), /Phone recovery/);
  assert.throws(() => recoverySender({...env, RESEND_API_KEY: undefined}, login), /Email recovery/);
});
