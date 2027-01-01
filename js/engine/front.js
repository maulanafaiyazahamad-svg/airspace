// The player's own hand in front of what a game draws, for games that play in the room (Aam Todo, Jodo, Ginti Rail). Before, single fingers were cut out of the live camera picture at places guessed
// ahead: a hand that moved tore holes into whatever it held. Here the camera's picture is shown a moment late (mirror.js), so the tracker knows where the hand is in it, its edges are measured
// (outline.js, edge.js), and ptr is the hand of exactly that picture. So a held thing sits between the fingers that are seen, and nothing slips.
//   open:  await openFront();     close:  closeFront();
//   frame: begin(now); front(now, dt); … what lies behind the hand …; cutHand(); … what comes in front of it …; back(() => { … light in the air …; room(0.3, lights); }); end();
import { stage, draw, under } from "./gl.js";
import { openMirror, closeMirror, mirror, worn } from "./mirror.js";
import { openOutline, closeOutline, outline } from "./outline.js";
import { openEdge } from "./edge.js";
import { json } from "./assets.js";
export { cutHand } from "./edge.js";

let pic = null, on = false;
export async function openFront() { on = true; pic = null; openMirror(true); const [n] = await Promise.all([json("hand/naap.json"), openEdge()]); if (on) openOutline(n, false); }
export function closeFront() { on = false; pic = null; closeMirror(); closeOutline(); }
/** First in every frame, right after begin(). */
export function front(now, dt) { pic = mirror(now, dt, true); outline(worn, now, dt); }
/** Behind everything: fn draws from front to back (light in the air, then the darkness of the room), behind it comes the camera's picture. */
export const back = (fn) => under(() => { fn?.(); if (pic) draw(pic, stage.W / 2, stage.H / 2, stage.W, stage.H); });
