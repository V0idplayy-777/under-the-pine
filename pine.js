import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// midnight dec 25 NZ time. change if ur friends live elsewhere
const OPENS = Date.UTC(2026, 11, 24, 11);

const byKey = (ctx, key) => ctx.db.query("trees").withIndex("key", q => q.eq("key", key)).first();
const byCode = (ctx, code) => ctx.db.query("trees").withIndex("code", q => q.eq("code", code)).first();
const clean = (s, max) => { s = s.trim().slice(0, max); if (!s) throw new Error("fill everything in"); return s; };
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : "#888888";

async function plant(ctx, key, name, style, bg) {
  if (key.length < 16) throw new Error("bad key");
  let code;
  do code = Math.random().toString(36).slice(2, 8); while (await byCode(ctx, code));
  await ctx.db.insert("trees", { key, code, name: clean(name, 30), style, bg: hex(bg) });
  return code;
}

export const create = mutation({
  args: { key: v.string(), name: v.string(), style: v.number(), bg: v.string() },
  handler: async (ctx, a) => {
    const t = await byKey(ctx, a.key);
    if (!t) return plant(ctx, a.key, a.name, a.style, a.bg);
    // already got one, just restyle it
    await ctx.db.patch(t._id, { name: clean(a.name, 30), style: a.style, bg: hex(a.bg) });
    return t.code;
  },
});

export const give = mutation({
  args: { key: v.string(), code: v.string(), from: v.string(), msg: v.string(), present: v.number(), color: v.string() },
  handler: async (ctx, a) => {
    const t = await byCode(ctx, a.code);
    if (!t) throw new Error("no tree with that code");
    const from = clean(a.from, 30);
    // nice try
    if (t.key === a.key || from.toLowerCase() === t.name.toLowerCase()) throw new Error("you can't gift yourself lol");
    if (!(await byKey(ctx, a.key))) await plant(ctx, a.key, from, 0, "#24364b"); // givers get a tree too
    await ctx.db.insert("gifts", { tree: t._id, sender: a.key, from, msg: clean(a.msg, 2000), present: a.present, color: hex(a.color) });
  },
});

// bump is only there so the client can force a rerun after unlock time
export const look = query({
  args: { key: v.string(), code: v.string(), bump: v.number() },
  handler: async (ctx, { key, code }) => {
    const t = await byCode(ctx, code);
    if (!t) return null;
    const owner = t.key === key, open = Date.now() >= OPENS;
    const rows = await ctx.db.query("gifts").withIndex("tree", q => q.eq("tree", t._id)).take(100);
    return {
      name: t.name, style: t.style, bg: t.bg, owner, open,
      gifts: rows.map(g => {
        const sent = g.sender === key;
        // server side, so devtools won't help you
        return {
          present: g.present, color: g.color,
          from: owner || sent ? g.from : null,
          msg: sent || (owner && open) ? g.msg : null,
        };
      }),
    };
  },
});

export const me = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const t = await byKey(ctx, key);
    const sent = await ctx.db.query("gifts").withIndex("sender", q => q.eq("sender", key)).take(100);
    return {
      tree: t && { code: t.code, name: t.name, style: t.style, bg: t.bg },
      sent: await Promise.all(sent.map(async g => {
        const to = await ctx.db.get(g.tree);
        return { to: to.name, code: to.code, msg: g.msg };
      })),
    };
  },
});
