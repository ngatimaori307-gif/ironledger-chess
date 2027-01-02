"""v9.80 — a stand-in for the free relays the friends' letters go over (app/friendpost.js; the real ones aren't asked by a check). Standard library only.
   python3 tools/fake_post.py 8771        ws://127.0.0.1:8771/a, /b, /c … : each path is a relay of its own with its own letters
   http://127.0.0.1:8771/ctl?road=a&refuse=1|refuse=0|drop=1|shut=1|shut=0|forget=1     it refuses letters, drops its callers, doesn't answer, has lost what it kept
   http://127.0.0.1:8771/kept?road=a      what it keeps, as JSON
   As NIP-01 has it: of kinds 30000–39999 the newest for a writer and a "d" is kept, kinds 20000–29999 are handed on and not kept."""
import asyncio, base64, hashlib, json, struct, sys, urllib.parse
GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

class Relay:
    def __init__(self): self.kept, self.callers, self.refuse, self.shut, self.took = {}, {}, False, False, 0
    def take(self, e):
        k = e["kind"]
        if 20000 <= k < 30000: return True
        d = next((t[1] for t in e["tags"] if t[0] == "d" and len(t) > 1), ""); key = (e["pubkey"], k, d) if 30000 <= k < 40000 else e["id"]; old = self.kept.get(key)
        if old and (old["created_at"], old["id"]) >= (e["created_at"], e["id"]): return False
        self.kept[key] = e; self.took += 1; return True
def fits(e, f):
    if "kinds" in f and e["kind"] not in f["kinds"]: return False
    if "authors" in f and e["pubkey"] not in f["authors"]: return False
    if e["created_at"] < f.get("since", 0): return False
    return all(any(t[0] == k[1:] and len(t) > 1 and t[1] in v for t in e["tags"]) for k, v in f.items() if k.startswith("#"))
def frame(text):
    b = text.encode(); n = len(b); return bytes([0x81]) + (bytes([n]) if n < 126 else bytes([126]) + struct.pack(">H", n) if n < 65536 else bytes([127]) + struct.pack(">Q", n)) + b
async def read(r):
    """One whole message, or None when the caller has gone."""
    out = b""
    while True:
        h = await r.readexactly(2); n = h[1] & 127
        if n == 126: n = struct.unpack(">H", await r.readexactly(2))[0]
        elif n == 127: n = struct.unpack(">Q", await r.readexactly(8))[0]
        mask = await r.readexactly(4) if h[1] & 128 else b"\0\0\0\0"; data = bytes(c ^ mask[i % 4] for i, c in enumerate(await r.readexactly(n))); op = h[0] & 15
        if op == 8: return None
        if op in (9, 10): continue
        out += data
        if h[0] & 128: return out.decode("utf-8", "replace")

RELAYS = {}
def relay(name): return RELAYS.setdefault(name, Relay())
def control(path, q):
    r = relay(q.get("road", "a"))
    if path == "/kept": return list(r.kept.values())
    for k in ("refuse", "shut"):
        if k in q: setattr(r, k, q[k] == "1")
    if q.get("forget"): r.kept.clear()
    if q.get("drop") or r.shut:
        for w in list(r.callers): w.close()
    return {"kept": len(r.kept), "callers": len(r.callers), "took": r.took}
async def serve(rd, wr):
    try:
        head = (await rd.readuntil(b"\r\n\r\n")).decode("latin-1"); line, *rest = head.split("\r\n"); target = line.split(" ")[1]; u = urllib.parse.urlsplit(target); h = {k.strip().lower(): v.strip() for k, _, v in (x.partition(":") for x in rest if x)}
        if "websocket" not in h.get("upgrade", "").lower():
            body = json.dumps(control(u.path, dict(urllib.parse.parse_qsl(u.query)))).encode(); wr.write(b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\nContent-Length: " + str(len(body)).encode() + b"\r\n\r\n" + body); await wr.drain(); return
        me = relay(u.path.strip("/") or "a")
        if me.shut: return
        wr.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + base64.b64encode(hashlib.sha1((h["sec-websocket-key"] + GUID).encode()).digest()).decode() + "\r\n\r\n").encode())
        subs = me.callers[wr] = {}
        def say(x, to=wr): to.write(frame(json.dumps(x, ensure_ascii=False)))
        while (text := await read(rd)) is not None:
            m = json.loads(text)
            if m[0] == "REQ":
                subs[m[1]] = m[2:]
                for e in sorted((e for e in me.kept.values() if any(fits(e, f) for f in m[2:])), key=lambda e: -e["created_at"]): say(["EVENT", m[1], e])
                say(["EOSE", m[1]])
            elif m[0] == "CLOSE": subs.pop(m[1], None)
            elif m[0] == "EVENT":
                e = m[1]; right = hashlib.sha256(json.dumps([0, e["pubkey"], e["created_at"], e["kind"], e["tags"], e["content"]], separators=(",", ":"), ensure_ascii=False).encode()).hexdigest() == e["id"] and len(e.get("sig", "")) == 128
                if me.refuse or not right: say(["OK", e["id"], False, "blocked: not here" if right else "invalid: bad id"]); continue
                new = me.take(e); say(["OK", e["id"], True, "" if new else "duplicate: have a newer one"])
                if new:
                    for w, ss in list(me.callers.items()):
                        for name, fs in ss.items():
                            if any(fits(e, f) for f in fs): say(["EVENT", name, e], w)
            await wr.drain()
    except (asyncio.IncompleteReadError, ConnectionError, KeyError, ValueError, IndexError): pass
    finally:
        for r in RELAYS.values(): r.callers.pop(wr, None)
        wr.close()
async def main(port):
    s = await asyncio.start_server(serve, "127.0.0.1", port); print("the stand-in post is open on", port, flush=True)
    async with s: await s.serve_forever()
if __name__ == "__main__": asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 8771))
