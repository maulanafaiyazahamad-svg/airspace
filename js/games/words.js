// What there is to write. "letter picture": the picture is assets/things/<picture>.webp.
const list = (s) => s.split("|").map((w) => { const [g, pic] = w.trim().split(" "); return { g, keys: [g], pic, say: g }; });
const digits = (a, b, pics) => Array.from({ length: b - a + 1 }, (_, i) => { const n = a + i; return { g: String(n), keys: String(n).split(""), pic: pics[i % pics.length], count: n, say: String(n) }; });
export const SETS = {
  abc: { voice: "abc", items: list("A apple|B ball|C cake|D duck|E elephant|F football|G grapes|H horse|I icecream|J jug|K kite|L lemon|M mango|N nest|O orange|P pencil|Q crown|R robot|S ship|T tomato|U umbrella|V vase|W watermelon|X xylophone|Y yoyo|Z zip") },
  small: { voice: "abc", items: list("a apple|b ball|c cake|d duck|e elephant|f football|g grapes|h horse|i icecream|j jug|k kite|l lemon|m mango|n nest|o orange|p pencil|q crown|r robot|s ship|t tomato|u umbrella|v vase|w watermelon|x xylophone|y yoyo|z zip").map((w) => ({ ...w, say: w.g.toUpperCase() })) },
  swar: { voice: "hindi", items: list("अ anar|आ mango|इ imli|ई eekh|उ gift|ऊ oon|ऋ vriksh|ए ek|ऐ ainak|ओ okhli|औ auzar|अं grapes|अः") },
  vyanjan: { voice: "hindi", items: list("क kamal|ख kharbuja|ग gamla|घ ghadi|ङ|च chammach|छ umbrella|ज jug|झ jhoola|ञ|ट tomato|ठ thappa|ड dibba|ढ dhakkan|ण|त watermelon|थ thermos|द doorbeen|ध dhanush|न nariyal|प kite|फ phool|ब duck|भ bhutta|म matar|य rocket|र robot|ल lattu|व vriksh|श sher|ष shatkon|स apple|ह elephant|क्ष|त्र tribhuj|ज्ञ gyan") },
  ginti: { voice: "ginti", items: digits(1, 20, ["mango", "apple", "ball", "kite", "phool", "lemon", "football", "lattu", "tomato", "orange"]) },
};
