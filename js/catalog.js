// Everything on the home screen, in order. To add a game: write js/games/<game>.js with open, close and
// frame, put its picture in assets/tiles/<id>.webp, and add one line here. Nothing else needs to change.
export const SECTIONS = [
  { name: "Likho", items: [
    { id: "abc", name: "A B C", game: "likho", opt: { set: "abc" }, wide: true },
    { id: "swar", name: "अ आ इ", game: "likho", opt: { set: "swar" } },
    { id: "vyanjan", name: "क ख ग", game: "likho", opt: { set: "vyanjan" } },
    { id: "ginti", name: "1 2 3", game: "likho", opt: { set: "ginti" } },
    { id: "small", name: "a b c", game: "likho", opt: { set: "small" } },
  ] },
  { name: "Banao", items: [
    { id: "drawing", name: "Drawing", game: "drawing", wide: true },
    { id: "design", name: "Design", game: "drawing", opt: { sym: 8 }, wide: true },
    { id: "matka", name: "Matka", game: "matka", wide: true },
  ] },
  { name: "Sajo", items: [
    { id: "dulhan", name: "Dulhan", game: "sajao", opt: { start: "all" }, wide: true },
    { id: "mehndi", name: "Mehndi", game: "sajao", opt: { start: "mehndi" }, wide: true },
    { id: "chudi", name: "Chudi", game: "sajao", opt: { start: "chudi" }, wide: true },
    { id: "nail", name: "Nail", game: "sajao", opt: { start: "nail" }, wide: true },
    { id: "anguthi", name: "Anguthi", game: "sajao", opt: { start: "rings" }, wide: true },
  ] },
  { name: "Khelo", items: [
    { id: "jodi", name: "Jodi Milao", game: "jodi", wide: true },
    { id: "carrom", name: "Carrom", game: "carrom", wide: true },
    { id: "robohaath", name: "Robo Haath", game: "robo", wide: true },
    { id: "patang", name: "Patang", game: "patang", wide: true },
    { id: "patthar", name: "Patthar Kaagaz", game: "patthar", wide: true },
    { id: "rail", name: "Ginti Rail", game: "rail", wide: true },
    { id: "jodo", name: "Jodo", game: "jodo", wide: true },
    { id: "aam", name: "Aam Todo", game: "aam", wide: true },
    { id: "phal", name: "Phal Kaato", game: "phal", wide: true },
    { id: "ball", name: "Ball Uchhalo", game: "ball", wide: true },
    { id: "cricket", name: "Cricket", game: "cricket", wide: true },
    { id: "gubbare", name: "Gubbare", game: "gubbare", wide: true },
    { id: "robot", name: "Robot", mode: "robot" },
    { id: "kb", name: "Air Keyboard", mode: "kb" },
  ] },
];
export const find = (id) => { for (const s of SECTIONS) for (const e of s.items) if (e.id === id) return e; return null; };
