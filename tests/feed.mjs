// Run against a disposable instance with TEST_ORIGIN set.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { summaryOptions } from "../src/config/feed.js";

const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
const password = randomUUID();
function client() {
  let cookie = "";
  return async (path, method = "GET", data) => {
    const response = await fetch(origin + "/api/" + path, {
      method, headers: { origin, cookie, "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const session = response.headers.get("set-cookie");
    if (session) cookie = session.split(";")[0];
    return { status: response.status, ...await response.json() };
  };
}
const a = client(), b = client(), reader = client();
const accounts = [];
async function draft(request, category) {
  const email = randomUUID() + "@example.invalid";
  const registered = await request("account", "POST", { action: "register", name: "Test", email, password });
  assert.equal(registered.status, 200);
  accounts.push(request);
  const created = await request("complaints", "POST", {});
  const url = "complaints/" + created.complaint.id;
  const saved = await request(url, "PATCH", { version: 0, category, answers: { description: "Private narrative", contact: "private@example.invalid" } });
  assert.equal(saved.status, 200);
  return { email, url, share: url + "/share", data: { version: saved.complaint.version, topic: summaryOptions(category)[1] } };
}
try {
  const first = await draft(a, "shopping"), second = await draft(b, "phishing");
  assert.equal((await a(first.share)).post, null);
  assert.equal((await b(first.share, "POST", first.data)).status, 404);
  assert.equal((await a(first.share, "POST", { ...first.data, topic: "private@example.invalid" })).status, 400);
  assert.equal((await a(first.share, "POST", first.data)).status, 200);
  const id = (await reader("feed?type=shopping&q=defective")).posts[0].id;
  const again = await a(first.share, "POST", first.data);
  assert.equal(again.status, 200);
  assert.equal((await b(second.share, "POST", second.data)).status, 200);
  const feed = await reader("feed");
  assert.equal(feed.status, 200);
  assert.equal(feed.posts[0].topic, second.data.topic);
  assert.equal(feed.posts[1].id, id);
  assert.deepEqual(Object.keys(feed.posts[1]).sort(), ["category", "downvotes", "id", "myVote", "sharedAt", "topic", "upvotes"]);
  assert.deepEqual((await reader("feed?q=phishing&type=shopping")).posts, []);
  assert.equal((await reader("feed?before=" + feed.posts[0].id)).posts[0].id, id);
  const vote = (request, value) => request("feed/" + id + "/vote", "PUT", { value });
  assert.equal((await vote(reader, 1)).status, 401);
  assert.equal((await vote(a, 2)).status, 400);
  assert.equal((await vote(a, 1)).upvotes, 1);
  assert.equal((await vote(a, 1)).upvotes, 1);
  assert.equal((await vote(b, -1)).downvotes, 1);
  const changed = await vote(a, -1);
  assert.equal(changed.upvotes, 0);
  assert.equal(changed.downvotes, 2);
  const postFor = async request => (await request("feed?type=shopping")).posts.find(post => post.id === id);
  assert.equal((await postFor(a)).myVote, -1);
  assert.equal((await postFor(reader)).myVote, 0);
  assert.equal((await vote(a, 0)).downvotes, 1);
  await b(first.share, "DELETE");
  assert.ok((await a(first.share)).post);
  await a(first.share, "DELETE");
  assert.equal((await reader("feed?type=shopping")).posts.some(p => p.id === id), false);
  await b(second.url, "DELETE");
  assert.equal((await reader("feed")).posts.some(p => p.id === feed.posts[0].id), false);
  const update = { category: "job", topic: "Verify a recruiter independently before sharing documents." };
  assert.equal((await reader("admin/feed", "POST", update)).status, 401);
  assert.equal((await a("admin/feed", "POST", update)).status, 403);
  if (process.env.DATABASE_URL) {
    const { PrismaClient } = await import("@prisma/client");
    const db = new PrismaClient();
    try {
      await db.user.update({ where: { email: first.email }, data: { role: "ADMIN" } });
      const published = await a("admin/feed", "POST", update);
      assert.equal(published.status, 200);
      const [post] = (await reader("feed?type=job&q=recruiter")).posts;
      assert.equal(post.id, published.id);
      assert.equal(post.source, "admin");
      assert.equal(post.topic, update.topic);
      assert.equal(Object.hasOwn(post, "adminAuthorId"), false);
      assert.equal((await reader("feed?type=shopping&q=recruiter")).posts.some(p => p.id === published.id), false);
    } finally {
      await db.$disconnect();
    }
  }
  console.log("Two-owner sharing, privacy, filtering, ordering, withdrawal and deletion passed.");
} finally {
  for (const request of accounts) await request("account", "POST", { action: "delete", password });
}
