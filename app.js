import { URL_ } from "./config.js";
import { draw } from "./scene.js";

const { ConvexClient, anyApi } = window.convex;
const db = new ConvexClient(URL_), api = anyApi.pine;
const $ = s => document.querySelector(s);
const data = f => Object.fromEntries(new FormData(f));

// ur identity. lose this = lose ur stuff
let key = localStorage.pineKey;
if (!key || key.length < 16) key = localStorage.pineKey = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");

let code = location.hash.slice(1), me, unsub;

function open(g) {
  const who = g.from ? "from " + g.from : "someone's present";
  $("#body").textContent = "";
  const h = document.createElement("h2"), d = document.createElement("div");
  h.textContent = who;
  // no imgs, ppl could use them to track who opened it
  if (g.msg) d.innerHTML = DOMPurify.sanitize(marked.parse(g.msg), { FORBID_TAGS: ["img", "style", "form", "input"], FORBID_ATTR: ["style"] });
  else d.textContent = "still wrapped. hands off.";
  $("#body").append(h, d);
  $("#card").showModal();
}

function show(t) {
  $("#give").hidden = !t || t.owner;
  const gifts = t?.gifts ?? [];
  if (t) {
    $("#title").textContent = t.name + "'s tree";
    $("#sub").textContent = t.owner ? `your friend code: ${code}` : `${gifts.length} under there so far`;
    document.body.style.background = t.bg;
  } else if (code) $("#sub").textContent = "no tree with that code :(";
  $("#gifts").replaceChildren(...gifts.map(g => {
    const b = document.createElement("button");
    b.textContent = "🎁 " + (g.from ?? "?");
    b.onclick = () => open(g);
    return b;
  }));
  draw(t?.style ?? 0, gifts, i => open(gifts[i]));
}

function watch() {
  unsub?.();
  unsub = db.onUpdate(api.look, { key, code, bump: Math.floor(Date.now() / 60000) }, show);
}
setInterval(watch, 60000);

db.onUpdate(api.me, { key }, m => {
  me = m;
  $("#codes").textContent = `secret key (save this! don't share it): ${key}` + (m.tree ? ` | friend code (share this): ${m.tree.code}` : "");
  if (m.tree) for (const k of ["name", "style", "bg"]) $("#plant").elements[k].value = m.tree[k];
  $("#sent").replaceChildren(...m.sent.map(s => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.textContent = "you sent " + s.to + " a present";
    b.onclick = () => open({ from: "you", msg: s.msg });
    li.append(b);
    return li;
  }));
  if (!code && m.tree) { code = m.tree.code; location.hash = code; }
});

const oops = e => alert(e.message.split("Error: ").pop().split("\n")[0]);
const on = (sel, fn) => $(sel).onsubmit = async e => {
  e.preventDefault();
  const btn = e.target.querySelector("button");
  btn.disabled = true; // double click spam
  try { await fn(data(e.target), e.target); } catch (err) { oops(err); }
  btn.disabled = false;
};

on("#join", f => { location.hash = f.code.trim().toLowerCase(); });
on("#plant", async f => {
  code = await db.mutation(api.create, { key, name: f.name, style: +f.style, bg: f.bg });
  location.hash = code; watch();
});
on("#give", async (f, form) => {
  await db.mutation(api.give, { key, code, from: f.from, msg: f.msg, present: +f.present, color: f.color });
  form.reset();
  $("#mine").open = true;
  alert("sent! save the secret key below so you can get back to your stuff");
});
on("#restore", f => { localStorage.pineKey = f.key.trim(); location.reload(); });

window.onhashchange = () => { code = location.hash.slice(1); watch(); };
watch();
