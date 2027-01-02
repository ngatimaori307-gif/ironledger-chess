# Iron Ledger Chess

A chess game for the phone: play the computer at the level you choose — Stockfish, or Maia-3 and Maia, which play like people — climb The Ladder, or play your friends on their
own phones, with a clock or without one. Open it at **https://ngatimaori307-gif.github.io/ironledger-chess/** and keep it
as an app: Home shows the taps for an iPhone, and one button on Android.

The sets and colours are modern Māori art, designed by the developer of Iron Ledger.

## What it's built from
- Stockfish 19 (GPL-3.0) in the browser, from Stockfish.js by Nathan Rugg — `vendor/stockfish/`, licence in `COPYING.txt`;
  source: https://github.com/official-stockfish/Stockfish and https://github.com/nmrugg/stockfish.js
- Maia (GPL-3.0) by CSSLab, University of Toronto — opponents that play like people at their rating; ten networks,
  1100–1900 and 2200, re-packed for the browser in `vendor/maia/` (tools/maia_pack.py), licence in `vendor/maia/LICENSE.txt`;
  source: https://github.com/CSSLab/maia-chess
- Maia-3 (AGPL-3.0) by CSSLab, University of Toronto — fifteen opponents, 1100–2500, from one network (maia3-5m, the model
  Iron Ledger runs), told both players' ratings. The checkpoint (https://huggingface.co/UofTCSSLab/Maia3-5M) is re-packed for the
  browser in `vendor/maia3/` (tools/maia3_pack.py, half precision, no PyTorch needed) and run by `js/maia3-net.js`, a JavaScript
  copy of the model's maths; licence in `vendor/maia3/LICENSE.txt`; source: https://github.com/CSSLab/maia3
- Boards and piece sets (Me → Board, Me → Pieces): Lichess's board pictures (AGPLv3+) and its 33 openly licensed piece sets, each
  under its own licence — `vendor/lichess/`, list in `vendor/lichess/COPYING.md` (tools/looks_pack.py); Iron Ledger's own colour boards
  and its Staunton wood set
- chess.js (BSD-2-Clause) for the rules — `vendor/chess.js`
- PeerJS (MIT) for a game by a link — `vendor/peerjs.min.js`
- noble-secp256k1 (MIT) by Paul Miller, for the keys the friends' letters are signed and sealed with — `js/secp.min.js`, licence in `js/secp.LICENSE.md`
- Fonts: Cinzel and Alegreya Sans (SIL Open Font License), from Google Fonts
- From Iron Ledger, by its developer: the flat board's pinch-zoom (`js/flatzoom.js`), the eyes-and-glasses log (`js/eyes.js`) and
  every game sent by itself to his son's Iron Ledger (`js/sendgames.js`), with the app's problem reports: sealed, with the friends'
  post (1.37.0; through ntfy.sh until 16 December 2026, which takes nothing from a web page any more), and straight across PeerJS when
  both apps are open; left again until his son's app confirms it. Profile says what has arrived. Only his son's app can read them
- From Iron Ledger too (1.37.0): Friends (v9.80). Each app has a friend code; a code or a link adds a friend, and both say yes. A challenge says its time (unlimited, or 1 to 30 minutes)
  and the colours; a game waits as long as it has to, whoever's app is shut, and the unfinished ones from before are there again. `js/friendbook.js` (what stands in the book, and how two
  phones come to the same) and `js/friendpost.js` (the letters) are the same files in both apps. A letter is sealed for the one friend it is for and left at free public relays (Nostr, an open
  standard): they see that two keys write to each other, never a name or a move. No analysis of a friend's game until it is over. `tools/friends_check.mjs`, `tools/friendpost_check.mjs`,
  `tools/friends137_taps.py`. The whole war map has the lands' names written on it in place of medallions (v9.70), and the app asks on its own plate (`js/sure.js`, v9.79)
- From Iron Ledger too (1.16.0): Black's carving made readable without lightening it, the lacquered 3D board with its inlaid line,
  the Lacquered wood board, and the 3D room (`js/room3d.js`, Me → 3D surroundings)
