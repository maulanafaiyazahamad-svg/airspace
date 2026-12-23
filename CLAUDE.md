# Shahzad

A camera app for Android. The back camera sees the user's hand, and the hand controls three modes: Air Keyboard,
Robot and Shakti. The code is plain HTML, CSS and JavaScript modules, with no build step.

**`main` is live.** The app on the phone loads its code from this repo and reloads itself within minutes of a push.
Unfinished work goes on a branch named `wip`.

This repo is public: no personal details, keys or passwords. The owner's notes (what they want, what they like, what
is going on right now) are in the private repo `maulanafaiyazahamad-svg/Research-ideas`. If it isn't attached yet,
attach it with `add_repo` and read its `CLAUDE.md` before you start.

## Commands

    node tools/test.js            plays the real app with a scripted hand, in about a minute
    node tools/test.js robot      only the tests with "robot" in the name
    node tools/test.js --live     the same tests against what phones get now
    tools/release.sh --check      is the live site the same as this copy?
    tools/release.sh              test, push to main, wait until it is live

To release a change: edit, bump `js/version.js` ("v26"), commit, run `tools/release.sh`.

The tests save a picture after every step and print where. **Look at the pictures.** They show whether something looks
good, which no test can. They don't cover a real hand in front of a real camera, speed on a phone, or sound, so say
that when you report. A new account's network settings may block `maulanafaiyazahamad-svg.github.io`,
`purge.jsdelivr.net` and `cdn.jsdelivr.net`. A release works without them, only the confirmation is missing.

## Rules the owner set

- Gestures stay exactly as they are. They have been practised.
- Show a picture of a new look, as it will be in the app, before it goes live. A sheet of drawings is not enough: a
  hand design picked from one was disliked once it was in the app, and was undone.
- It should look dangerous and professional, never like a demo or a cartoon. Original designs only, no film characters.
- Nothing to read on a mode's screen: no hints, no labels. Text elsewhere is simple Hinglish, without foreign words.
- `assets/robot/*.png` is the owner's own picture, cut into six parts. Use it unchanged.
- The robot moves only when the hand moves it: no swaying, no reacting to the phone's tilt.
- Sound is one big hit, then silence. `laser()` in `robot.js` returns silence on purpose, and `rumble` and `hum` in
  `core.js` are unused. Leave it so.
- The name SHAHZAD always appears whole. The app opens on the back camera every time.
- Updates arrive by themselves. Reinstalling is the last resort.

## Gestures

| Mode | Hand | What happens |
|---|---|---|
| Air Keyboard | pinch over a key | types it. The key hovered longest in the last 160 ms counts. On ⌫ a held pinch repeats |
| | fist, held 0.4 s | carries the keyboard |
| | pinch on the text box | carries the text box |
| | keys ◈ and ◐ | change skin (hacker, clean) and colour |
| Robot | open, fist, open | bursts, and the screen glass breaks |
| | point at a limb, 0.25 s | the limb comes off. The chest only sparks |
| | V | laser, cuts a limb in about half a second |
| | pinch a limb / the chest / empty space | rip it off and throw it / move the robot / turn it |
| | (nothing) | it rebuilds itself 3.6 s after the last break |
| Shakti | open, fist, open | a charged orb flies off and explodes, and the screen glass breaks |
| | fist from the start, held | black hole. Opening the hand sets off the supernova |
| | point / pinch | writes with light / vortex, bursts on release |
| | V / index and little finger / three fingers | lightning / fire / shield |

## Code

- `js/core.js`: camera, light meter and torch, MediaPipe tracking with a watchdog that restarts it, the `hand` object,
  `drawHand`, all sounds. `hand.sign` (open, fist, point, v, rock, three, other) and `hand.pinched` are what the modes
  read. A sign needs two frames in a row, and the pinch thresholds adapt to each hand.
- `js/keyboard.js`, `js/robot.js`, `js/power.js` (Shakti): one mode each, with `enter()`, `exit()` and `frame(now)`.
- `js/glass.js`: `shatterScreen(x, y, power)`, the breaking screen.
- `js/main.js`: home screen, switching modes, the update check every 30 s. `window.shahzad` holds the modes, and
  `shahzad.robot.debug()` shows the robot's state.
- Layers, back to front: camera 0, 3D 1, mode 2, `#fx` drawing 3, top bar 5, glass 6.
- `gallery.html`: old robot designs. The app doesn't use it.
- `android/`: a WebView around the site. It tries GitHub Pages, then jsDelivr, then raw GitHub, then its own last copy.
  `vendor/`, `icons/` and the hand model always come from inside the APK, so changing those needs a new APK.

`window.__hand.inject(pose)` feeds a hand pose through the same path as the camera. With `window.__demo = true` the real
tracker isn't loaded. `tools/test.js` has ready-made poses.

## Mistakes already made once

- `const blast = <element>` in `robot.js` hid the imported `blast()`, and the robot didn't break for five versions. The
  sound is imported as `blastSound`.
- An error inside `frame()` stops the drawing loop for good. The robot returns early until its pictures have loaded.
- A pointing hand counted as a fist and set off the burst. Test `hand.sign`, not how many fingers are curled.
- The tracker often loses a fist seen from behind. That is why "open, gone, open" within 2 seconds also bursts.
- Closing an open hand made an orb instead of a black hole. The orb goes back to 0 when the hand leaves.
- A gradient per particle was slow on the phone. Particles are cached sprites with fixed limits, and Shakti draws at 1x.
- A minimum frame rate in the camera request makes some cameras fail.
- Repeated jsDelivr purges get this machine blocked for a while (HTTP 429). `release.sh` purges each file once.

## The APK

`Shahzad.apk` is version 4.0. The key that signed it is lost, so a new APK can't update the installed one: the owner
would have to uninstall and install once. Avoid it unless something in `android/`, `vendor/` or the model must change.
If it must: make a new key, pass it with `SHAHZAD_KEYSTORE` and `SHAHZAD_KEY_PASS` (never rely on the password in
`build.gradle`, it is public), give the owner the key file and password to keep, raise `versionCode`, and add
`../assets` to the copy line in `android/build-apk.sh`, because the robot's pictures are not inside the APK today. The
Android SDK isn't installed on cloud machines.
