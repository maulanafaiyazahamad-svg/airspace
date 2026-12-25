# Tools

Nothing here is part of the app. These scripts made the pictures, letters and voices in `assets/`, and check the app.

| Folder or file | What it does |
|---|---|
| `test.js` | plays the app with a scripted hand and saves pictures |
| `build.mjs`, `built.js`, `update.js` | make the finished app in `dist/` (needs `esbuild`, which it fetches itself), open every game of it, and check how it gets onto a phone and is renewed there |
| `phone.js` | how long somebody waits after a tap, with the Android app's slow file server imitated |
| `hands/` | the quick model for the points of the hand: `make_lite.py` makes it, `bench.js` measures how fast and how exact a model is |
| `look.js` | one picture of the app after running a line of code in it, handy while designing |
| `film.js` | a row of pictures of a game in motion, with a clock turned by hand: for throwing, cutting, anything that moves |
| `speed.js` | how much of a frame the app needs on a phone that is several times slower, and which part of the code takes it |
| `play.js` | plays the levels of a game by itself as a child, a grown-up or somebody very good, with a made-up clock and without drawing, and prints the stars. The players are at the top of the file (how fast they react and move, how far off they are) |
| `stutter.js` | plays a game on a slowed-down computer and lists every picture that took too long, in the words of the hand script ("the hand comes +300"). `FIRST=1` lists what the chip had to get ready and how long that took, `APP=<another checkout>` measures an older version |
| `listen.js` | draws sounds as pitch over time and prints how loud they get and when they are over |
| `tiles.js`, `brushes.js` | make the pictures of the home screen and of the brushes |
| `track-film.js` | runs the real hand tracker on a film of a rendered hand (`art/mkvideo.py` makes the film) |
| `signs.js` | does the game read stone, paper and scissors right, with the real tracker on a film of `art/mkpkk.py`? Prints what was shown, what was read, and how long that took |
| `fingers.js` | the same for still pictures: which fingers are stretched out? `art/hand_views.py` renders every pose from seven sides, this collects the tracker's points and lists the pictures that `js/engine/signs.js` reads wrong |
| `counts.js` | are the raised fingers counted right? The real tracker on a film of `art/mkginti.py`, which knows how many there are: prints how often it was right and when it was wrong |
| `model.js` | one picture of a model made of parts from any side, without a game, for looking at a new one |
| `worn.js` | measures how far something worn on the hand slips, with the real tracker on a film of `art/mkworn.py`, which knows where the hand really is: `node tools/worn.js worn_palm.mjpeg worn_palm.json 18 <folder>` |
| `still.js` | one sharp picture of a game with the real tracker on a film, after running a line of code in it. `SLOW=4` on a computer without a graphics chip: otherwise the tracker is late by half a second, and hands look worse than on any phone. `TIMES=0,1000,2000` takes several pictures |
| `mehndi/` | the henna. `designs.py` draws the designs with the pens and motifs of `pen.py` and `motifs.py`, `mesh.py` makes the net that carries them (`assets/khel/haath.json`), `pack.py` packs the designs. Order: `mesh.py`, `pack.py` |
| `nakhun/` | the nails. `sets.py` paints the ten looks (colours, and what is metal, glitter, stone or raised) |
| `hand3d/` | the hand of the app (`js/engine/hand3d.js`). `take.py` takes the right hand with its arm, its bones and which corner follows which bone out of the MakeHuman body and saves `hand.npz`. `net.py` makes `assets/hand3d/hand.bin` from it (longer fingers, nails, sleeve, shadow in the folds; a light version for weak phones) and the batting glove `glove.bin`. `skin.py` paints `skin.webp`. `pose.js` finds a pose in which fingers really touch (a pinch, a fist around a stick). `look.js` makes a picture of it in the app's own light |
| `jodo/` | the things to build: `kit3d.py` has the materials, bevels and the packing (every part one mesh, shadow in the corners baked into it), `gaadi.py`, `rocket.py`, `heli.py` one thing each. `haath.py` is the robot's hand with all its joints, `cheez.py` stone, paper (flat and as a ball) and scissors, `dastana.py` the robot's glove, one part per bone, made for a hand of a fixed size and stretched to the real one in the app, `balla.py` the cricket bat, `todo.py` the things that glove crushes, whole and cut into pieces that fit together (with a name behind it only that one is built, into a file of its own), `anguthi.py` the rings: one file per set, a ring sits around a finger of radius 1, cut stones are lists of planes that `js/engine/gems.js` lets the light run through (`python anguthi.py heera` makes one set), `rail.py` the steam train with its wagons, track and numbers (they need the font Baloo 2 Bold as a file: `FONT=/path/baloo700.ttf python rail.py`). What is marked `keep` stays whole in the light version, what is marked `fine` is left out of it. `python gaadi.py` writes `assets/jodo/gaadi.bin` and the light version |
| `patang/` | the city of the kite game, at day, sunset and night. In this order: `get_sky.py` fetches three skies, `sheher.py <din\|shaam\|raat> sky/<it>_b 1700 44` builds and renders the roofs (about 8 minutes each), `milao.py <it> sky/<it>_b 1700` puts light and haze on them, `pack.py <folder>` writes the nine pictures in `assets/khel/`. The kites themselves are painted by the app (`js/games/kites.js`) |
| `art/carrom/` | the carrom board and its pieces: `print.py` paints what is printed on the wood, `board.py board 160 1000`, `board.py pieces 200 256` and `board.py tile 220 1120` render them, `pack.py <folder of the app>` brightens them and writes the files of the game. Needs `tex/white_maple_veneer.jpg` and `tex/rosewood_veneer1.jpg`, the 2k "diff" pictures from Poly Haven (`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/<name>/<name>_diff_2k.jpg`), and a folder `out` |
| `art/mkcarrom.py`, `aim.js` | a film of a hand that plays carrom (also `TONE=dark` or `fair` and `DIM=0.35`), and how well the real tracker plays with it |
| `rim.js` | how cleanly the hand is cut out in front of the board, on such a film: `node tools/rim.js carrom_palm.mjpeg 18 <folder>` prints the rim of room and the eaten part in px and saves pictures (red: room left, blue: hand eaten) |
| `handfilm.js` | makes a film as sharp as the camera of a phone (720x1280) with the hand of the app in front of a picture of a room: it opens, pinches, carries, points, makes a fist, shows two and three fingers. Any skin (`TONE`), dim light (`LIGHT`), a sleeve, a left hand, blurred moves, a phone that shakes. Writes down which points of every picture are hand. Rooms that are hard: `art/mkrooms.py` |
| `cutlab.js` | how cleanly is the hand cut out (`cutHand()`), picture by picture on such a film: the rim of room that comes along, what is missing of the hand, how much the edge shivers. Tries several numbers of `js/engine/matte.js` at once (`KNOBS`), saves the worst pictures. Needs `blank.html` |
| `art/mkjodi.py`, `jodi/places.mjs`, `touch.js` | a film of a finger that rests on one card after the other: `node tools/jodi/places.mjs 4 > places.json` says where the cards of a level hang, `mkjodi.py palm places.json` makes the film, `touch.js` counts how often the right card turns over and how soon. Use the side of the palm: a rendered hand that points, seen from its back, is misread by the tracker |
| `art/mkmatka.py`, `pot.js` | a film of a finger that goes along the line of a pot and rests on its rows: `node tools/pot.js places 2 > places.json` says where the line of a level lies, `FRONT=1 mkmatka.py palm places.json` makes the film, `node tools/pot.js film.mjpeg 2 front` lets the real tracker play the level with it |
| `jodi/tune.mjs` | plays thousands of games of Jodi Milao with players of a good and a bad memory and prints how often each of them wins on every level |
| `jodi/misses.mjs` | how many wrong looks a child and a grown-up need for 2 to 12 pairs, also with hidden cards and with cards that change places. Prints the row `MISSES` for `js/games/yaad.js` |
| `carrom/nishana.mjs` | plays every level of Carrom hundreds of times with players that aim as shakily as a hand in the air: how many shots they need, and who beats the robot. Prints the row `SHOTS` for `js/games/nishana.js`. Slow, so run it in parts at the same time: `1 17 60`, `18 32 60`, `33 46 60`, `47 60 60` |
| `carrom/tune.mjs`, `levels.mjs`, `phys.mjs`, `pull.mjs` | how strong the robot is at every level, how far a piece slides, and whether the striker stays where a pull began, worked out without a phone |
| `home.js`, `sheet.py` | a picture of the home screen from one tile on, and many pictures put together into one |
| `art/fitfingers.py` | finds a pose in which the fingers of the hand model are really folded or stretched, for `poses.json` |
| `rows.js`, `art/tips.py` | what the app sees when it looks for the edges of a hand, and a picture of it: for making that better on many films at once |
| `montage.py` | puts pictures side by side |
| `art/` | the objects. `kit.py` has the materials and light, `objects.py` one function per object, `shoot.py` renders them, `export.py` trims them and saves webp files. `get_models.py` fetches the free models some objects use |
| `art/khel.sh` | the pictures of the games: `khel.py` has the objects, `sheet.py` packs them into one file per game. For Phal Kaato `skins.py` and `caps.py` paint the outside and inside of the 3D fruit, `maidan.py` paints the cricket ground |
| `art/mkplay.py`, `art/mkaam.py`, `art/mkswipe.py`, `art/mkball.py`, `art/mkbat.py`, `art/mkjodo.py`, `art/mkpatang.py`, `art/mkpkk.py`, `art/mkginti.py`, `art/mkworn.py` | films of a hand that writes and draws, picks mangoes, swings fast, taps upwards, swings like a bat (blurred like a real camera), carries pieces to their places, turns and leans with its arm, shows numbers with its fingers, for `track-film.js`, `still.js` and `worn.js`. Run them in `art/` with `palm` or `back` |
| `art/mkfist.py` | a film of a hand that slowly closes to a fist and opens again, seen from its back: do rings and nails vanish and come back in time? |
| `art/mkpinches.py` | a hand that rests at one place while it closes and opens the pinch step by step, a second and a half each |
| `art/mkpose.py` | a short film of a hand that holds one pose, for `still.js`: first `SIDES=palm python hand_render.py <pose>`, then `python mkpose.py palm_<pose>`. The poses are in `poses.json` |
| `letters/` | makes `assets/letters.json`, the letters as pen strokes in writing order |
| `voice/` | the spoken words: `words.py` has every line, `clear.py` makes single words clear (it speaks them in a row and cuts them apart), `ask.py` speaks names for a question that follows ("A, kahan hai?"), `pack.py` speaks and packs them, `lead.py` speaks lines whose first word would come out blurred, `hear.py` checks single lines with a speech recogniser, `heard.py` a finished pack, `rank.py` checks whether a name is taken for another one of its pack, `tune.py` tries many ways to say those and keeps the clearest (`tune3.py` the same for words of a count, `QUICK` in `pack.py` packs them a second time, spoken faster). A vowel alone always sounds like "ke" or "ji" to the recogniser; check that one by its formants instead |

