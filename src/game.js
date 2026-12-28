const soulCountEl = document.getElementById("soul-count");
const soulRateEl = document.getElementById("soul-rate");
const pumpkinEl = document.getElementById("pumpkin");
const whisperEl = document.getElementById("whisper");
const shopListEl = document.getElementById("shop-list");
const resetEl = document.getElementById("reset");

const shopTitleEl = document.getElementById("shop-title");
const baseTitle = document.title;

console.log("ClickMeSpook loaded");

const state = {
    souls: 0,
    totalSouls: 0,
    owned: {},
    clickPower: 1,
    perSecond: 0,
};

const shopButtons = {};
const shopRows = {};
const modeButtons = document.querySelectorAll(".mode-btn");
let buyMode = 1;

function ownedCount(up) {
  return state.owned[up.id] || 0;
}

function fmt(n) {
  const num = Math.floor(n);
  if (num < 1000) return String(num);
  if (num < 1e6) return (num / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  if (num < 1e9) return (num / 1e6).toFixed(1).replace(/\.0$/, "") + "m";
  return (num / 1e9).toFixed(2).replace(/\.?0+$/, "") + "b";
}

const SAVE_KEY = "clickmespook-save";

let resetting = false;

function save() {
    if (resetting) return;
    const data = {
        souls: state.souls,
        totalSouls: state.totalSouls,
        owned: state.owned,
        savedAt: Date.now(),
    };
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (err) {
        console.warn("could not save", err);
    }
}

function load() {
    let data;
    try {
        data = JSON.parse(localStorage.getItem(SAVE_KEY));
    } catch (err) {
        return 0;
    }
    if (!data) return 0;

    state.souls = data.souls || 0;
    state.totalSouls = data.totalSouls || 0;
    state.owned = data.owned || {};
    recalc();

  if (!data.savedAt || state.perSecond <= 0) return 0;

  const seconds = Math.min(Math.max((Date.now() - data.savedAt) / 1000, 0), 8 * 60 * 60)
  const earned = Math.floor(state.perSecond * seconds);
  state.souls += earned;
  state.totalSouls += earned;
  return earned;
}

function reset() {
    if (!confirm("Wipe everything and start over")) return;
    resetting = true;
    localStorage.removeItem(SAVE_KEY);
    location.reload();
}

function costFor(up, qty) {
    const start = ownedCount(up);
    let total = 0;
    for (let i = 0; i < qty; i++) {
        total += Math.floor(up.baseCost * Math.pow(1.15, start + i));
    }
    return total;
}

function maxAffordable(up) {
    const start = ownedCount(up);
    let qty = 0;
    let total = 0;
    while (qty < 500) {
        const next = Math.floor(up.baseCost * Math.pow(1.15, start + qty));
        if (total + next > state.souls) break;
        total += next;
        qty++;
    }
    return { qty, cost: total };
}

function getBuyPlan(up) {
    if (buyMode === "max") {
        const plan = maxAffordable(up);
        if (plan.qty === 0) return { qty: 1, cost: costFor(up, 1), canBuy: false };
        return { qty: plan.qty, cost: plan.cost, canBuy: true };
    }
    const cost = costFor(up, buyMode);
    return { qty: buyMode, cost, canBuy: state.souls >= cost };
}

function recalc() {
    state.clickPower = 1;
    state.perSecond = 0;
    for (const up of UPGRADES) {
        const total = up.amount * ownedCount(up);
        if (up.type === "click") {
            state.clickPower += total;
        } else {
            state.perSecond += total;
        }
    }
}

function buy(up) {
    const plan = getBuyPlan(up);
    if (!plan.canBuy) return;

    state.souls -= plan.cost;
    state.owned[up.id] = ownedCount(up) + plan.qty;
    recalc();
    render();
}

function buildShop() {
    for (const up of UPGRADES) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.className = "upgrade";
        btn.innerHTML =
            '<span class="up-top"><span class="up-name"></span><span class="up-cost"></span></span>' +
            '<span class="up-desc"></span>';
        btn.addEventListener("click", () => buy(up));

        li.appendChild(btn);
        shopListEl.appendChild(li);
        shopRows[up.id] = li;
        shopButtons[up.id] = btn;
    }

    for (const btn of modeButtons) {
        btn.addEventListener("click", () => {
            buyMode = btn.dataset.mode === "max" ? "max" : Number(btn.dataset.mode);
            for (const b of modeButtons) b.classList.toggle("active", b === btn);
            render();
        });
    }
}

