/* The post between friends (v9.80 · 1.37.0). The same file in both apps. A letter (friendbook.js) has to reach a phone whose app is shut, and there is no server of
   ours: it is left at free public relays (Nostr, an open standard made for it: anyone may leave a signed note and fetch it again, from a web page too), at five of them at once,
   and the friend's app picks it up when it is next opened, or within the second when it is open now. Each relay keeps only the newest letter from me to him, so nothing piles up.
   A letter is sealed for him alone (ECDH on secp256k1, AES-GCM): a relay sees who writes to whom and when, never a name or a move, and nobody but him can write one in his name.
   Each app has a key pair; the friend code is made from the public key, so a code can't be claimed by another. ntfy.sh, which carried his dad's games until then, takes nothing
   from web pages any more since 16 December 2026. */
import { schnorr, getSharedSecret } from "./secp.min.js";
import { BOOK, letter } from "./friendbook.js";
export const POST = {
  roads: ["wss://relay.ditto.pub", "wss://relay.primal.net", "wss://nos.lol", "wss://relay.coinos.io", "wss://relay.damus.io"],      // tried on 2 Jan 2027 with letters of this kind from new keys: taken and handed on within 80 to 300 ms (coinos passes on no "here" notes, damus turned the test's address away). The quickest first: the phone's own watch holds the first two that answer (friendwatch.py; config.py FRIEND_RELAYS is this list)
  letter: 30078, here: 20078,                                          // NIP-78: an app's own data, only the newest kept · a note handed on and not kept
  card: "ilc-card", codeTag: "ilc-code-", wasTag: "ilc-was-", letterTag: "ilc-", parcelTag: "ilc-parcel-", places: 8, parcelBytes: 36000,      // so many parcels may lie there at once, of so many bytes at most (a relay takes 64 KB, and sealing makes it a third longer)
  hereMs: 25000, hereLastsMs: 65000, againMs: 2000, againMostMs: 60000, tookMs: 9000, findMs: 7000, writeMs: 40, fillMs: 6000, freshS: 20,
  overrideKey: "il-post",                                              // tests only: the stand-in relay's addresses
};
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join(""), unhex = (s) => Uint8Array.from(s.match(/../g) || [], (x) => parseInt(x, 16));
const b64 = (b) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sha = async (text) => new Uint8Array(await crypto.subtle.digest("SHA-256", typeof text === "string" ? enc.encode(text) : text));
const tag = (e, k) => (e.tags.find((t) => t[0] === k) || [])[1] || "";

export function newKey() { const secret = crypto.getRandomValues(new Uint8Array(32)); return { secret: hex(secret), pub: hex(schnorr.getPublicKey(secret)) }; }
export async function codeOf(pub) {
  let n = 0n, s = ""; for (const x of (await sha("ironledger-friend:" + pub)).slice(0, 16)) n = n * 256n + BigInt(x);
  const size = BigInt(BOOK.alphabet.length); for (let i = 0; i < BOOK.codeLength; i++) { s += BOOK.alphabet[Number(n % size)]; n /= size; } return s;
}
/* a key only the two of us can work out */
const shared = new Map();
function keyWith(book, pub) {
  const k = book.key.pub + pub; if (!shared.has(k)) shared.set(k, (async () => {
    const x = getSharedSecret(unhex(book.key.secret), unhex("02" + pub)).slice(1, 33), base = await crypto.subtle.importKey("raw", x, "HKDF", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode("ironledger-friends"), info: new Uint8Array() }, base, 256);
    return { box: hex(new Uint8Array(bits)), key: await crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["encrypt", "decrypt"]) };
  })());
  return shared.get(k).then(({ box, key }) => { const f = book.friends[pub]; if (f && f.box !== box) f.box = box; return key; });      // (kept in the book: what reads the letters while the page is shut has no curve to work it out with, friendwatch.py)
}
export async function seal(book, pub, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(book.key.pub + pub) }, await keyWith(book, pub), enc.encode(JSON.stringify(obj))); return b64(iv) + "." + b64(new Uint8Array(c));
}
export async function unseal(book, from, to, text) {                 // null: not for me, or not from him
  const other = from === book.key.pub ? to : from; if (!/^[0-9a-f]{64}$/.test(other)) return null;
  try { const [iv, c] = text.split(".").map(unb64); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: enc.encode(from + to) }, await keyWith(book, other), c))); } catch { return null; }
}
async function note(book, kind, tags, content, at) {
  const e = { pubkey: book.key.pub, created_at: at, kind, tags, content }; e.id = hex(await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))); e.sig = hex(await schnorr.signAsync(unhex(e.id), unhex(book.key.secret))); return e;
}

