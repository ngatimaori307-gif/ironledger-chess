"""Packs the great players for this site from Iron Ledger's own measuring (its greats.py and tools/greats_make.py):
  python3 tools/greats_pack.py IRONLEDGER_FOLDER WORK_FOLDER
Writes vendor/greats/<id>.json (weights and opening book, fetched when he is played), js/greats-data.js (what the hall shows of everyone) and
tools/reference/greats.json (positions with Iron Ledger's own answers, for tools/greats_check.mjs)."""
import collections, gzip, json, os, random, sys
APP, WORK = sys.argv[1:3]; SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path[:0] = [APP, os.path.join(APP, "vendor")]
import chess
import greats, legends
PLIES, MOST, REFS, LEADS = 20, 1400, 90, (30, 150)            # half-moves of the book, positions kept a player, positions in the reference, how far ahead he stands in them


def cyrb53(s):                                               # the same small hash as js/greats.js: a position's key in the book
    h1, h2, M = 0xdeadbeef, 0x41c6ce57, 0xffffffff
    for c in s.encode(): h1 = ((h1 ^ c) * 2654435761) & M; h2 = ((h2 ^ c) * 1597334677) & M
    h1 = (((h1 ^ (h1 >> 16)) * 2246822507) & M) ^ (((h2 ^ (h2 >> 13)) * 3266489909) & M); h2 = (((h2 ^ (h2 >> 16)) * 2246822507) & M) ^ (((h1 ^ (h1 >> 13)) * 3266489909) & M)
    return 4294967296 * (2097151 & h2) + h1
def digits(n):
    s = ""; a = "0123456789abcdefghijklmnopqrstuvwxyz"
    while n: n, r = divmod(n, 36); s = a[r] + s
    return s or "0"
key = lambda b: digits(cyrb53(f"{b.board_fen()} {'w' if b.turn else 'b'} {b.castling_xfen()}"))
def book(rows):
    count = collections.defaultdict(collections.Counter)
    for _, col, text in rows:
        b = chess.Board()
        try:
            for i, s in enumerate(text.split()[:PLIES]):
                mv = b.parse_san(s)
                if (i % 2 == 0) == (col == "white"): count[key(b)][mv.uci()] += 1
                b.push(mv)
        except ValueError: continue
    least = 1 if len(rows) < 400 else 2; kept = {k: {u: n for u, n in c.most_common(6) if n >= least} for k, c in count.items()}; top = sorted((k for k in kept if kept[k]), key=lambda k: -sum(kept[k].values()))[:MOST]
    return ";".join(k + ":" + " ".join(f"{u}{n}" if len(u) == 4 else f"{u},{n}" for u, n in kept[k].items()) for k in top)


def onward(b, m, rng):
    """A made-up line from m on, takes wherever it can (so material changes hands in it): only its counting is compared."""
    a, line = b.copy(stack=False), [m]; a.push(m)
    while len(line) < greats.LINE_PLIES and not a.is_game_over(): ms = list(a.legal_moves); takes = [x for x in ms if a.is_capture(x)]; line.append(rng.choice(takes or ms)); a.push(line[-1])
    return line


out = os.path.join(SITE, "vendor", "greats"); os.makedirs(out, exist_ok=True); ix = greats.index(); refs = []; rng = random.Random(33)
for g in greats.NAMES:
    with gzip.open(os.path.join(WORK, g + ".games.gz"), "rt", encoding="utf-8") as f: rows = json.load(f)
    p = greats.load(g)
    with open(os.path.join(out, g + ".json"), "w", encoding="utf-8") as f: json.dump({k: p[k] for k in ("weights", "line", "heat", "slack")} | {"book": book(rows)}, f, separators=(",", ":"))
    if len(refs) < REFS and rng.random() < .6:
        text = rng.choice(rows)[2].split(); b = chess.Board(); n = rng.randrange(18, max(19, min(70, len(text))))
        for s in text[:n]: b.push_san(s)
        ms = list(b.legal_moves); rng.shuffle(ms); lead, kept = rng.choice(LEADS), {}; lines = [(onward(b, m, rng), lead - 7 * i) for i, m in enumerate(ms[:6])]
        if len(lines) > 1:
            fs = [greats.features(b, l[0], l, lead, kept) for l, _ in lines]
            refs.append({"great": g, "fen": b.fen(), "last": b.peek().uci(), "lines": [[[m.uci() for m in l], cp] for l, cp in lines], "features": fs, "worth": [round(greats.worth(lead - cp, p["line"]) + sum(p["weights"].get(k, 0) * v for k, v in f.items()), 6) for (_, cp), f in zip(lines, fs)], "slack": p["slack"]})
b = chess.Board(); keys = []
for s in "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e6 O-O".split(): b.push_san(s); keys.append([b.fen(), key(b)])
with open(os.path.join(SITE, "tools", "reference", "greats.json"), "w", encoding="utf-8") as f: json.dump({"moves": refs, "keys": keys}, f, separators=(",", ":"))
who = {g: {"name": greats.NAMES[g][0], "own": greats.NAMES[g][1], **{k: ix[g][k] for k in ("games", "from", "to", "opens", "says", "agrees")}, **({"crown": greats.CROWNS[g]} if g in greats.CROWNS else {}), **({"quote": list(legends.quotes(g, greats.NAMES[g][0])[0][:2])} if legends.quotes(g, greats.NAMES[g][0]) else {})} for g in greats.NAMES if g in ix}
with open(os.path.join(SITE, "js", "greats-data.js"), "w", encoding="utf-8") as f:
    f.write("/* 1.33.0 — the great players, measured on their own recorded games (Iron Ledger's greats.py). Written by tools/greats_pack.py: don't edit by hand. */\nexport const ERAS = " + json.dumps([[e, n, y, [g for g in w if g in ix]] for e, n, y, w in greats.ERAS], ensure_ascii=False) + ";\nexport const GREATS = " + json.dumps(who, ensure_ascii=False, separators=(",", ":")).replace("},\"", "},\n\"") + ";\nexport const HELD = " + json.dumps(list(greats.GREAT_ELOS)) + ";\n")
print(len(who), "players", sum(os.path.getsize(os.path.join(out, n)) for n in os.listdir(out)) >> 10, "KB")
