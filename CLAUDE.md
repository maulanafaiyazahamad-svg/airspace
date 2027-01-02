# Shahzad

A camera app for Android. The camera sees the user's hand, and people write, draw and play in the air. It is for
everyone: children first, grown-ups too. The code is plain HTML, CSS and JavaScript modules, no framework and no
server. While you work, the app runs straight from `js/`, `css/` and `assets/`. Phones get the finished app from `dist/`. The name will change later.

**`main` is live.** The app on the phone loads its code from this repo and reloads itself within minutes of a push.
Unfinished work goes on a branch named `wip`.

This repo is public: no personal details, keys, passwords or private notes. What the owner wants from the app is in this
file.

## Commands

    node tools/test.js            plays the real app with a scripted hand, in about two minutes
    node tools/test.js robot      only the tests with "robot" in the name
    node tools/look.js out.png drawing "await wait(500)"     one picture of a game after running a line of code in it
    node tools/film.js out.png phal "<scene>" "<hand at t>" 0 700 100     a row of pictures of something that moves
    node tools/still.js film.mjpeg out.png mehndi "<code>"   one picture with the real tracker on a film of a hand
    node tools/signs.js film.mjpeg true.json     are stone, paper and scissors read right by the real tracker? (films from tools/art/mkpkk.py)
    node tools/counts.js film.mjpeg true.json    are the raised fingers counted right by the real tracker? (films from tools/art/mkginti.py)
    node tools/crush.js film.mjpeg 40 [front]    how often does a real tracked fist take and crush what floats to it? (Robo Haath)
    node tools/aim.js film.mjpeg 26 [front] [pictures]    how well does the real tracker play carrom? Every take, shot and direction (films from tools/art/mkcarrom.py)
    node tools/rim.js film.mjpeg 18 [pictures]    how cleanly is the hand cut out in front of a board? Room left around it and hand eaten away, in px (the film brings the truth: tools/art/mkcarrom.py)
    node tools/cutlab.js film.mjpeg [out.png]     the same without a game, picture by picture, in about half a minute, and how much the edge shivers. Run it on several films of tools/handfilm.js after every change in `learned.js`, `edge.js` or `outline.js`. NET=file tries other numbers of the network
    node tools/naillab.js film.mjpeg             the same for nails: how far beside the fingertip they sit
    node tools/photofilm.js …                    makes such a film of photographs. Drawn hands are not enough: whatever looks at a hand has to be tried on photographs of real ones, which never go into a repo
    node tools/handfilm.js out back|palm room.png     makes such a film with the app's own hand in 40 seconds: any skin, dim light, a sleeve, blurred moves, a phone that shakes
    node tools/carrom/pull.mjs    does the striker stay where the pull began? Hands of many kinds, worked out in two seconds. Run it after every change in `takes()` or `began()`
    node tools/touch.js film.mjpeg 40 [front] [pictures]    does the card that a real tracked finger rests on turn over, and how soon? (Jodi Milao, films from tools/art/mkjodi.py)
    node tools/pot.js film.mjpeg 2 [front] [pictures]    how well does the real tracker play Matka? When every pot of level 2 had its shape and its rows, and how many stars came out (films from tools/art/mkmatka.py, use the palm side with `front`)
    node tools/jodi/tune.mjs      how often do a small child, a grown-up and somebody with a very good memory win Jodi Milao on every level? Run it after every change in `LEVELS` of `yaad.js`
    node tools/carrom/nishana.mjs 1 20 60    how many shots does a child or a grown-up need in every level of Carrom, and who beats the robot? Prints the row `SHOTS` for `js/games/nishana.js`. Run it after every change of a figure there, in parts at the same time
    node tools/jodi/misses.mjs    how many wrong looks do they need in Jodi Milao, for 2 to 12 pairs? Prints the row `MISSES` for `js/games/yaad.js`
    node tools/hand3d/look.js out.png "<code that returns a list of hands>"      one picture of the 3D hand, from any side and in any pose
    node tools/model.js out.png rail "<list of things>"      one picture of a model made of parts, from any side, without a game
    node tools/play.js phal 1-10 child,grown 1    is a level too hard or too easy? A robot plays it like a child or a grown-up, much faster than real time, and says how many stars it got. Run it after every change in a game's `plan()`
    SET=ginti node tools/play.js gubbare 1-10 child,grown 1    a game with several rows of levels: `SET` picks the row (gubbare: hindi, ginti; rail: jod)
    node tools/speed.js abc 6 0   frame time on a phone 6 times slower than this machine, at quality level 0. TREE=30 shows where it goes
    node tools/stutter.js abc 6 0    where does the picture stop for a moment while somebody plays? FIRST=1 lists every graphics program the chip had to get ready, and when
    node tools/listen.js out.png "sfx.launch();;sfx.pop()"      draws sounds, because nobody can hear them here: how loud, how high, when over
    node tools/built.js           opens every game of the finished app (`dist/`), about 40 seconds
    node tools/phone.js film.mjpeg carrom    how long does somebody wait? Imitates the app's slow file server and says when the home screen, the game and the hand are there. LOOSE=1 for the many files
    node tools/update.js <folder>    does a phone get a new version by itself, and what if the file is broken? About a minute
    node tools/build.mjs          makes the finished app: `dist/app-<name>.js` and the packs, and writes the name into `index.html`
    tools/home.html?stars=57&last=patang    the home screen with made-up stars, in a real browser. It keeps nothing. `&open=7&show=khazana` the shelf and a gift, `&show=level` a gift after a level
    tools/release.sh --check      is the live site the same as this copy?
    tools/release.sh              test, push to main, wait until it is live

To release a change: edit, bump `js/version.js` ("v28"), `node tools/build.mjs`, commit everything with `dist/`, run `tools/release.sh`. On `wip` leave `dist/` out of the commits: every build adds up to 2 MB to the repo for good.

### Without a browser: `tools/khiladi/`

`tools/khiladi/khel <any tool>` runs the tools above on a machine where no browser may be started: the whole app runs in Node, drawn by the same software renderer as in Chromium (npm packages `gl`, `@napi-rs/canvas`, `jsdom`), with a made-up clock. It is also much faster.
`FAST=1` draws only the pictures that are saved: all tests in three minutes. `PHONE=weak|mid|strong` lets the hand be seen as on a real phone: seldom, late, trembling, sometimes not at all. `HANDS=1` paints a real looking hand into the camera's picture, so that a game can cut it out.

    tools/khiladi/khel node tools/khiladi/camera.js phal,aam     twelve kinds of trouble with the camera (busy, silent, dark, stops, freezes): does the game open and go on? Run it after every change of the camera in `core.js`
    PHONE=weak tools/khiladi/khel node tools/khiladi/doctor.js   every game in one line: our own work per picture, how late the picture is, programs the chip meets while somebody plays. GPU=1: how heavy the drawing is
    PHONE=mid tools/khiladi/khel node tools/khiladi/pace.js      how long does somebody wait between two levels, and how long does nothing happen in one?
    PHONE=weak FAST=1 tools/khiladi/khel node tools/khiladi/bandar.js all 40    a monkey plays every game: wild hands, buttons at random, out and in again. Prints errors, NaN and what stands still. About ten games in two minutes
    node tools/khiladi/door.mjs    does the tracker's worker find a small hand far away and follow it? With a made-up tracker, in a second. Run it after every change in `track-worker.js`
    tools/khiladi/khel node tools/khiladi/heavy.js jodo          what costs the graphics chip most
    PHONE=weak tools/khiladi/khel node tools/khiladi/lag.js aam  how late is the hand, and how far beside its place
    PHONE=weak tools/khiladi/khel node tools/khiladi/likho.js abc child     can every letter be written?
    PHONE=weak tools/khiladi/khel node tools/khiladi/kb.js child    does Air Keyboard write the key that somebody means?
    PHONE=weak tools/khiladi/khel node tools/khiladi/robot.js 8     does every gesture of Robot do what it should, and nothing else?
    HANDS=1 tools/khiladi/khel node tools/khiladi/photo.js <folder> all 9   pictures of every game while it is played
    PHONE=bad FAST=1 tools/khiladi/khel node tools/khiladi/pakad.js aam,jodo,carrom pinch,loose,fist,rest small,child,grown 14    does the hand hold what somebody means to hold? Trembling hands, fingers that don't quite close, a camera that loses them: how many tries take, fall out, reach the goal. Three rows in a minute
    BUILT=1 tools/khiladi/khel node tools/khiladi/built.js   opens every game of the finished app (`dist/`), in place of `tools/built.js`. A few games at a time, or it takes minutes

