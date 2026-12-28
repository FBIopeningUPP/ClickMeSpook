const UPGRADES = [
    { id: "finger",    name: "My Finger",      desc: "+1 per click",    type: "click", amount: 1,    baseCost: 15 },
    { id: "candle",    name: "Black Candle",   desc: "+1 per second",   type: "auto",  amount: 1,    baseCost: 40 },
    { id: "scarecrow", name: "Scarecrow",      desc: "+5 per second",   type: "auto",  amount: 5,    baseCost: 200 },
    { id: "gravedig",  name: "Grave Digger",   desc: "+5 per click",    type: "click", amount: 5,    baseCost: 500 },
    { id: "crypt",     name: "Old Crypt",      desc: "+25 per second",  type: "auto",  amount: 25,   baseCost: 1500 },
    { id: "crow",      name: "Pale Crow",      desc: "+18 per click",   type: "click", amount: 18,   baseCost: 4000 },
    { id: "bell",      name: "Hollow Bell",    desc: "+95 per second",  type: "auto",  amount: 95,   baseCost: 12000 },
    { id: "well",      name: "Dry Well",       desc: "+320 per second", type: "auto",  amount: 320,  baseCost: 45000 },
    { id: "mirror",    name: "Cracked Mirror", desc: "+90 per click",   type: "click", amount: 90,   baseCost: 140000 },
    { id: "door",      name: "Cellar Door",    desc: "+1.4k per sec",   type: "auto",  amount: 1400, baseCost: 480000 },
];
const WHISPERS = [
    { at: 0,     text: "Go on. Click it." },
    { at: 50,    text: "It likes that." },
    { at: 200,   text: "You're getting good at this." },
    { at: 600,   text: "Why are you still here?" },
    { at: 1500,  text: "It's warm. Isn't that strange?" },
    { at: 5000,  text: "It knows you're watching." },
    { at: 15000, text: "Don't close the tab. It gets lonely." },
    { at: 50000, text: "You can't stop now." },
];

const ACTS = [
    { id: 1, at: 0,      label: "I · The Offering",  shopTitle: "Offering",   awayTitle: "ClickMeSpook" },
    { id: 2, at: 300,    label: "II · The Watching", shopTitle: "Offer More", awayTitle: "it moved" },
    { id: 3, at: 2500,   label: "III · The Bargain", shopTitle: "Feed It",    awayTitle: "come back" },
    { id: 4, at: 25000,  label: "IV · The Hunger",   shopTitle: "Faster",     awayTitle: "don't leave me" },
    { id: 5, at: 200000, label: "V · The Harvest",   shopTitle: "Take It",    awayTitle: "almost mine" },
];