- From Iron Ledger too (1.19.0): the 3D room's things (`js/roomprops.js`: his ledger, a chess clock, tea or a candle, bookcases,
  curtains, a painted view) and the medallions for the cards' and tabs' signs (`js/emblems.js`, the drawings Iron Ledger's own)
- From Iron Ledger too (1.20.0): quotes beside the board (`js/quotes.js`, `js/quotes-data.js`: the legends' sourced words, Iron Ledger
  v8.46 and v8.67's reading card), Me → Quotes beside the board; the words in Source Serif 4 (SIL Open Font License), from Google Fonts
- From Iron Ledger too (1.26.0): the war map for Play the Computer (`js/warmap.js`, v8.82), and the opponents' portraits (`img/portraits/`, his son's
  own pictures, v8.77), on the map and in the game. Fetched when first shown and kept; Show as a list is the old list
- From Iron Ledger too (1.27.0): the Library's books fill their shelves with titles on their largest lines, a book is two drawings, not six;
  up close to a shelf, swipe or the arrows go along it and its plaque goes with you (`js/library3d.js`, `js/libplan.js`, v8.84)
- From Iron Ledger too (1.28.0): the war map on his son's own painted map (`img/warmap.jpg`, as in Iron Ledger v8.82–v8.85) in place of the
  drawn one; the regions, roads and banners read off that picture
- From Iron Ledger too (1.29.0): a game's end shown on the board itself (`js/gameend.js`, v8.96: Victory / Defeat / Draw over the board's
  middle with Rematch and Done, a crown or "#"/"0"/"½" on the kings, ▾ folds it to a chip); the move squares crisp (v8.97: solid dots and
  rings, an even tint on the last move, no fading edges); a game's end sounds won, lost or drawn (v9.01); the board felt (v9.04: a light
  tick on each move, castling and promotion their own, a game's end felt won / lost / drawn — Me → Vibrate, Me → A light tick on each
  move; phones that can't vibrate, such as an iPhone's Safari, simply don't)
- From Iron Ledger too (1.29.0): Train → My openings — his own repertoire, as Iron Ledger's repertoire trainer: from the games he played on
  this phone, his move in every position of the first 16 plies he has reached twice or more with that colour (the one he played most). The
  moves that led there are shown; he plays his move; FSRS brings each back when he'd start to forget it (`js/openings.js`,
  `js/screens/openings.js`, checked by `tools/repertoire_check.mjs`)
- From Iron Ledger too (1.29.0): Train → Puzzles, with his own puzzle rating (an Elo kept on the phone, start 1500, K 24): Lichess's puzzles —
  the Lichess puzzle database is public domain — fetched one at a time while online (`lichess.org/api/puzzle/next`, the daily puzzle if
  that fails); his moves checked, the replies played; a different mate in one counts; Easier / Normal / Harder (`js/screens/puzzles.js`).
  Iron Ledger's own puzzle sets come from books and stay on his son's phone
- From Iron Ledger too (1.29.0): Train → Endgames, Iron Ledger's classic ten (endtrain.py: the same positions, goals and hints — queen,
  rook, two bishops, bishop and knight mates; king and pawn both ways; Lucena; Philidor; queen against rook; the wrong bishop), Stockfish
  defending at full strength, judged as Iron Ledger judges them (`js/endgames.js`, `js/screens/endgames.js`, `tools/endgames_check.mjs`)
- From Iron Ledger too (1.29.0): Train → Analysis board, Iron Ledger's Explore: moves for both sides, Stockfish's evaluation with its depth
  and its best three (tap one to play it), Back, Turn, Start again. Fair play, as Iron Ledger: it refuses while a game against a person is on
  (`js/screens/analyse.js`)