/* one relay */
class Road {
  constructor(url, post) { Object.assign(this, { url, post, ws: null, open: false, wait: POST.againMs, sent: new Map(), finds: new Map(), have: new Map(), took: null, said: "", filled: false }); }
  start() {
    clearTimeout(this.t); if (this.ws || this.post.resting) return; let ws; try { ws = this.ws = new WebSocket(this.url); } catch { this.ws = null; this.later(); return; }
    ws.onopen = () => { if (this.ws !== ws) return; this.open = true; this.filled = false; this.have.clear(); const me = this.post.book.key.pub;
      this.say(["REQ", "in", { kinds: [POST.letter], "#p": [me], limit: 200 }]); this.say(["REQ", "mine", { kinds: [POST.letter], authors: [me] }]); this.say(["REQ", "here", { kinds: [POST.here], "#p": [me], since: Math.floor(Date.now() / 1000) - 60 }]);
      setTimeout(() => { if (this.ws === ws) this.fill(); }, POST.fillMs); if (this.post.parcels) this.say(["REQ", "parcels", { kinds: [POST.letter], "#t": [this.post.parcels] }]); for (const f of this.finds.values()) this.say(f.req); this.post.told(); };
    ws.onmessage = (m) => { if (this.ws !== ws) return; let d; try { d = JSON.parse(m.data); } catch { return; } if (Array.isArray(d)) this.heard(d); };
    ws.onclose = ws.onerror = () => { if (this.ws !== ws) return; this.ws = null; this.open = false; for (const done of this.sent.values()) done(false); this.sent.clear(); try { ws.close(); } catch { /* shut */ } this.post.told(); this.later(); };
  }
  later() { clearTimeout(this.t); if (this.post.resting) return; this.t = setTimeout(() => this.start(), this.wait); this.wait = Math.min(this.wait * 2, POST.againMostMs); }
  stop() { clearTimeout(this.t); const ws = this.ws; this.ws = null; this.open = false; for (const done of this.sent.values()) done(false); this.sent.clear(); if (ws) try { ws.close(); } catch { /* shut */ } }
  say(x) { try { if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(x)); return true; } } catch { /* shut meanwhile */ } return false; }
  heard([kind, a, b, c]) {
    if (kind === "EVENT" && b && typeof b === "object" && Array.isArray(b.tags)) {
      this.wait = POST.againMs; if (a === "in") this.post.letterCame(b); else if (a === "parcels") this.post.parcelCame(b); else if (a === "here") this.post.hereCame(b); else if (a === "mine") { this.have.set(tag(b, "d"), Math.max(this.have.get(tag(b, "d")) || 0, b.created_at)); this.post.ownCame(b); } else if (this.finds.has(a)) this.finds.get(a).got(b);
    } else if (kind === "EOSE") { if (a === "mine") this.fill(); else if (this.finds.has(a)) this.finds.get(a).end(); }
    else if (kind === "OK") { const done = this.sent.get(a); if (done) { this.sent.delete(a); if (!b) this.said = String(c || "refused").slice(0, 120); done(!!b); } }
    else if (kind === "CLOSED") { this.said = String(b || "").slice(0, 120); if (this.finds.has(a)) this.finds.get(a).end(); } else if (kind === "NOTICE") this.said = String(a || "").slice(0, 120);
  }
  /* what I have written and this one hasn't got (it was away, or has thrown it out) */
  fill() { if (this.filled) return; this.filled = true; for (const e of this.post.written()) if ((this.have.get(tag(e, "d")) || 0) < e.created_at) this.put(e).then(() => this.post.told()); }
  put(e) {
    return new Promise((ok) => { if (!this.open) return ok(false); const t = setTimeout(() => { this.sent.delete(e.id); ok(false); }, POST.tookMs);
      this.sent.set(e.id, (v) => { clearTimeout(t); if (e.kind !== POST.here) { this.took = v; if (v) { this.have.set(tag(e, "d"), e.created_at); this.said = ""; this.post.arrived(e); } } ok(v); }); if (!this.say(["EVENT", e])) { clearTimeout(t); this.sent.delete(e.id); ok(false); } });
  }
}