let whisperStage = -1;
let holdWhisper = false;

function updateWhisper() {
  let stage = 0;
  for (let i = 0; i < WHISPERS.length; i++) {
    if (state.totalSouls >= WHISPERS[i].at) stage = i;
  }
  if (stage === whisperStage) return;

  whisperStage = stage;
  shopTitleEl.textContent = stage >= 4 ? "Feed it" : "Offering";
  document.body.style.setProperty("--creep", stage / (WHISPERS.length - 1));

  if (!holdWhisper) {
    whisperEl.textContent = WHISPERS[stage].text;
  }
}

function render() {
  updateWhisper();
  soulCountEl.textContent = fmt(state.souls);
  soulRateEl.textContent = state.perSecond % 1 === 0 ? fmt(state.perSecond) : state.perSecond.toFixed(1);

  let shownMystery = false;
  for (const up of UPGRADES) {
    const li = shopRows[up.id];
    const btn = shopButtons[up.id];
    const owned = ownedCount(up);
    const unlocked = owned > 0 || up.baseCost <= 200 || state.totalSouls >= up.baseCost * 0.35;

    if (!unlocked) {
      if (shownMystery) {
        li.style.display = "none";
        continue;
      }
      shownMystery = true;
      li.style.display = "";
      btn.disabled = true;
      btn.classList.add("mystery");
      btn.querySelectorAll(".up-name").textContent = "???";
      btn.querySelectorAll(".up-cost").textContent = "";
      btn.querySelectorAll(".up-desc").textContent = "Not yet.";
      continue;
    }

    li.style.display = "";
    btn.classList.remove("mystery");
    const plan = getBuyPlan(up);
    const costText = buyMode === "max" && plan.canBuy
      ? "x" + plan.qty + " . " + fmt(plan.cost)
      : fmt(plan.cost);
    btn.querySelectorAll(".up-name").textContent = up.name + " (" + owned + ")";
    btn.querySelectorAll(".up-cost").textContent = up.costText;
    btn.querySelectorAll(".up-desc").textContent = up.desc;
    btn.disabled = !plan.canBuy;
  }
}


function showGain(event, amount, label) {
  const gain = document.createElement("span");
  gain.className = "gain";
  gain.textContent = label || "+" + fmt(amount);
  gain.style.left = event.clientX + "px";
  gain.style.top = event.clientY + "px";
  document.body.appendChild(gain);
  gain.addEventListener("animationend", () => gain.remove());
}

let blinking = false;
let blinkTimer = null;

function endBlink() {
  blinking = false;
  clearTimeout(blinkTimer);
  blinkTimer = null;
  pumpkinEl.textContent = "🎃";
}

function startBlink() {
  if (blinking) return;
  blinking = true;
  pumpkinEl.textContent = "👁️";
  blinkTimer = setTimeout(endBlink, 2500);
}

function scheduleBlink() {
  setTimeout(() => {
    if (state.totalSouls >= 600) startBlink();
    scheduleBlink();
  }, 25000 + Math.random() * 35000);
}

pumpkinEl.addEventListener("click", (event) => {
  if (holdWhisper) {
    holdWhisper = false;
    whisperEl.textContent = WHISPERS[whisperStage].text;
  }

  let amount = state.clickPower;
  let label = null;
  if (blinking) {
    amount += Math.max(50, state.perSecond * 2);
    label = "+" + fmt(amount) + "!";
    endBlink();
  }

  state.souls += amount;
  state.totalSouls += amount;
  showGain(event, amount, label);
  render();
});

setInterval(() => {
    const gain = state.perSecond / 10;
    state.souls += gain;
    state.totalSouls += gain;
    render();
}, 100);

resetEl.addEventListener("click", reset);

setInterval(save, 5000);
window.addEventListener("beforeunload", save);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
    document.title = document.hidden && state.totalSouls >= 600 ? "come back" : baseTitle;
});

buildShop();
recalc();
const earned = load();
if (earned > 0) {
  holdWhisper = true;
  whisperEl.textContent = "While you were gone, " + earned + " souls gathered.";
}
render();
scheduleBlink();