- From Iron Ledger too (1.31.0): the opponents (v9.50). Play the Computer is the war map alone, moved like any map (drag, pinch, flick), with the opponents
  standing on it as paper pieces cut from his son's portraits, a road that turns gold as they fall and his own fighter walking it; the opponent before
  his own land at dusk with a word for you, the odds from your rating (Elo's sum) and the last six games; every opponent at once; the two of you face to
  face before the first move. The Ladder and the Hardcore ladders are towers of them, and they stand over the board, over a game's end, on Home and in
  Profile (`js/arena.js`, `js/warmap.js`, `css/arena.css`; `img/portraits/cut/` the outlines, `img/lands/` the six dusks, both made by Iron Ledger's tools
  from his son's pictures)
- From Iron Ledger too (1.31.0): one set of emblems (v9.49, v9.51): one medallion and one drawing for each sign on it, the same red, gold and size, on every card,
  tab, title, heading and setting (`js/emblems.js`, `img/emblems/`), in place of seven pictures and drawn medallions that didn't match
- From Iron Ledger too (1.31.0): clocks against the computer (v9.21, `js/gameclock.js`): from 3 minutes to 30, chosen under the map; out of time loses, unless the
  other side has nothing left to mate with; each move's clock kept in the game's text. The computer moves at once or takes its time (Me)
- From Iron Ledger too (1.31.0): the board's sound by its material (v9.18, `js/soundthemes.js`): wood, marble, glass, steel, felt, pounamu, water, with Hear it (Me);
  a commentator in the phone's own voice, off until chosen (v9.48, `js/commentator.js`): what has just happened on the board, never a hint, never against a person
- From Iron Ledger too (1.31.0): the Vault (v9.24, `js/vault.js`, Me → The Vault): sixteen rare things found by playing his own games through (a smothered mate, a mate by
  castling, a win a queen down …), each with the game it came from, three to pin on his Profile; and his sixteen pieces, what each has taken and how often it was lost. Read
  exactly as Iron Ledger's vault.py reads them: `tools/vault_check.mjs`, 129 games
- From Iron Ledger too (1.31.0): the Campaign (v9.35, `js/campaign.js`, `js/campaign-text.js`, Play → The Campaign): ten chapters through the chess of the seventies,
  each with a rival out of the opponents here (chosen once, by his rating, each at least as strong as the last), an old mentor's task he may do first (puzzles, his
  openings, an endgame, a review) and a page for the green notebook. A chapter's game won turns the page; nothing else waits for it. The rivals are the ones Iron
  Ledger's campaign.py picks (`tools/campaign_check.mjs`); what he trained and when is a short list on his phone (`js/diary.js`), in a copy he saves himself and nowhere else
- From Iron Ledger too (1.32.0): Play and Train are places of their own (v9.55, `js/rooms.js`, `css/rooms.css`, `img/rooms/`: made for Iron Ledger): a wall of shields
  between two torches, a workbench; a finger on a thing says what it is for, and under it stands what is there now. Every page wears the thing it was opened with
- The war map (1.32.0): its two round buttons say what they are (Full map, Everyone); the opponents stand in each other's gaps, so every rating can be read; the game
  he has going is carried on from there. A new game from the map, The Ladder, Hardcore or a replay's What if asks before it takes the place of one going (until now
  it was thrown away without a word). A tap on a rating chose the man standing in front of it for 30 of the 61 opponents: now each rating is its own man's
- Every drop-down (Me, Engine Duel, Blindfold, the clock under the map) is a finger high, in the look's colours and in letters an iPhone doesn't zoom in on (1.32.0);
  no page is wider than a small phone. Checks: `tools/rooms_check.mjs`, `tools/rooms132_taps.py`
- New here (1.34.0): Home and Me show how the app gets its place on the Home Screen (`js/install.js`). On an iPhone and an iPad the taps one by one, as Safari has them since iOS 26 (Share is behind the three dots); on Android one button, which asks
  the browser's own question. "Not now" puts it away on Home, Me keeps it, and opened from the Home Screen it is gone. `tools/install134_taps.py`