export class Post {
  /* onLetter(pub, code, what it says) · onOwn(the friend's pub, what my letter said) · onState(): something about the roads or a friend's being here has changed */
  constructor({ book, onLetter, onOwn, onState }) {
    let roads = POST.roads; try { roads = JSON.parse(localStorage.getItem(POST.overrideKey) || "null") || roads; } catch { /* none */ }
    Object.assign(this, { book, onLetter, onOwn, onState, resting: true, last: new Map(), line: Promise.resolve(), due: new Map(), finding: 0 }); this.roads = roads.map((u) => new Road(u, this));
  }
  wake() { if (!this.resting) return; this.resting = false; for (const r of this.roads) { r.wait = POST.againMs; r.start(); } this.here(true); this.beat = setInterval(() => this.here(true), POST.hereMs); }
  async rest() { if (this.resting) return; clearInterval(this.beat); await this.here(false); this.resting = true; for (const r of this.roads) r.stop(); this.told(); }
  told() { clearTimeout(this.tt); this.tt = setTimeout(() => this.onState && this.onState(), 50); }
  state() { return this.roads.map((r) => ({ road: r.url.replace(/^wss?:\/\//, ""), open: r.open, took: r.took, said: r.said })); }
  open() { return this.roads.filter((r) => r.open).length; }
  async all(e) { const r = await Promise.all(this.roads.filter((x) => x.open).map((x) => x.put(e))); this.told(); return r.filter(Boolean).length; }
  arrived(e) { const f = this.book.friends[tag(e, "p")]; if (f && f.wrote && f.wrote.id === e.id) { f.gone = (f.gone || 0) + 1; this.told(); } }      // how many roads have my newest letter to him
  written() { const out = Object.values(this.book.friends).map((f) => f.wrote).filter(Boolean); if (this.book.card) out.push(this.book.card); return out; }
  at(e) { return this.newest = Math.max(Math.floor(Date.now() / 1000), e ? e.created_at + 1 : 0, this.newest || 0); }      // (a second holds one letter: quick moves push the stamp ahead of the time, and "off" a moment later mustn't look older than they are)
  /* my letter to a friend, written anew from the book. Several changes in a row are one letter. → how many roads took it */
  write(f) {
    const k = f.pub; if (!k) return Promise.resolve(0); if (this.due.has(k)) return this.due.get(k);
    const p = new Promise((ok) => setTimeout(ok, POST.writeMs)).then(async () => { this.due.delete(k); const e = await note(this.book, POST.letter, [["d", POST.letterTag + f.code], ["p", f.pub]], await seal(this.book, f.pub, letter(this.book, f, this.extra ? this.extra(f) : {})), this.at(f.wrote)); f.wrote = e; f.gone = 0; if (this.onState) this.onState("wrote"); return this.all(e); });
    this.due.set(k, p); return p;
  }
  /* where I can be found: by my code, and by the name my app had before the list (only as a fingerprint) */
  async card() {
    const was = this.book.old ? [["t", POST.wasTag + hex(await sha("ironledger-was:" + this.book.old)).slice(0, 32)]] : [], tags = [["d", POST.card], ["t", POST.codeTag + this.book.code], ...was];
    if (this.book.card && JSON.stringify(this.book.card.tags) === JSON.stringify(tags)) return 0; this.book.card = await note(this.book, POST.letter, tags, "", this.at(this.book.card)); if (this.onState) this.onState("wrote"); return this.all(this.book.card);
  }
  /* asks every road for cards with this tag → the keys on them: the one that is right (good) as soon as it is there, else all, once the roads have said what they have */
  async look(t, good = null) {
    const name = "find" + ++this.finding, got = new Set(), req = ["REQ", name, { kinds: [POST.letter], "#t": [t], limit: 8 }]; let left = this.roads.length, all; const over = new Promise((ok) => { all = ok; setTimeout(ok, POST.findMs); });
    for (const r of this.roads) { let ended = false; r.finds.set(name, { req, got: (e) => { if (e.kind === POST.letter && /^[0-9a-f]{64}$/.test(e.pubkey) && e.tags.some((x) => x[0] === "t" && x[1] === t)) { got.add(e.pubkey); if (good) good(e.pubkey).then((y) => { if (y) all(); }); } }, end: () => { if (!ended) { ended = true; if (!--left) all(); } } }); if (r.open) r.say(req); }
    await over; for (const r of this.roads) { r.finds.delete(name); r.say(["CLOSE", name]); } got.delete(this.book.key.pub); return [...got];
  }
  async find(code) { const right = async (pub) => await codeOf(pub) === code; for (const pub of await this.look(POST.codeTag + code, right)) if (await right(pub)) return pub; return null; }
  async findWas(id) { const pubs = await this.look(POST.wasTag + hex(await sha("ironledger-was:" + id)).slice(0, 32)); return pubs.length === 1 ? pubs[0] : null; }      // two that say they are him: neither is believed
  /* Something bigger for one friend: his dad's finished games and problem reports, for his son's app. Numbered, sealed like a letter, and left where only he looks (listen), in one of
     so many places; his letter says which numbers he has. what: null = the place is empty again. → how many roads took it */
  async parcel(f, place, what) { const d = POST.parcelTag + place + "-" + f.code, e = await note(this.book, POST.letter, [["d", d], ["t", await parcelFor(f.pub)]], what ? await seal(this.book, f.pub, what) : "", this.at(this.last.get(d))); this.last.set(d, e); return this.all(e); }
  async listen(onParcel) { this.onParcel = onParcel; this.parcels = await parcelFor(this.book.key.pub); for (const r of this.roads) if (r.open) r.say(["REQ", "parcels", { kinds: [POST.letter], "#t": [this.parcels] }]); }
  parcelCame(e) {
    const f = this.book.friends[e.pubkey], k = "parcel" + e.pubkey + tag(e, "d"); if (!f || f.me !== "yes" || e.kind !== POST.letter || (this.last.get(k) || 0) >= e.created_at) return; this.last.set(k, e.created_at); if (!e.content) return;
    this.line = this.line.then(async () => { const what = await unseal(this.book, e.pubkey, this.book.key.pub, e.content); if (what && Number.isInteger(what.no)) await this.onParcel(e.pubkey, what); }).catch((x) => console.error("a parcel:", x));
  }
  /* "I am here" to my friends while the app is on the screen; "off" as it goes */
  async here(on) {
    const to = Object.values(this.book.friends).filter((f) => f.pub && f.me === "yes" && f.they === "yes").slice(0, 20); if (!to.length || this.resting || !this.open()) return;
    const e = await note(this.book, POST.here, to.map((f) => ["p", f.pub]), on ? "here" : "off", this.at(null)); for (const r of this.roads) if (r.open) r.say(["EVENT", e]);
  }
  hereCame(e) { if (e.kind === POST.here) this.saw(e.pubkey, e.created_at, e.content !== "off"); }
  saw(pub, at, on) { const f = this.book.friends[pub]; if (!f || (this.last.get("here" + pub) || 0) > at) return; const first = !isHere(f); this.last.set("here" + pub, at); f.here = on ? Date.now() : -Date.now(); if (first && on) this.here(true); this.told(); }      // he has just come: he is told that I am here as well
  async letterCame(e) {
    if (e.kind !== POST.letter || tag(e, "p") !== this.book.key.pub || e.pubkey === this.book.key.pub || typeof e.content !== "string") return; const k = "in" + e.pubkey + tag(e, "d"); if ((this.last.get(k) || 0) >= e.created_at) return; this.last.set(k, e.created_at);
    this.line = this.line.then(async () => { const text = await unseal(this.book, e.pubkey, this.book.key.pub, e.content); if (!text) return; await this.onLetter(e.pubkey, await codeOf(e.pubkey), text); if (Date.now() / 1000 - e.created_at < POST.freshS) this.saw(e.pubkey, e.created_at, true); }).catch((x) => console.error("a letter:", x));
  }
  async ownCame(e) {
    const to = tag(e, "p"), f = this.book.friends[to]; if (!f || e.pubkey !== this.book.key.pub || (f.wrote && f.wrote.created_at >= e.created_at)) return;
    this.line = this.line.then(async () => { const text = await unseal(this.book, e.pubkey, to, e.content); if (text && (!f.wrote || f.wrote.created_at < e.created_at)) { f.wrote = e; await this.onOwn(to, text); } }).catch((x) => console.error("my letter:", x));
  }
}
const parcelFor = async (pub) => POST.parcelTag + hex(await sha("ironledger-parcel:" + pub)).slice(0, 32);
export const isHere = (f) => f.here > 0 && Date.now() - f.here < POST.hereLastsMs;