**The real tracker runs there too** (since 2 January 2027, `tools/khiladi/asli.mjs`: the app's own worker and models in Node, 15 ms a picture). `ASLI=1` in front of any tool: the hand of the app is painted into the camera's picture, and the games only get what the tracker sees in it. `FRONT=1` plays with the front camera (the tracker then sees the other hand). So ask it, not only the scripted hand, whenever it is about signs, holding or a hand that isn't found:

    ASLI=1 PHONE=mid FAST=1 tools/khiladi/khel node tools/khiladi/dekho.js plain,far,tiny,dim,left,blur     is every sign seen, and read right? WHY=1 says what it was taken for
    ASLI=1 PHONE=mid FAST=1 tools/khiladi/khel node tools/khiladi/pakad.js aam,jodo pinch,fist,rest child 8    does the hand hold things, with the real tracker?
    ASLI=1 PHONE=mid tools/khiladi/khel node tools/play.js matka 1,2 child 1    plays levels with the real tracker. Every game gets three stars that way from the palm and from the back (2 January 2027)
    ASLI=1 PHONE=mid FAST=1 tools/khiladi/khel node tools/khiladi/rekha.js drawing 600,1000    do lines stay whole while somebody draws quickly, and are they all still there?
    ASLI=1 PHONE=mid FAST=1 tools/khiladi/khel node tools/khiladi/dekhte.js matka 300 40 '[d.phase, d.hold].join(" ")' 3    a game moment by moment: where the robot aims, what is seen of the hand, what the game says
    tools/khiladi/khel node tools/khiladi/hand.js /tmp/hs/back 0 -7 0     the same hand from another side (yaw 180 is the palm, 0 the back, 90 the edge), then HANDSET=/tmp/hs/back in front of the two above

`blind("draws")` (and `FAST=1`) leaves out all drawing until a picture is saved. What the app reads back from the chip is then old or empty: `outline.js` finds the edges of the hand in the wrong place, and henna and rings drift off the fingers. So no pictures of Sajo that way (`photo.js` draws everything there).

It can't check: the skin, light and camera of a real room (the painted hand is clean and sharp), the speed of a real phone, sound, how buttons and numbers of the page look (they are drawn simply). Two tests fail there for that reason (real tracker, the first one of Anguthi).

## How the app gets onto the phone, and why it is built

The Android app fetches every file that isn't inside the APK from GitHub, at **every** start and **one after the other**, about 0.2 seconds each. Up to v43 that were 28 files for the home screen and 14 to 27 for a game, and
camera and hand tracker began only after the tap: 8 seconds until the hand was seen. The owner turned that down (24 December 2026). Since v44:

- `tools/build.mjs` puts all code and looks into one file and the pictures, sounds and models into packs. Their names come from what is in them. The small script in `index.html` takes that one file from the phone's
  Cache Storage (`shahzad-app`) and only fetches it when it is new, `js/engine/assets.js` does the same with the packs (`shahzad-packs`). So a start needs one file from the internet, `index.html`. If the finished file is
  missing or broken, the page loads the many files as before. On localhost it always does, except with `?built`.
- A new picture or sound needs a pack: `PACKS` in `tools/build.mjs`. The build stops when a file fits nowhere. Load everything through `assets.js` (`bitmap`, `picture`, `sheet`, `json`, `bytes`, `link` for `<img>`), never with a path of your own: it doesn't exist in the finished app.
- Camera and tracker start with the app, before anybody has chosen a game. The camera goes off after 90 seconds without a touch on the home screen.
- While a game loads, its picture from the home screen fills the screen (`#cover`). It goes when the game has drawn four pictures in time and the hand that shows how the game goes is there.
- The stage and that hand are made ready while somebody still looks at the home screen (`prepare()` in `main.js`), never while a finger moves on it.
- The button "Jaanch" on the home screen (`js/check.js`) shows how long everything took on this phone, how often the picture stopped in every game and what the tracker needs. Ask the owner for a screenshot of that page
  when they say that something is slow. Columns: opened after, hand after, seconds played, ms per picture (middle/slow), our own work, long stops (ours), the longest and when, quality levels, tracker ms/late/per second, hand seen, long tasks.

The tests save a picture after every step and print where. **Look at the pictures.** They show whether something looks
good, which no test can. They don't cover a real hand in front of a real camera, speed on a phone, or sound, so say
that when you report. A new account's network settings may block `maulanafaiyazahamad-svg.github.io`,
`purge.jsdelivr.net` and `cdn.jsdelivr.net`. A release works without them, only the confirmation is missing.

`tools/README.md` lists the other tools (pictures, letters, voices) and where everything came from.

## Rules the owner set

- Smooth comes before pretty. It has to run on a phone with 2 GB of memory, every game on 4 GB, and look richer on a
  strong phone.
- So easy that nobody needs an explanation. Nothing to read on a game's screen while somebody plays: no hints, no labels. Text elsewhere is simple Hinglish, without foreign words.
- **At the start of every game, in every section, a hand shows how it goes, with two short lines** (the owner asked for it on 2 January 2027: "log shuru mein samajh hi nahi paate"). `js/kaise.js`, one entry in `HOW` for every new game.
- **The grip comes before everything else** (same day): it has to take what somebody means, at once, never lose it, and not tire the hand. Measure it with `tools/khiladi/pakad.js` after every change in `pointer.js` or in a game in which things are held.
- What is written or drawn stays exactly where it is until someone removes it.
- No magic, spells or superpowers as a theme (Shakti was removed for that in v26). No songs or music. Short sounds and
  spoken words are fine. One big hit, then silence: `laser()` in `robot.js` returns silence on purpose, and `rumble` and
  `hum` in `core.js` are unused. Leave it so.
- It should look professional, never like a demo or a cartoon. Original designs only, no film characters. All pictures,
  letters and voices are our own or free to use, see `tools/README.md`.
- Show a picture of a new look, as it will be in the app, before changing something people already use.
- Robot and Air Keyboard stay as they are, and so do their gestures. They have been practised.
  `assets/robot/*.png` is the owner's own picture, cut into six parts. Use it unchanged. The robot moves only when the
  hand moves it.
- Both cameras: the back one with the phone in the hand, the front one with the phone standing. The app opens on the back
  camera every time.
- The name SHAHZAD always appears whole.
- Updates arrive by themselves. Reinstalling is the last resort.
- The home screen shows only what works. No "coming soon".

## What the hand does

| Where | Hand | What happens |
|---|---|---|
| Everywhere | fingertip held on a round button, half a second | presses it. Touching the screen works too |
| | (the first two times a game is opened, and the button ? at the top) | a hand shows how it goes, two lines say it. The game waits. It begins when the player's hand has been seen for about five seconds, sooner with a finger on the button, at once with a touch |
| Aam Todo, Jodo, Carrom | an open hand or a fingertip that rests on a thing, a third of a second | takes it, without closing the fingers. The mango falls by itself over the basket, the piece snaps in at its place, the striker flies when it is pulled back and held still (a ring fills). Pinch and fist work as before |
| Likho (writing) | one finger along the glass letter | fills it with light. Any stroke may come first |
| | finished letter | lights up, says its word, and a thing pops out. It stays |
| | (a finger that keeps to the middle of the glass) | the finished letter turns to gold, and its button at the bottom stays golden. `NEAT` in `likho.js`, `tools/khiladi/likho.js` prints how far beside the middle children and grown-ups are |
| | pinch or fist on the letter or the thing, let go with a swing | throws it. A thrown letter brings the next one. Until somebody has done it once, a hand shows it after 4 seconds |
| Drawing, Design | one finger | draws. Rough hearts, rings, stars and so on turn perfect, undo brings back the rough one |
| | (a rough shape has turned perfect) | it comes alive for a moment: a heart beats, a star turns, a ring hops, a flower opens, and is back exactly where it was. Again when an open hand passes over it (`LIFE` in `drawing.js`) |
| | open hand | stops drawing |
| | pinch on a line / fist on a drawing | picks up the line / everything it touches. Letting go with a swing throws it away |
| | open hand left and right three times | clears everything |
| Mehndi | a hand held up, inside or back | a design grows on it from the wrist to the fingertips (5 s), dries, crumbles off and leaves its colour. Both sides have their own. It sticks to the hand however that turns |
| Chudi | an arm held up / shaken | bangles come over the hand and slide along the arm with its slope / they jingle |
| Nail | a hand seen from its back, a turned or folded finger too | wears a look on its nails. From the inside only the ends show beyond the fingertips. A new look runs over the old one like polish |
| Anguthi | a hand seen from its back, turned or bent too | rings slide on over the fingertips, one finger after the other, and stay on the lowest bones. Stones flash when the hand turns. The butterfly opens its wings and flies a round now and then, or when the hand shakes. The snake crawls once around the finger. From the inside only the bands are seen, a fist hides them |
| Dulhan, Mehndi, Chudi, Nail, Anguthi | the hand turned over, or just dressed completely | a wave of glitter runs from the wrist to the fingertips (`glitters()` in `sajao.js`) |
| Dulhan | a hand held up | everything at once in colours that go together: henna grows, bangles come, then rings, then nails. The button with the hand brings the next of five whole looks, the others still change one part |
| Dulhan, Mehndi, Chudi, Nail, Anguthi | the buttons: flower, dot, rings, a fingertip, a ring with a stone, a hand | next design / real henna, gold, white / next set of bangles / next look for the nails / next set of rings / next whole look. In the air only a pointing finger presses them, because an open hand is always about. All of it can be worn together |
| Jodo | pinch or fist on a floating piece, carry it | its places glow, the thing turns so that one can be seen, near it the piece snaps in. Let go elsewhere it floats back |
| | pinch or fist on the thing itself, move sideways | turns it round |
| | the finished car / helicopter | drives / flies after the finger. When the stars come, or without a hand, it goes its own way and leaves |
| | (six golden stars around the finished car or helicopter) | are picked up by leading it there (`ride()` in `jodo.js`) |
| | the finished rocket | counts down and takes off, its capsule comes back on a parachute and can be caught with the hand |
| | (levels) | something half built within the time. Later the pieces drift about, the thing turns by itself, and its empty places are only seen while a piece is held. Every fifth level is a workshop: three broken things roll in one after the other |
| | the buttons star / car, rocket, helicopter | the levels / building that one without levels and without a clock. Every time it is finished it gets another colour |
| All games with levels | the blue number at the top, a tap or a finger held on it | the map with all levels. After a level the next one begins by itself after 2 seconds, a finger on one of the buttons stops that until it is gone |
| | (six stars, from whatever game) | bring a gift: after the level a box drops in, opens by itself, and what is in it is called by its name. It stays on the shelf "Khazana" (`js/khazana.js`), whose button on the home screen also opens boxes that wait. Nothing can be lost or bought |
| Aam Todo | pinch or fist on a mango, pull | the stem stretches and breaks. Letting go over the basket or throwing it in counts it aloud. So many are asked for in so much time. Green ones jump out of the basket again and cost 3 seconds, a golden one counts three. Five quickly one after the other bring a storm (`thunder()` in `aam.js`): for five seconds the wind shakes them all down, the basket follows the hand, the time waits |
| | pinch on the branch and shake / on the basket | mangoes fall / carries the basket |
| | a fast slap | knocks a mango about |
| | the hand moved sideways (every fifth level) | the mangoes fall by themselves and the basket follows the hand |
| Phal Kaato | a fast swing through fruit, any hand shape | cuts it along the swing. What the level asks for counts, everything gives juice for the glass, which is drunk when the level is won. A chilli costs 4 seconds, three with one swing and a golden apple give some back. Missed fruit costs nothing. Every fifth level a giant one that takes many cuts and shows every one of them, others rain from above. Seven ordered ones right after one another bring a storm: for four seconds fruit flies from both sides, all of it counts, the time waits |
| Ball Uchhalo | any touch with the hand | sends the ball up and counts aloud. A fast hand sends it higher. Every level has its own ball, or two or three at once. A gold star in the air counts three when a ball hits it. A ball that falls hops up again by itself, the third fall ends the level |
| | (every fifth level) | clay money boxes hang from the ceiling, the ball breaks them and coins rain down, some need two hits. A coin that touches the hand rings. `pots` in `plan()`, `knock()` and `smash()` in `ball.js`; the model (`todo.bin`, shared with Robo Haath) only comes when such a level is near |
| Cricket | the hand holds the bat, any hand shape, a swing when the ring closes | hits the ball. Slow is one to three runs, fast is four, fast and not downwards is six. A bat held still blocks. A missed ball on the stumps is out. A level is so many runs from so many balls with three wickets, both stand on the big screen. The ball waits while no hand is seen. After two fours or sixes running the next ball burns, and its runs count twice. The bat and the hand with its batting glove are real 3D things that follow the player's hand |
| Patang | the hand holds the string, any hand shape | the kite follows it, only higher up. A tug makes it leap. On the screen a wooden reel with the string is where the hand is (`firki()`), in a rain of kites a hoop with a net (`jaal()`), never a drawn hand (the owner: "fake haath na ho"). A level is so many kites within the time |
| | the string across another one, moving fast | cuts it, that counts one. A resting string takes long. The cut kite sails down |
| | any touch on a falling kite | catches it, one more and a little time back. Golden ones give four seconds |
| | (three strings cut quickly one after the other) | the own string turns golden for five seconds: it cuts at a touch, nobody can cut it, the time waits (`gild()`) |
| | (black kites with eyes, asked for from level 3 on) | have tougher strings, and come and cut the player's string if it rests. The lost kite can be caught, or it costs five seconds |
| | (every fifth level) | a rain of cut kites, caught with the open hand. Every tenth level a giant black kite on several strings, all of them have to be cut, a lost kite costs a star. The sky is day, evening or night by the level |
| Patthar Kaagaz | a fist that swings along three times, then a fist, an open hand or a V when the voice says "kainchi" | stone, paper, scissors against a robot's hand. The three things fly out of the hands and fight. A lost round costs the robot a lamp and its hand bursts, three make it fall to pieces, and the level is won. Every level is another robot, faster, with other colours and habits, every fifth one is bigger and takes four or five hits. Two wins running hit twice. The player's three lamps are the stars |
| | (the robot's fingers twitch between the second and the third beat) | whoever watches closely knows what comes. Later ones sometimes pretend. It chooses before the count and never looks at the player's hand |
| | a fist that the camera loses / no clear sign | counts as a stone / the robot shakes its finger, and once more |
| Ginti Rail | as many fingers held up as the number on the wagon says, either side of the hand | a fruit comes out of every finger. Held for half a second, they drop into the wagon and are counted aloud. Too few hang and wait, too many shake their head. The train moves on to the next wagon |
| | (a wagon full of fruit, with a question mark) | as many fingers as there are pieces of fruit. They are counted aloud, then the number comes on the wagon |
| | the button + | sums: the robot's hand brings the first part, the player adds the rest (up to 10), or it takes some away, and what is left is asked. The button 1 goes back to counting. Each of the two has its own row of levels |
| | (levels) | a train is a level, the time only runs while a wagon waits. Every tenth train (with + every fifth) has big wagons for up to 10, filled in several goes with any number that still fits. Trains 5, 15, 25 are fast and never quite stop |
| | (all wagons full) | the train runs around the player's own hand. The number of fingers is its speed, a fist stops it with a whistle. Then the stars, and the next train |
| Jodi Milao | a finger that rests on a card for a third of a second, or a pinch | turns it over. It comes forward, in front of the hand. A finger that only passes by turns nothing |
| | (two that belong together) | clap against each other and fly to the player's pile. Others turn back after a moment, and that is one wrong look less. A level is all pairs before the wrong looks are used up. Every third pair without a wrong look in between lets all cards show themselves for a moment (`peek()`). In some levels the cards don't show themselves at the beginning, in others two change places after every second wrong look |
| | (every fifth level: the robot) | in turns, its finger turns two cards. Whoever finds two goes on, more than half of the pairs wins at once. It remembers what everybody has seen, better every time. A lost game breaks its hand. When it wins it shows its thumb |
| | the button cards / A / क / 1 | changes what is on the cards: twice the same picture, A and apple, a Hindi letter and its picture, a number and as many things |
| | the button two people | in turns, without levels |
| Carrom | pinch on the striker, slide sideways | takes it and slides it along the line |
| | pull back, any direction, let go | a rubber band and a line show where it goes and how hard, the line helps a little. It stays where the pull began. A golden line means that the piece goes into the pocket. Letting go without a pull does nothing |
| | (a level) | a few pieces in a figure, all of them have to be pocketed with so many shots. The shot that pockets the red queen is free. So is every shot from the third pocketed piece in a row on. If the striker falls in too, one piece of that shot comes back |
| | (every fifth level: the robot) | in turns, its finger flicks the striker. Black 1, white 2, queen 5, whoever pockets something goes on, more than half of all points wins at once. A lost board breaks its hand. When it wins it shows its thumb |
| | the button two people | a whole board in turns from the same side, without levels |
| Robo Haath | a hand held up | puts on a robot's glove: the parts fly in and lock on. It follows every finger, from both sides |
| | a fist around the thing that floats there | holds and presses it: cracks, then it bursts. Opening the hand lets go, the cracks stay. An open hand that waits gets the thing by itself, and if it goes on resting there, the steel palm knocks until it breaks, half as fast as a fist (`T.rest` in `things()`). Three things broken quickly bring full power for six seconds: the glove glows, everything breaks at the first touch, the time waits (`charge()` in `robo.js`). A fist that the camera loses finishes what it holds |
| | a fast swing, fist or open | breaks soft things at once, hard ones after two or three blows. Coal can only be pressed |
| | (levels) | so many of these things in so much time, from the fourth level on they sway. The five lamps on the back of the hand show how much is done |
| | (every fifth level) | lumps of coal: each glows while it is pressed and leaves a diamond, the clock waits while it is shown. The diamonds are counted for good, and the glove changes its colour |
| | (every tenth level) | a giant thing that only swings can break, every blow is counted. It can't be taken in the hand |
| | the button with the dot | next of six colours |
| Gubbare | a moving hand on a balloon | the right letter bursts, flies into the sign and lights one of the lamps. A wrong one loses its air, whizzes off and costs 3 seconds, but only when it was meant: one that is brushed by is pushed aside. A golden one with a star gives 5 seconds. One in all colours (from level 4) turns others into right ones, and all of them go off one after the other |
| | (levels) | one letter each, every fifth level mixes the last ones, every tenth is a shower of balloons, all of them may burst. After the alphabet whole words, letter by letter, after the numbers sums (2+3, 5-2) |
| | an open hand that rests | bursts nothing, balloons go around it. A finger held on a balloon bursts it |
| | the buttons A, अ, 1 | change what is asked. Each has its own row of levels |
| Matka | a fingertip at the wet wall, led along the line, any hand shape | the turning clay goes with the finger, inwards and outwards. Where it is right the line turns golden and ticks higher and higher. When all of it is golden the shape is done |
| | a fingertip that rests on a glowing row | paints that row once round the pot |
| | (levels) | one pot with its line and its rows within the time, then it is fired by itself, and every kind of pot has its own ending: tea, plants, water, steam, coins, flowers, a lid. Every fifth level three small pots. In some levels the line is only seen near the finger, every tenth shows it for three seconds and then not any more. The time waits while fresh clay falls. When it is over, the clay sinks into itself |
| | the button with the pot | making freely, without a line and without a clock. Hand: shape the wall, a finger that goes up at the rim pulls the clay up, one from above presses it down. Brush: a row wherever the finger rests, every further press another pattern. Flame: fires it. Star: back to the levels. The last five pots stay on the table for good |
| Air Keyboard | pinch over a key | types it. The key hovered longest in the last 160 ms counts. On ⌫ a held pinch repeats |
| | fist, held 0.4 s / pinch on the text box | carries the keyboard / the text box |
| | keys ◈ and ◐ | change skin (hacker, clean) and colour |
| Robot | open, fist, open | bursts, and the screen glass breaks |
| | point at a limb, 0.25 s / V | the limb comes off / laser, cuts a limb in about half a second. The chest only sparks |
| | pinch a limb / the chest / empty space | rip it off and throw it / move the robot / turn it |
| | (nothing) | it rebuilds itself 3.6 s after the last break |

## Code

- `js/catalog.js`: everything on the home screen. **A new game** is one file `js/games/<game>.js` with `open(opt)`,
  `close()`, `frame(now, dt)` and `debug()`, one line in the catalog and a picture `assets/tiles/<id>.webp`
  (`tools/tiles.js`). Games load only when they are opened.
- `js/main.js`: opens and closes games, the drawing loop, the update check every 30 s. `window.shahzad` holds the running
  game and the hand for the tests.
- `js/kaise.js`: how a game goes, before the first times. The game is open behind it and its `frame()` isn't called. `S` the scenes (drawn with the 3D hand on the stage, `t` seconds of `T`), `HOW` lines and scene of every game, `PAINTED` things without a picture. Tests begin without it, `window.__kaise = true` turns it on.
- `js/core.js`: camera and torch, the hand tracker (in `track-worker.js`, on the page if that fails) with a
  watchdog, the `hand` object with its signs, the old sounds. Robot and keyboard read `hand` directly. The tracker runs on the processor, so that the graphics chip belongs to the game, and with a quick model for the points
  (`assets/model/hand_points_lite.tflite`, made by `tools/hands/`): half the time, the same quality. A very strong phone gets the full model, one that is too slow tries the graphics chip at its next start (`measured()`).
  The worker also measures the light and brightens a dark picture for the tracker, and while no hand is seen it looks at parts of the picture as large as the whole, so that a hand far away is found too (`near` in `track-worker.js`).
  The camera: `open()` asks up to eight times with fewer wishes each time, and only takes a camera that gives a picture. `guard()` opens it again when it ended or its picture stands still. `cameraLog` goes to "Jaanch".
- `js/engine/`: what the games share.
  - `pointer.js`: `ptr`, the hand made smooth between two sightings, and one "grab" for pinch and fist. `fx`, `fy` is the speed of something let go, never faster than the hand was really seen to move (`pace()`). `grip()` says where a held
    thing belongs (`front`: in games with `front.js`), `holding()` which fingers go in front of it, `whole()` is the whole hand for games that hide the room,
    `ptr.palm` which side of the hand is seen. `ptr.keep` (a game sets it in `open()`): a hand that the camera loses for up to 0.9 s still holds. `ptr.keen`: a loose pinch is enough, something lies under the hand. `linger(thing, dt)` takes what the hand rests on (`ptr.soft`), `release()` lets go of it, `marks()` the places with which a hand means something. `easyReach()` for painted worlds: a hand far away reaches the edges with less way. The colour of the player's hand is measured here while it is still.
  - `gl.js`: the stage. It draws in WebGL 2: the camera picture as a dimmed and lit room, sprites, light (`glow`, `shine`)
    and shadows. `under()` puts something behind all that is drawn already. `fingers()` and `cutOut()` are the old ways to put the player's hand in front of a thing, in the live picture, at places guessed ahead: a hand that moves tears holes. **Take `front.js` instead.**
    **Nothing may be drawn with for the first time while somebody plays**: the chip needs up to a second for a new program on a weak phone. `loadModel()`, `loadHand3d()`, `workshop()`, `openOutline()` and `openEdge()` see to that by themselves. A game that uses lines,
    `shine()`, `fingers()` or `cutOut()` calls `openInk()`, `openShine()` or `openFingers()` while it loads, and a program of its own gets `tryOut(p)` (or `rehearseAmong(p)` if it draws inside `models()`). `FIRST=1 node tools/stutter.js <id> 6 0` must list nothing after "opens".
  - `solid.js`: real 3D things (round fruit, balls, long things) made from formulas, whole or cut in two, all in one buffer and one picture. Use it for anything that turns.
    A skin may have holes: there the thing stays white whatever its dye, which is how letters get on balloons. `shape.uv` places the skin freely.
  - `model.js`: things made of many parts (`assets/jodo/*.bin`, made in `tools/jodo/`, a light version `_s.bin` for weak phones). `loadModel`, then `models(list)` draws all parts
    in one go with depth, light, shadow on a floor, glass, glow, see-through "ghosts" and a band of light. `bend` curls a flat part like paper (three numbers) or lays it on a circle (a fourth one: the train and its track). `casts: false` gets shadows and throws none. It has its own picture with smooth edges and lays it over the stage. `lens.far` is the distance of the eye,
    turnings are quaternions (`about`, `after`, `facing`). `skin: true` is the unseen finger inside a ring: it hides what is behind it and carries the shadow. `silver` and `gilt` are metals for jewellery (`steel` and `gold` mirror a dark room and look black on something small).
    `Q` may also be nine numbers, where the model's own x, y and z go: so a part gets the length and width of a real bone. A model with `grain` in its head has stone, brick, coal, ice, melon and the like, worked out for every pixel, and `heat` lets light through its cracks. `among` draws something flat between the parts, with depth.
    Give things that look the same the same `dye` and `glow` object, a new one is sent to the chip every time.
  - `gems.js`: cut stones. The light is followed through the real sides of the stone, split into colours. Loaded by itself when a model has stones (`gems` in its file). `smoke.js`: smoke, steam and dust, in front of a thing or behind it.
  - `lathe.js`: **everything that is turned on a wheel** (pots, plates, coins, the wheel, the table): the shape is one line from the foot over the rim down the inside, so it may change in every picture. `turning()`, `outlineOf(p, radii, height)`, `turnedThings([{ p, x, y, z, size, Q: leaning(0.3), kind: CLAY … }])`
    goes into `models([], now, { among })`. Rings of the potter's fingers, wet shine, glaze, fire, patterns that run round (`rows`), shadows and dark corners come from the line itself. `inRoom()` and `onScreen()` say where a place of a pot is.
  - `models(…, { keep })` keeps the picture instead of showing it, for `draw(keep, …)`: what stands still for a while is worked out once. The table of Matka does that, the game got half as fast again with it.
  - `ink.js`, `pen.js`, `shapes.js`: glowing lines, the smooth line behind the fingertip, and making rough shapes perfect.
  - `front.js`: **the player's own hand in front of what a game draws**, for games in the room (Aam Todo, Jodo, Ginti Rail). `openFront()` while it opens, `front(now, dt)` right after `begin(now)`, draw what lies behind the hand, `cutHand()`, draw what comes in front of it, at last `back(() => room(…))`. The camera is shown a moment late, and `ptr` is the hand of exactly that picture, so a held thing sits between the fingers one sees. `closeFront()` when it closes.
  - `mirror.js`, `outline.js`: for **things worn on the hand**. `mirror.js` shows the camera a moment late (80 to 200 ms), always the picture for
    which the hand is known, so nothing slips. `outline.js` then finds the real edges of fingers and arm in that picture, because the
    tracker's points lie 3 to 9 px beside the fingers. `fit` has the corrected points, widths, which side of every bone is seen, the arm, the
    colour of the skin and the light of the room. Not for games that need quick answers.
  - `mirror(now, dt, true)` doesn't draw the late picture but returns it, for games with a board or a table **in front of the room**: draw the things, then `cutHand()` (`edge.js`, needs
    `openOutline(await json("hand/naap.json"), false)`, `openEdge()` and `outline(worn, now, dt)`), then the picture inside `under()`. `lag` in `mirror.js` is `ptr` for the hand in the late picture: take that one for touching things, so that the finger is where one sees it. Carrom and Jodi Milao do all of it.
  - `learned.js`: **the app knows what a hand looks like.** A tiny network (20,000 numbers, 40 KB: `assets/hand/learned.bin`), taught with photographs of real hands (`tools/net`, its README tells how), says for every point of the late picture whether it is hand. It gets the hand turned upright, always of the same size,
    in 96x128 points: the colours next to the mean colour of the hand, what happens inside every point, and where the 21 points of the tracker are. All of it runs on the graphics chip, once per picture of the camera, in about 30 small draws. `handIn()` lays the answer on the screen, sharpens the edge with the colours of hand and
    room on both sides of it, and lets the arm go on to the edge of the screen. `frame()`, `prior()` and the layers are the same sums as in `tools/net`: whoever changes one changes both, `tools/net/same.js` compares them.
  - `edge.js`: what the games use of it. `cleanHand()` gives `{ t, box }`: a picture whose alpha is the hand, and where it lies on the screen (null: the phone can't do it, or no hand). `cutHand()` cuts it out of everything drawn so far. On a phone that can't, the lines of `silhouette()` (`outline.js`) do it.
    Colours alone were tried for weeks and can't do it: the bright side of a finger and a beige wall are the same colour.
  - `tips.js`: where the tip of every finger really is, found on the clean hand. Nails sit there.
  - `handlight.js`: games that show the **live** camera in a darkened room (Likho, Drawing, Design, Gubbare, Phal Kaato, Ball Uchhalo) call `handLight()` right after `room()`: a soft light in the shape of the hand takes the darkness away there, or a child doesn't find its own hand. It is pure shape from the tracker's points,
    with a soft rim that gets wider when the hand is quick. Looking at the colours was tried three times: bright spots of the room beside the hand, holes in the palm, flicker.
  - `cord()` in `gl.js`: a line with smooth edges on every phone. `line()` has hard ones.
  - `hand3d.js`: **the one hand of the app**, real skin, nails, folds and a sleeve, from the MakeHuman body (`tools/hand3d/`). Every hand that isn't the player's own in the camera picture is this one (the owner said in December that the drawn hands looked
    wrong and blurred). `newHand()`, a pose from `POSES` (25 numbers, so `mixed()` moves from one to another), `turned(h, yaw, tip, roll)`, `x`, `y`, `z`, `K` (px from the wrist to the first joint of the middle finger), `settle(h, joint)`: that joint (or the middle of two) lies at x, y;
    `reach(h, x, y, z)`: the arm comes from there; `drawHands([h])`, or `models(things, now, { among: hands([h]) })` between other things with real depth. `holding()` puts a stick into the fist, `h.glove` a batting glove on it, `h.ink` henna (`loadInk()`), `h.bare` shows more of the arm,
    `h.side = -1` is a left hand. `read()` turns the tracker's points into the same 25 numbers. Every corner works out its own shadow from the bones around it, so it costs little per pixel.
  - `demo.js`: that hand shows without words how a game goes: `demoHand` (a pinch), `demoPoint`, `demoSign` (a sign or a number), `demoWorn` (wears henna, rings, bangles, nails). It comes from the lower right and goes back there, it never fades like a ghost.
    Two hands on top of each other are a muddle: `demoPoint` makes way where the player's hand is. With `stay` it doesn't: then draw it before `cutHand()`, so that the player's hand lies in front of it (Carrom, Jodi Milao, Jodo).
    `myhand.js`: the same hand follows the player's own, for a **painted world** (until v57 in Patang; Cricket takes only which hand it is). Before that the player's hand was cut out of the camera picture (`own.js`, v35 to v45): it is never sharper than the camera, and the owner saw that.
  - `signs.js`: which fingers are stretched out (`straight`), for signs and for counting. The tracker's points in space are wrong about fingers it can't see, those in the picture about
    hands that lean over, so both have to agree. Try changes on `tools/fingers.js` and `tools/signs.js`.
  - `count.js`: how many fingers are up (`count.n`, `shows(n)` is 2 when it is sure, 1 when it may be, `which(n)` which fingers). A fist is never a number, only the absence of one.
  - `levels.js` with `progress.js` and `css/levels.css`: **levels, the same in every game** (since v45, the owner asked for them: without levels it did not feel like a game). The number and a bar with three stars at the top, a big number at the start with what is asked for, gold stars
    at the end, the next level by itself, a map. A game makes `levels(id, { name, begin(n) {} })`, calls `lv.open()` when it has loaded, `lv.frame(dt)` last in every picture and `lv.close()`. The bar is time that runs out (`lv.time(s)`, it waits without a hand and while `lv.hold`), or fills with points
    (`lv.earn([a, b, c])`, `lv.add(1)`), or loses stars by mistakes (`lv.keep()`, `lv.slip()`), or counts tries (`lv.count(all, three, two)`, `lv.spend()`). `lv.goals()` what is still to be done, with `stock` what is used up, with `rival` what the other one still has to do, `lv.rest(true)` no levels while two people play, `lv.lives()` how many mistakes are left. The first thing may come when `lv.ready`; `lv.paused` means the map is open: give the game a `dt` of 0.
    Ten levels are made by hand (`FIRST`), after them `plan(n)` works them out: the same number is always the same level. The function for `begin` is called `setUp`, because `begin` belongs to `gl.js`. Which level somebody has reached lies in localStorage (`shahzad.lv.<id>`) and shows on the home screen, where all stars together have a name too (`RANKS` in `home.js`) and the last game is one tap away.
    A game with several rows of levels gives `levels()` a function instead of the id (`() => ROWS[mode]`), and `lv.start(1e9)` begins the highest open level after a change of the row (Gubbare, Ginti Rail).
    `lv.got()` also counts things done right after one another and shows ×2, ×3 …, from the third on with a little time back (`calm: true` turns it off, `above` moves it up). `patience()` gives a phone that sees the hand late up to a third more time, `lv.late` tells a game how late (Cricket waits for the bat).
  - `tohfa.js`: the gifts: `THINGS` what is in the boxes one after the other (pictures of `assets/things`, lines of the voice packs), `EACH` how many stars, `box()` a box that opens, made of one picture cut in two along the rim of its lid. Kept in `shahzad.khazana`. `tohfa()` in `levels.js` shows it, and under the buttons how near the next one is.
  - `camWindow()` in `ui.js`: the camera in a small window, for painted worlds (Cricket, Patang), so that nobody thinks the camera is off.
  - `openMirror(play, fast)`: fast for games in which the hand has to be quick: the picture is less late and the hand in it is guessed up to 60 ms ahead.
  - `score.js`: big numbers, the crown for a record and the golden number at the end of a round (`trophy`).
  - `quality.js`: five levels. It guesses from the phone and follows the real frame times. While somebody plays it only goes down, never up, because the change can be seen. What fits is remembered for every game. `shahzad.fixed` in localStorage pins one level (tools and tests).
  - `parts.js` sparks, `sfx.js` sounds, `voice.js` spoken words (`say` one, `sayAll` several in a row), `ui.js` buttons that work in the air, `assets.js` loading.
- `js/games/likho.js` with `words.js` (which letters, words and pictures), `js/games/drawing.js`, `js/games/aam.js`,
  `js/games/phal.js` with `fruit.js` (shape, juice and size of every fruit), `js/games/ball.js` with `balls.js` (shape, weight and bounce of every ball),
  `js/games/jodo.js` (the building) with `vahan.js` (`THINGS`: parts, places, order, colours, words; and what every finished thing does. **A new thing to build** is a model from `tools/jodo/`, one entry there and one
  icon in `jodo.js`. `FIRST` and `plan()` what a level asks for, `load()` brings the models before they are needed), `js/games/robo.js` (the crushing: `THINGS` says how big, how hard and how many pieces, `FIRST` and `plan()` the levels, `sign()` a thing as a small icon) with `dastana.js` (**a robot's glove on the player's own hand**: `follow()` lays the bones
  through the measured points, `grasp()` closes the robot's fingers around `hold` only until they touch it, `stand()` is a hand that isn't there, `rubber()` the black glove between the parts, `parts()` and `gleam()` draw it), `js/games/gubbare.js` (`PLAY` the three rows, `WORDS` words whose thing has a picture, `plan()`) with `balloon.js` (shape, colours and thread, also used by the ball game) and `glyphs.js` (letters as neon, also used by Likho),
  `js/games/sajao.js` with `mehndi.js` (a net over the hand that carries the design, shaders for wet, dry and gold henna) `chudi.js` (bangles
  as rings in space, the sets, how they slide), `anguthi.js` (rings: `SETS` says which ring sits on which finger, `lie()` how every finger bone lies in space, the butterfly, the snake; loaded only when wanted) and `nakhun.js` (nails: a piece of a tube around the last finger bone, worked out for every pixel, the looks
  in `LOOKS`, their pictures `assets/khel/n_*.webp` from `tools/nakhun`); `WHOLE` in `sajao.js` are the whole looks of Dulhan,
  `js/games/patang.js` (`plan()`: what a level asks for, `rains()`, the giant kite in `newBig()` and `ROPES`) with `kites.js` (twelve paper kites painted as dye masks, all drawn in one go, their light at each time of day, the strings and where
  two of them cross), `js/games/patthar.js` (the round as phases: count, read, fight, hurt; `ROBOTS` how fast, `HABIT` what they like to play, `FIGHTS` what the things do as a function of time) with `haath.js` (**the robot's hand for every game against the robot**: `POSES`
  in degrees, springs in the fingers, `burst` and coming together again), `js/games/rail.js` (`FIRST` what the wagons ask for, `wagon()` every kind of wagon; the train as phases: come, ask, drop, sum, go, curl, party, uncurl, leave, gone; `at(n)` where every wheel and wagon is, straight or in the ring; the model comes from `tools/jodo/rail.py`), `js/games/carrom.js` (the turns as phases: set, mine, roll, after, robot, end; `LEVELS` how well the robot plays) with `nishana.js` (**the levels**: `FIRST` and `SHAPES` are the figures, `SHOTS` how many shots, worked out by `tools/carrom/nishana.mjs`), `takhta.js` (the board without any picture: how pieces slide and knock, the line that shows the way, `began()` the place where a hand began to pull back, the little help while aiming, how the robot thinks; change it with `tools/carrom/tune.mjs`), `js/games/jodi.js` (pairs, the turns as phases: deal, mine, look, robot, end; `players()` who is there, `chosen()` what is on the cards) with `patte.js`
  (**cards as enamel plates**: all of them in one draw call among the parts of the robot's hand, `fronts()` paints what is on them into one picture) and `yaad.js` (without any picture: how the cards hang so that a hand reaches every one, `level()` what every level asks for, `LEVELS` how well the robot remembers), `js/games/cricket.js` (everything in metres, the view has the same numbers as the painted ground in `tools/art/maidan.py`).
  `js/games/matka.js` (the pot as phases: lump, shape, paint, dry, fire, show, won, flop, free; `onWheel()` where a finger is beside the wall, `onPot()` where it is on the front of the pot; `shows()` what every pot does at the end) with `mitti.js` (**without any picture**: `POTS` the ten shapes, `DYES`, `ROWS` the patterns, `press()` how clay gives way, `settle()` what is right, `plan()` the levels).
  A game's pictures sit in one sheet `assets/khel/<game>.webp` (`sheet()` in `assets.js`, made by `tools/art/khel.sh`), so
  that everything is drawn in one go. Sizes are for a phone 412 px wide, times `U`.
- `js/keyboard.js`, `js/robot.js`, `js/glass.js` (the breaking screen): the older modes, with `enter()`, `exit()`, `frame()`.
- `assets/`: `things/` objects, `voice/` one mp3 and one index per pack, `letters.json` the letters as pen strokes.
  `assets.js` keeps them on the phone. **A changed file needs a new name or a higher `PACK` there**, or phones keep the old.
- Layers, back to front: camera 0, stage or 3D 1, mode 2, `#fx` drawing 3, buttons and top bar 5, glass 6.
- `gallery.html`: old robot designs. The app doesn't use it.

`window.__hand.inject(pose)` feeds a hand pose through the same path as the camera. With `window.__demo = true` the real
tracker isn't loaded. `tools/test.js` has ready-made poses.

## The Android app around it

`android/` is a WebView around the site. It tries GitHub Pages, then jsDelivr, then raw GitHub, then its own last copy.

- `vendor/`, `icons/` and the hand model always come from inside the APK, so changing those needs a new APK. New libraries
  and fonts go into `assets/`.
- It gives webp and mp3 files no type, so load them through `assets.js`. It has no file saving, no sharing, no
  `speechSynthesis`, and the screen stays upright. Those wait for a new APK.
- `Shahzad.apk` is version 4.0. The key that signed it is lost, so a new APK can't update the installed one: the owner
  would have to uninstall and install once. If it must be: make a new key, pass it with `SHAHZAD_KEYSTORE` and
  `SHAHZAD_KEY_PASS` (never rely on the password in `build.gradle`, it is public), give the owner the key file and password
  to keep, raise `versionCode`, and add `../assets` to the copy line in `android/build-apk.sh`, because the pictures are not
  inside the APK today. The Android SDK isn't installed on cloud machines.

## Mistakes already made once

- `const blast = <element>` in `robot.js` hid the imported `blast()`, and the robot didn't break for five versions. The
  sound is imported as `blastSound`.
- A pointing hand counted as a fist and set off the burst. Test `hand.sign`, not how many fingers are curled.
- The tracker often loses a fist seen from behind. That is why "open, gone, open" within 2 seconds also bursts.
- A pointing or open hand can read as pinched for a moment. `ptr.grab` waits for it to be seen more than once.
- On a cheap phone the finger is seen about 10 times a second. Straight lines between the sightings turned a heart into a
  polygon, so lines go through `pen.js`. Test with few sightings, not only with the smooth scripted hand.
- After choosing a colour in the air, the way from the button to the paper was drawn too. The finger has to rest first.
- Working out a whole line again on every frame got slower the longer it was. `growing()` in `ink.js` only does the end.
- A deleted mesh that was drawn again showed garbage on the whole screen. Set it to null where it is dropped.
- Light that is added on light burns out to white. `DIM` and `layLight` in `gl.js` keep the colour.
- A gradient per particle was slow on the phone. Particles are sprites with fixed limits.
- A minimum frame rate in the camera request makes some cameras fail.
- Repeated jsDelivr purges get this machine blocked for a while (HTTP 429). `release.sh` purges each file once.
- Hands pass fast and close by things on their way to one of them. Only a real slap may move a thing, or the thing swings
  away before it is grabbed.
- The skeleton of a fast hand runs ahead of the camera picture. Skin colour read at that moment is the colour of the wall, and
  a piece of the room showed up in front of the stadium. That is why the colour is measured while the hand is still.
- The voice model leaves out a nasal vowel written as one ready-made letter: "kahan" became "kaha". Phonemes go through `unicodedata.normalize("NFD", …)`,
  as `pack.py` and `ask.py` do. The released pack `hindi` still says ञ without its ending.
- Buttons at the bottom were pressed by a hand that only rested there (seen in the tests). Buttons that change the game go to the top left.
- All spoken words come from one voice, `hf_beta` in `tools/voice/pack.py`. One pack was made with another by mistake.
- The tracker misreads the back of the rendered hand in `tools/art` when it points: it puts the fingertip too low. The palm
  side is read right (`FRONT=1`), so use that one, and don't tune the app to the other.
- `cast` is a reserved word in shaders, like `sample`, `filter`, `input` and `common`. The app showed nothing at all, only the console said why.
- Every jingle of the bangles was built from two dozen oscillators. On a slow phone that took a third of each picture. Sounds that come many
  times a second go through `baked()` in `sfx.js`. After any new game run `tools/speed.js <id> 6 0`: our own code should stay under 10 ms. Then `tools/stutter.js <id> 6 0`: no long picture after the game has opened.
- The tracker's points on the thumb don't lie in its middle, but 5 to 9 units beside it, and `fit.pts` keeps that. What goes around a finger needs `middle()` in `nakhun.js`.
- Slopes from `dFdx` of a picture come in blocks of 2×2 pixels: a jagged shine. Take the difference of two places of the picture.
- A fingertip was searched for by how much the colour differs from the finger. Dark skin shades too much, fair skin has a bright rim. What counts is how far a colour is on the way
  from the finger to the wall (`outline.js`, try changes with `tools/rows.js` and `tools/art/tips.py`).
- Three films with the real tracker at once are too much for a cloud machine: the hand is lost and the pictures show nothing. Two are fine.
- Two round windows side by side on the rocket's capsule looked like the eyes of a face. One window, turned to the viewer.
- Weak phones got no smooth edges on the models, and thin parts turned into dotted lines. Four samples per pixel cost next to nothing there, so every level has them.
- The finished car ran out of the picture when it turned. The camera steps back before it drives, and it is steered to stay in sight.
- Things that happen "once from this moment on" (the boosters fall off) happened on every picture. Give them a step number.
- A thread thinner than a pixel falls into dots on weak phones. `dor()` keeps it one pixel wide and makes it paler.
- The hand was cut out of the newest camera picture, but the bones come from an older one: a fast hand brought pieces of the curtain along (`own.js` came from that).
- The player's own cut kite fell straight into the hand that had held it, so nobody ever lost one. It sails to the side now.
- A see-through ground let the real hand shine through as a ghost behind the one that was cut out and moved. A painted world has to be opaque where the hand is.
- Stone, paper, scissors was read from the tracker's points in space: from the back of the hand every V was "paper" (6 of 16 rounds right). Now 16 of 16 from both sides, see `signs.js`.
- A test hand must stand where its string really crosses the other one. A test that waits for something that can't happen fails now and then and looks like bad luck.
- Skin was told from the wall by red and green alone. Fair skin before a yellow wall differs in blue. Try light, dark and dim (`outline.js`).
- Fingers were counted in the camera picture by the colour of the skin. A wall or a curtain of that colour made fingers out of nothing. Only the tracker's points count now (`count.js`).
- A fist between two numbers was taken for a "1" by the back camera, because a folded finger looks a little stretched from behind. `shows()` wants at least one finger that is surely up.
- A number at the beginning of a spoken line comes out blurred ("tin ungliyan" sounded like "kin"). The line gets something in front that is cut away again, see `tools/voice/lead.py`, or simply begins with another word.
- The hand in front of the train was a copy of the camera picture with one darkness for the whole hand: a pale patch at the wrist, and nothing at all on the weakest phones. `cutOut()` in `gl.js` came from that.
- The light version of a model was made by one number for all parts. The rails lost their joints and the ring got corners, the wheels kept more than anyone can see. Look at what one picture draws, not at the size of the file (`lows` and `keep` in `kit3d.py`).
- Some tests failed now and then, and it was called bad luck for weeks. The scripted hand changed its shape within a millisecond, that was taken for a speed of thousands of pixels, and the grab landed
  outside the screen. A new shape is no movement now (`jump` in `inject()`). When a test fails sometimes, write down every picture around that moment and look for the reason.
- Two tests of the robot counted milliseconds: open hand for 700, away for 400. When the machine was busy one picture took 800, so the robot never saw the open hand. A test asks the app what it has seen (`burstAt()`), it doesn't count time.
- Throws missed the basket although they were aimed well: the speed was taken from the places guessed ahead of the hand, up to three times too fast. It comes from real sightings now (`pace()` in `pointer.js`).
- The shadow of a high stone fell far away on a finger that lay sideways and looked like a stain. It fades with the distance from the ring.
- A test asked "are the new rings on?" before they were loaded, and the old ones answered. Ask for the thing itself (`rings().set`), not for the number of the button.
- Lines drawn with `stroke` in an icon also go around what is filled, because the buttons set a line width. A hole in a filled shape needs `stroke="none"`.
- A fast fist jumped right over the melon between two pictures and hit nothing. What is hit by a hand is measured along its whole way since the last picture, and so is its speed (`things()` in `robo.js`).
- How long a lost fist is waited for was worked out again on every picture, from what was left to do, so the end came nearer and nearer and the fist let go just before. Such a time is fixed once, when it begins.
- Painted bands on a model vanished or got ragged edges in its light version, because the corners between two colours were taken away. Give such parts a higher number in `lows`. A thin sticker needs `o['sticker']=True`, or it gets a dark rim.
- The hand in front of the carrom board was cut out of the live camera picture, and a fast hand dragged pieces of the curtain along. The camera is shown a moment late there and the hand is cut along its measured edges.
- Pulling the striker back to one side dragged it along the line, because sliding and pulling were told apart only by how far down the hand was. `began()` in `takhta.js` now looks back over the way of the hand for the place where it began to go down.
- In a dim room, and in the tests, one picture of the late camera stays for several frames. `lag` stands still for that time, and it looked as if the hand rested in the middle of its pull. Count only new pictures (`worn.at` in `mirror.js`), never frames.
- The robot worked out two shots in every picture. One takes up to 1.2 ms here and six times as long on a weak phone, so it thinks one shot per picture now. Whatever thinks for long is cut into pieces that fit into one picture.
- `outline.js`, `model.js` and `mirror.js` worked out the same roots, powers and weights thousands of times per picture. They come from tables now, with the same results. Before calling a phone too slow, look with `TREE=30` for what is worked out again and again.
- A rim of room showed around the hand in front of the board while it moved. It looked like a wrong time, but with the exact times of the pictures it was just as far off: the tracker itself is 3 px wrong, another way in every picture. So the edges are looked for in the shown picture (`edge.js`), which halved the rim.
- Three ways to do that were worse: the colour deciding for every pixel (ragged edges), every point of the outline looking alone (dents wherever the wall has a pattern), and the colours along a side averaged before comparing (a white and a brown piece of wall together look like skin). Compare first, then average.
- What is hand and what is wall in a test film was first worked out from the difference to the empty room. Skin and wall have the same colour in places, so it was wrong. The one who makes the film writes the truth down (`carrom_*_mask.json`).
- Tests that swing or throw only once failed on a busy machine, because a picture that takes 300 ms swallows the swing. They try up to four times now, like a person.
- A striker that hits a piece straight into a pocket falls in after it. A test needs a shot from the side.
- `models()` built its programs, and only then drew what was waiting in the queue. Building them makes the queue forget its picture, so the first picture after opening showed the wrong one spread over the whole screen. Send off what is waiting (`flush()`) before anything that ends in `forget()`.
- In Jodi Milao the drawn hand came back after a few seconds without a hand, and the cards were dealt anew. Whoever put the hand down to think lost everything they had remembered. Once somebody has played, a game waits, and what it shows never touches theirs.
- The lowest row of cards hung where a hand that points there is below the edge of the camera's picture, and the tracker saw nothing. Things to be touched stay above 0.62 of the height of the screen (`wall()` in `yaad.js`).
- A finger seems to rest on every second picture, because the tracker is slow. Whether it rests is measured by how far it is ahead of a point that follows it slowly, not by its speed between two pictures (`players()` in `jodi.js`).
- An open card at the edge of the screen was cut off: it comes nearer, and what is nearer is larger and moves outwards. Work out its place with the perspective, not from its place on the wall.
- Chromium's camera from a file needs a whole path. One with `..` in it gives no picture at all, and the app says that the camera did not start.
- On a slow phone the picture stood still for 0.4 to 0.9 seconds just when the hand came up for the first time, in nearly every game. A program is built when it is linked, but the chip gets it ready only when something is drawn with it. Whatever is needed later is
  drawn once while the game loads, far too small to be seen (`warm()` in `gl.js`). The average speed never showed it, so look for single long pictures too (`tools/stutter.js`).
- A buffer for reading (`PIXEL_PACK_BUFFER`) stayed bound after it was made. From then on every `readPixels` into an array fails without a word. Unbind it in the same line.
- The dark places under the snake ring stayed on the finger while the snake crawled on. A shadow that belongs to something that moves gets its place from it, every time.
- Rings stood on a closing fist for a moment, because two smoothings came one after the other and their delays add up. Decide with what was measured, and smooth only what is shown.
- The hands that showed how to play were painted pictures without nails, and one ended in a cut stump. On a big sharp phone they looked like plastic, next to things in real 3D. The owner noticed at once. Look at every new picture at the size and sharpness of a real phone (`tools/look.js` with 412x915 and a scale of 2).
- A game that only draws the hand built all programs of the 3D parts too, half a second on a weak phone. `models()` without things builds only what it needs (`few`).
- The hand was asked for while a game opened, but nobody waited for it, so the picture stopped for a moment right after the cover had gone. The cover waits for everything of the hand now (`handComing()`).
- The giant kite of Patang could not be beaten by a slow player: the damage of its strings healed between two swings. What somebody has reached stays, and `tools/play.js` has to win every level as a child before it goes live.
- A hand that passed over the button "next" stopped the next level for good, because nothing started the ring again. What a hand can stop by accident has to go on by itself.
- Two sets of cards were asked for one right after the other, and the second one closed the pictures the first one was still painting with. Whatever waits for a file asks afterwards whether it is still wanted (`newest` in `patte.js`).
- The shots a level of Carrom gives were first guessed as "one per piece and two more". A child would have lost nearly every one of them. Such numbers come from hundreds of tries by a player that aims as shakily as a hand in the air.
- Short English words spoken alone by the Hindi voice were blurred ("duck" was heard as "jag"). Inside a short sentence ("ye hai duck!") every one is clear.
- In Gubbare a wrong balloon that drifted into a resting finger, or that the hand only passed, counted as a mistake. A robot player found it: whatever costs something must have been meant (`came` in `hands()`).
- Tests that waited 9 seconds for something failed when three of them ran at once. A game's own clock goes 0.05 seconds per picture at most, so on a busy machine 9 seconds are less than 2 in the game. Wait long (25 s) for what surely comes, it costs nothing when all is well.
- In Aam Todo, Jodo and Ginti Rail single fingers were cut out of the live camera picture at places guessed ahead. A hand that moved tore holes into the mango it held and dragged the curtain along, and nobody had seen it, because the test films were as blurred as an old camera.
  Look at a game with a film as sharp as a phone's camera (`tools/handfilm.js`, 720x1280) and at the size of a phone (`SCALE=2.625 tools/still.js`). On a computer without a graphics chip the tracker is late by half a second then: `SLOW=4 tools/still.js` lets film and app run four times slower.
- The cut-out went back early when the hand was below the edge of the screen and left the blending off, so everything after it was drawn as opaque squares for a moment. Whoever changes a state of the chip puts it back on every way out.
- A throw fell short as soon as `ptr` was the hand of the late picture: that hand was still speeding up. How fast something flies comes from the newest sighting (`pace()`), not from the picture.
- A tracker that needs longer than the late picture may wait has not lost the hand. `mirror.js` said so, and the hand came and went ten times a second on a slow machine.
- A row on a pot was painted lower than the finger was, and a robot that aimed at the row never hit it. The place had been worked out in the middle of the pot, but a brush touches its front, which lies lower on the screen when one looks from above (`onPot()` in `matka.js`).
- Grain, boards and shadows of a wooden table were worked out for every pixel in every picture, although nothing on it moved. That took more than the pot. Ask of everything large: does it have to be new every time?
- The same program with another setting of depth or blending is a new program for the chip: half a second more on a weak phone while a game loads. Something simple (glass) gets a small program of its own.
- Clay that was right stopped just before the line when the finger left it, because it only went on while it was held. A test that failed one time in two showed it.
- The camera was asked twice and then given up. Phones say no for a moment all the time (another app has just let go of it), some hand over a camera without a picture, and one that stops later came back only if the tracker ran. Eight of twelve such cases ended in "Camera start nahi hua" or a black screen.
- In Jodo the glow could lead a wheel to its place on the far side of the car, where nothing snaps in, and level 4 never ended. A place that can't be seen doesn't count while another one can. A robot player found it: run `tools/play.js` several times per level, a fault that comes one time in three is easily missed.
- On the way from an open to a pointing hand the fingers look closed for a moment. Robot took that for a fist, and the next open hand blew up the whole suit. The same when the hand simply left the picture at the side.
- Somebody who played well waited ten seconds after every level and played for six. Look at the time between two levels, not only at the levels (`tools/khiladi/pace.js`).
- One single picture in which the fingers looked open dropped what was held: on a slow phone three of ten things fell out of the hand, and everybody thought they had done something wrong. Letting go wants two sightings now, or a hand that is clearly open (`track()` in `pointer.js`).
- A fist that opened flung the mango aside at 700 px a second: the place of the grip jumped from the knuckles to the thumb. After a fist the knuckles count for a quarter of a second more.
- Resting on a thing takes it, so a mango that had just been thrown was caught again by the very hand it flew past. Nothing is taken for 0.7 s after letting go, and nothing that flies.
- `ptr.keep` was set at the top of a game's `open()`, and a line further down `openMirror()` put it out again (`handOf()` resets the pointer). So in Aam Todo, Jodo and Carrom things still fell out of the hand, half of them in Jodo, and only a player with a bad camera (`PHONE=bad`, `pakad.js`) showed it. After such a repair measure every game it is meant for.
- A pointing hand seen from its edge, as when somebody writes with the phone in the other hand, was read as "point" 38 times of 100, from far away 11 times: the tracker took the one finger it saw for the little one, and the games saw an open hand or a grab. Nobody had noticed, because all films showed the palm or the back.
  `alone()` in `core.js` gives the finger its right name, and a small hand is looked at from near (`closer()` in `track-worker.js`). Pinching seen from the edge is still right only 65 to 75 times of 100: the resting hand helps there.
- The tracker puts its last point of a finger into the middle of the pad, 7 to 14 of 100 (palm = 100) before the end. Matka took it for the tip: a robot that sees the hand as the camera does never reached the rim of the pot and lost every level. `tipOf()` in `pointer.js` gives the very end (`ptr.x`, `ptr.y`, `lag.tip`). Robot and Air Keyboard still take the point itself, they have been practised.
- A hand seen exactly from its edge is beyond the tracker: one look in three takes another finger for the first one, the big model too. Rules that allow more in `alone()` spoil pinching, holding on to the last place doesn't help either (tried 2 January 2027).
- A pinched hand that moves let go of things: blurred in the camera's picture, its fingers look open for up to three sightings running, about 0.4 times a second. With the front camera (or a left hand) a child lost the mango 9 times of 10, and no test with a scripted hand could show it. Now open looks add up until it is sure (`LOOSE` in `pointer.js`): none of them fall. Measure the grip with `ASLI=1` and with `FRONT=1`, not only one of both.
- Drawings vanished by themselves: an open hand that rested after a line pressed the bin in the air, and a finger that drew quickly was seen as an open hand for a moment now and then, left and right, which is how one wipes. Now only a pointing finger presses the buttons there, the bin takes twice as long, and nobody waves who has just pointed. `tools/khiladi/rekha.js` counts the lines that are left. What wipes or costs something is tried with the real tracker.
- People hardly open their fingers to let go, and a mango stuck to the hand over the basket: the first one of a level took up to 12 seconds. Where there is only one thing to do with what is held (over the basket, near its place), the game does it by itself as soon as the hand waits there.
- A lost hand that is kept for 0.9 s is right for carrying and wrong for Cricket: the ball didn't wait for the hand any more. Such a thing is switched on by the games that need it (`ptr.keep`).