- From Iron Ledger too (1.33.0): the Hall of Legends (v9.58, `js/greats.js`, `js/greats-data.js`, `js/screens/legends.js`, `vendor/greats/`, Play → Hall of Legends): 127 great players in six ages as opponents, each measured on the games he
  really played (257,710 of them; PGN Mentor's collections and The Week in Chess by Mark Crowther): his own openings as often as he chose them, then his own choice among Stockfish's best moves by thirty-six habits. His plinth says where he
  stands out among them all, how he opened, his titles. At his own strength, at yours, or at any level from 800 to 2400. A likeness: a saved game calls him a simulation, and he is given no invented words. `tools/greats_pack.py` packs them from Iron Ledger's own files;
  `node tools/greats_check.mjs` weighs moves here and there and finds the same numbers. A player's file (about 25 KB) is fetched when he is first played, and kept.
  The third button over the war map opens it, in the corner across from "Full map". Every rating of the 61 was measured against every button, land by land, at twelve iPhone and iPad shapes: on two of them "Everyone" had stood on one since 1.32.0,
  and the smallest iPhone on its side had a strip of map 120 pixels high: it has the map beside the opponent now, as the others have (`tools/legends133_taps.py`).
- 1.31.0, fixed: after a look at the Ladder, Play in Hardcore or in the list of opponents started a Ladder game (the Ladder's tap handler stayed on the page);
  the quote card no longer covers the moves or the choice of a rematch's colour; that choice stays inside its card on a phone; the 3D room's lamp is drawn two or three times a second, not at
  every step (his phone's battery). Checks: `tools/arena_check.mjs`, `tools/arena131_taps.py`
- From Iron Ledger too (1.30.0): the promotion picker on the pawn's own square (`js/promote.js`, v9.08), with "Promote to a queen without asking"
  in Me (it still asks when a queen would be stalemate, and always in Train); the opponents' own words during a game (`js/bottalk.js`); brass
  leaves when he wins, and the end's discs on the 3D board too; hold a square and slide to draw an arrow (v9.10). A game with a take-back is
  kept but not rated.
- From Iron Ledger too (1.36.0): Home (`js/screens/home.js`, `css/home.css`): the Library's door across the top, a game that waits, his rating and the next man on the
  Ladder, the day's three figures (openings due, puzzle rating, accuracy over his last ten reviewed games), the fighters over PLAY, Daily Training and My Games, four ways on,
  his last game, a master's word a day. All of it is read from this phone. And the Library as it stands since v9.71 (`js/library3d.js`, `libplan.js`, `libprops.js`, `libcase.js`,
  `img/library/`): walnut bookcases, broad leather books with their names across them, a fire and a window; the books are still his own games' (`js/mybook.js`). The pictures
  were made for Iron Ledger with Blender after its developer's own pictures of the room. The photograph in the door is taken from this site's own room (`tools/door.py`, made-up
  games). The door's lettering: UnifrakturMaguntia (SIL Open Font License), from Google Fonts. Check: `tools/home136_taps.py`
- New here (1.30.0): Take back in Play the Computer, the screen kept on during a game (`js/awake.js`), and a copy of his games saved to a file
  and brought back (`js/backup.js`; it never holds the notification topics). Checks: `tools/board130_check.mjs`, `tools/board130_taps.py`.
- 1.28.0: a new version is used on the first opening after it is published: the page also looks for one when it comes back to the front
  (a phone's home-screen app often does not reload), and reloads as soon as the new copy takes over, or at the next screen when a game,
  a replay or the Library is open
- 1.25.0: the offline copy (`sw.js`, written by `tools/build_sw.py`) is kept only when every file matches the published version (each
  file's SHA-256 is in sw.js); otherwise the phone keeps its old copy and tries again next visit, and it never serves a file from an
  older copy beside the new ones. Fixes "Importing binding name 'OVERTIME' is not found" (1 Dec, three versions up within seconds).
  Check: `node tools/sw_check.mjs`
- From Iron Ledger too (1.24.0): the Library (its room: `js/library3d.js`, `libplan.js`, `libprops.js`, v8.33–v8.66) with one book in it,
  his own, written on the phone from his games here (`js/mybook.js`): Openings, Best games, Lessons, Opponents; each chapter read as a
  newspaper page. Home → The Library. Without WebGL, the same shelves as a list
- From Iron Ledger too (1.23.0): Overtime in My mistakes (`js/overtime.js` = its fatigue.py, v8.47): once a session, when the last 4
  puzzles come slower and less right than his best 4 of the session, it says so with the counts and offers Stop for now / Keep going
- From Iron Ledger too (1.22.0; new in 1.35.0): the five fighters. They come in at the top of the screen in every game when a piece is taken, a check is
  given, blocked or dodged; and on Home, a pair at a time above Play the Computer. Me → Fighters in games / Your fighter (his own is the old master).
  Since 1.35.0 they are his son's own 3D characters (his pictures, made with Leonardo, and the 3D models he had made from them) with real moves
  (Iron Ledger v9.72): fourteen each, filmed beforehand by Iron Ledger's tools/fighters3d (`img/fighters/`, played by `js/fightmoves.js`), so the
  phone draws no second 3D scene. A move's pictures are fetched when it is first seen and kept offline (about 1.4 MB a fighter). The motion is Mixamo's
  (Adobe), carried over to these characters and baked into the pictures; the clips themselves are not in this repository. The pictures are his.
  Fixed on the way: on a phone turned sideways and on an iPad their heads were cut off on Home. Check: `tools/fighters135_taps.py`
- (Until 1.31.0) From Iron Ledger too (1.21.0): the medallions as his son's own pictures (`img/emblems/`: brain, gear, knight, ladder, shield, swords;
  made by the developer of Iron Ledger, cut out and colour-matched by its tools/emblem_cutout.py; one gold rim, one palette)
- Wood veneer photographs (CC0) from Poly Haven — `vendor/textures/`, see `vendor/textures/COPYING.md`

The whole app is covered by the GNU General Public License v3 (see `vendor/stockfish/COPYING.txt`), because it includes Stockfish;
Maia-3's network and `js/maia3-net.js` are under the GNU Affero General Public License v3, which may be combined with it. This
repository is the complete source.

## Problem reports
The app keeps a log of anything that goes wrong on the phone (Me → Report a problem copies it) and, unless switched off in
Me → Settings, sends each problem to the developer: what went wrong, the screen, the phone's model and browser, and the
app's version. Games go separately, to his son's Iron Ledger (above).