## What they need

    uv venv blend --python 3.13 && uv pip install --python blend/bin/python bpy numpy pillow
    uv venv pen --python 3.12 && uv pip install --python pen/bin/python numpy pillow scipy shapely scikit-image       # for mehndi/ and nakhun/
    uv venv voice --python 3.12 && uv pip install --python voice/bin/python kokoro-onnx soundfile faster-whisper scikit-image scipy pillow fonttools brotli

The scripts were written in a temporary folder, so check the paths at the top of each before running it.

Films of a hand need that folder (about five minutes, all of it is fetched or made here):

    mkdir art room art/hand; cp <app>/tools/art/*.py <app>/tools/art/*.json art/; cd art
    mkdir xr && (cd xr && npm pack @webxr-input-profiles/assets && tar xzf *.tgz)       # the hand model
    # ../room/lythwood_lounge_0.png is <app>/tools/room.jpg saved as png
    ../blend/bin/python hand_render.py open; ../blend/bin/python hand_render.py point   # each writes hand/pts_<first pose>.json, which mkvideo.py reads
    # films as sharp as the camera of a phone (720x1280): PX=1120 HANDS=handbig hand_render.py <poses>, then BIG=1 in front of mkaam.py, mkjodo.py, mkjodi.py, mkpinches.py. Look at them with SCALE=2.625, that is a phone with 1080 px
    ../blend/bin/python hand_render.py pinch1 pinch0 pinch2 pinch3 pinch4 pinch5
    ../blend/bin/python mkcarrom.py back; ../blend/bin/python mkcarrom.py palm          # or another mk*.py, see its first line

## Where things come from

- Objects made by our own code, or from models and light by Poly Haven (polyhaven.com), CC0.
- Letters traced from Poppins Thin, SIL Open Font License. The app's font is Baloo 2, SIL Open Font License, its text is
  in `assets/fonts/OFL.txt`.
- Voices spoken by Kokoro-82M, Apache License 2.0.
- The hand of the app: body, bones and skin of MakeHuman (makehumancommunity.org), CC0, as packed in the npm package `ara3d-data` 1.4.0 (`npm pack ara3d-data@1.4.0`, only its files are read, nothing of it runs).
- The rendered hand in the test films uses the generic hand model from the WebXR input profiles project, MIT License, (c) 2019 Amazon.
- The room photo in `room.jpg` is Lythwood Lounge by Poly Haven, CC0.
