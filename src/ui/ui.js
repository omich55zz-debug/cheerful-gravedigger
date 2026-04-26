import { CATEGORIES, CATALOG, getItem } from "../game/items.js";
import { CLOAK_OPTIONS, HAT_OPTIONS, TOOL_OPTIONS, PERK_OPTIONS } from "../game/profile.js";
import { BUILDINGS } from "../game/buildings.js";
import { getTheme } from "../game/themes.js";

export function initUI({ state, orders, placement, dayCycle, save, profile, reputation, buildings, zombies }) {
  placement.setOrderManager(orders);

  const moneyEl = document.getElementById("money-value");
  const dayEl = document.getElementById("day-value");
  const timeEl = document.getElementById("time-value");
  const orderBody = document.getElementById("order-body");
  const orderDeadline = document.getElementById("order-deadline");
  const btnTake = document.getElementById("btn-take-order");
  const btnFinish = document.getElementById("btn-finish-order");
  const btnSkip = document.getElementById("btn-skip-day");
  const btnSell = document.getElementById("btn-sell");
  const tabsEl = document.getElementById("catalog-tabs");
  const itemsEl = document.getElementById("catalog-items");
  const repTitle = document.getElementById("rep-title");
  const repFill = document.getElementById("rep-fill");
  const hpFill = document.getElementById("hp-fill");
  const hpText = document.getElementById("hp-text");

  function refreshHP(info) {
    const hp = info?.hp ?? zombies?.playerHp ?? 100;
    const max = info?.maxHp ?? zombies?.maxHp ?? 100;
    if (hpText) hpText.textContent = Math.round(hp);
    if (hpFill) hpFill.style.width = `${Math.max(0, Math.min(100, (hp / max) * 100))}%`;
  }

  let activeCat = CATEGORIES[0].id;

  function buildTabs() {
    tabsEl.innerHTML = "";
    for (const c of CATEGORIES) {
      const b = document.createElement("button");
      b.className = "tab" + (c.id === activeCat ? " active" : "");
      b.type = "button";
      b.textContent = c.label;
      b.addEventListener("click", () => {
        activeCat = c.id;
        buildTabs();
        buildItems();
      });
      tabsEl.appendChild(b);
    }
  }

  function buildItems() {
    itemsEl.innerHTML = "";
    const items = CATALOG.filter((it) => it.cat === activeCat);
    for (const it of items) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "cat-item";
      if (placement.activeItemId === it.id) card.classList.add("active");
      const cost = placement.priceFor ? placement.priceFor(it) : it.price;
      if (cost > state.money) card.classList.add("unaffordable");
      const priceLabel = cost !== it.price
        ? `<span class="price"><s>${it.price}</s> ${cost} зол</span>`
        : `<span class="price">${cost} зол</span>`;
      card.innerHTML = `
        <span class="name">${it.name}</span>
        ${priceLabel}
        <span class="pomp">Пышность: ${it.pomp}</span>
      `;
      card.addEventListener("click", () => {
        if (it.id === "grave" && orders.current?.graveId) {
          toast("Могила уже выкопана для текущего заказа", "bad");
          return;
        }
        placement.setActive(it.id);
        buildItems();
      });
      itemsEl.appendChild(card);
    }
  }

  function refreshHUD() {
    moneyEl.textContent = state.money;
    dayEl.textContent = state.day;
    if (reputation) {
      const lv = reputation.level();
      const prog = reputation.progressToNext();
      repTitle.textContent = `${lv.title} (ур. ${lv.lvl})`;
      repFill.style.width = `${prog.pct}%`;
    }
    // Re-render catalog so prices reflect current perks/funds.
    buildItems();
  }

  function setTime(info) {
    timeEl.textContent = info.timeStr;
    if (info.day !== state.day) {
      state.day = info.day;
      refreshHUD();
    }
  }

  function refreshOrder() {
    const o = orders.current;
    if (!o) {
      orderDeadline.textContent = "—";
      const next = orders.peekNext();
      let nextHtml = "Заказчиков нет. Подожди.";
      if (next) {
        const t = next.themeId ? getTheme(next.themeId) : null;
        nextHtml =
          `<div class="row"><span>Следующий заказчик</span><strong>${next.clientName}</strong></div>
           <div class="row"><span>Усопший</span><span>${next.deceasedName}</span></div>
           <div class="row"><span>Достаток</span><span>${next.wealthLabel}</span></div>
           <div class="row"><span>Бюджет</span><strong>${next.budget} зол</strong></div>
           <div class="row"><span>Срок</span><span>${next.days} дн</span></div>
           <div class="row"><span>Идеал. пышность</span><span>~${next.idealPomp}</span></div>` +
          (t ? `<div class="theme-card"><strong>${t.icon} ${t.name}</strong><span>${t.desc}</span></div>` : "");
      }
      orderBody.innerHTML = nextHtml;
      btnTake.disabled = !next;
      btnFinish.disabled = true;
      return;
    }
    const daysLeft = o.deadlineDay - state.day;
    orderDeadline.textContent = `Осталось ${Math.max(0, daysLeft)} дн`;
    orderDeadline.style.borderColor = daysLeft <= 1 ? "#d75a5a" : "#2a2e38";

    const grave = placement.graveForCurrentOrder();
    const named = placement.hasNamedTombstoneForCurrentOrder();
    const ev = orders.evaluate(grave, named);

    const pompDiff = ev?.pompDiff ?? 0;
    const overBudget = o.spent > o.budget;
    const tooPoor = pompDiff < -3;
    const tooRich = pompDiff > 6;

    const checklist = [
      { ok: !!grave, lbl: grave ? "Могила вырыта" : "Вырыть могилу" },
      { ok: named, lbl: named ? "Имя записано на надгробии" : "Поставить надгробие и вписать имя" },
      { ok: !tooPoor, lbl: tooPoor ? `Добавить ещё пышности (нужно ~${o.idealPomp - 3 - o.pomp})` : "Пышность достаточная" },
      { ok: !tooRich, lbl: tooRich ? `Слишком пышно — убрать предметы` : null },
      { ok: !overBudget, lbl: overBudget ? `Перерасход: ${o.spent}/${o.budget}` : null },
    ].filter((x) => x.lbl);

    const checklistHtml = checklist
      .map((c) => `<li class="${c.ok ? 'ok' : 'todo'}"><span>${c.ok ? '✓' : '○'}</span> ${c.lbl}</li>`)
      .join("");

    // Pomp gauge — green band [-3..+6], red outside
    const min = -8;
    const max = 14;
    const pct = (v) => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
    const goodLeft = pct(-3);
    const goodRight = pct(6);
    const cur = pct(pompDiff);
    const ideal = pct(0);

    const gaugeHtml = `
      <div class="gauge">
        <div class="gauge-track">
          <div class="gauge-good" style="left:${goodLeft}%; right:${100 - goodRight}%"></div>
          <div class="gauge-ideal" style="left:${ideal}%"></div>
          <div class="gauge-cursor" style="left:${cur}%"></div>
        </div>
        <div class="gauge-labels"><span>скромно</span><span>идеал ${o.idealPomp}</span><span>пышно</span></div>
      </div>`;

    const theme = o.themeId ? getTheme(o.themeId) : null;
    const themeHtml = theme
      ? `<div class="theme-card ${ev?.themeMatched ? 'matched' : ''}">
           <strong>${theme.icon} ${theme.name}</strong>
           <span>${theme.desc}</span>
           ${theme.requires?.length ? `<span class="theme-mul">${ev?.themeMatched ? '✓ Условие темы выполнено — выплата ×' + theme.bonusMul.toFixed(2) : 'Темы пока нет — выполни условия и получишь ×' + theme.bonusMul.toFixed(2)}</span>` : ""}
         </div>`
      : "";

    let html = `
      <div class="row"><span>Усопший</span><strong>${o.deceasedName}</strong></div>
      <div class="row"><span>Заказчик</span><span>${o.clientName} (${o.wealthLabel})</span></div>
      <div class="row"><span>Бюджет</span><strong class="${overBudget ? 'err' : ''}">${o.spent}/${o.budget} зол</strong></div>
      ${themeHtml}
      ${gaugeHtml}
      <ul class="checklist">${checklistHtml}</ul>
    `;
    if (ev && ev.acceptable) {
      html += `<div class="row ok"><span>Готово к сдаче</span><strong>+${ev.payout} зол</strong></div>`;
    }
    orderBody.innerHTML = html;
    btnTake.disabled = true;
    btnFinish.disabled = !ev || !ev.acceptable;
    btnFinish.classList.toggle("pulse", !!ev && ev.acceptable);
  }

  btnTake.addEventListener("click", () => {
    const o = orders.takeNext();
    if (o) toast(`Принят заказ от ${o.clientName}`, "good");
  });

  btnFinish.addEventListener("click", () => {
    const grave = placement.graveForCurrentOrder();
    const named = placement.hasNamedTombstoneForCurrentOrder();
    const r = orders.finishCurrent(grave, named);
    if (r?.acceptable) {
      let msg = `Заказ сдан! +${r.payout} зол`;
      if (r.bonus) msg += ` (бонус ${r.bonus})`;
      if (r.themeMatched && r.themeBonus) msg += ` · тема +${r.themeBonus}`;
      if (r.xp) msg += ` · +${r.xp} XP`;
      toast(msg, "good");
      if (r.levelUp) {
        toast(`Новый уровень: ${r.levelUp.title}!`, "good");
      }
    } else if (r) {
      toast(r.reasons.join("; "), "bad");
    }
    refreshOrder();
  });

  btnSkip.addEventListener("click", () => {
    dayCycle.skipDay();
    toast("Прошёл день", "");
  });

  btnSell?.addEventListener("click", () => {
    placement.toggleSellMode?.();
    btnSell.classList.toggle("active", placement.sellMode);
    toast(placement.sellMode ? "Режим продажи: ЛКМ — разобрать" : "Обычный режим", "");
  });

  // Menu / save controls
  const menuPanel = document.getElementById("menu-panel");
  const helpPanel = document.getElementById("hud-help");
  document.getElementById("btn-menu")?.addEventListener("click", () => {
    menuPanel?.classList.toggle("hidden");
  });
  document.getElementById("btn-menu-close")?.addEventListener("click", () => {
    menuPanel?.classList.add("hidden");
  });
  document.getElementById("btn-save-now")?.addEventListener("click", () => {
    save?.save();
    toast("Прогресс сохранён", "good");
  });
  document.getElementById("btn-load")?.addEventListener("click", () => {
    if (window.confirm("Загрузить последнее сохранение? Текущая партия будет потеряна.")) {
      window.location.reload();
    }
  });
  document.getElementById("btn-reset")?.addEventListener("click", () => {
    if (window.confirm("Стереть прогресс и начать заново?")) {
      save?.reset();
      window.location.reload();
    }
  });
  document.getElementById("btn-toggle-help")?.addEventListener("click", () => {
    helpPanel?.classList.toggle("hidden");
  });

  // Customization modal
  const modalCustom = document.getElementById("modal-customize");
  function buildCustomization() {
    if (!profile || !modalCustom) return;
    const cloak = modalCustom.querySelector("#custom-cloak");
    const hat = modalCustom.querySelector("#custom-hat");
    const tool = modalCustom.querySelector("#custom-tool");
    const perk = modalCustom.querySelector("#custom-perk");
    cloak.innerHTML = "";
    for (const opt of CLOAK_OPTIONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch" + (profile.cloak === opt.id ? " active" : "");
      b.style.background = "#" + opt.color.toString(16).padStart(6, "0");
      b.title = opt.label;
      b.addEventListener("click", () => { profile.setCloak(opt.id); buildCustomization(); });
      cloak.appendChild(b);
    }
    hat.innerHTML = "";
    for (const opt of HAT_OPTIONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt-btn" + (profile.hat === opt.id ? " active" : "");
      b.textContent = opt.label;
      b.addEventListener("click", () => { profile.setHat(opt.id); buildCustomization(); });
      hat.appendChild(b);
    }
    tool.innerHTML = "";
    for (const opt of TOOL_OPTIONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt-btn" + (profile.tool === opt.id ? " active" : "");
      b.textContent = opt.label;
      b.addEventListener("click", () => { profile.setTool(opt.id); buildCustomization(); });
      tool.appendChild(b);
    }
    perk.innerHTML = "";
    for (const opt of PERK_OPTIONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "perk-btn" + (profile.perk === opt.id ? " active" : "");
      b.innerHTML = `<strong>${opt.label}</strong><span>${opt.desc}</span>`;
      b.addEventListener("click", () => { profile.setPerk(opt.id); buildCustomization(); });
      perk.appendChild(b);
    }
  }
  document.getElementById("btn-customize")?.addEventListener("click", () => {
    menuPanel?.classList.add("hidden");
    buildCustomization();
    modalCustom?.showModal();
  });

  // Buildings modal
  const modalBuildings = document.getElementById("modal-buildings");
  function buildBuildings() {
    if (!buildings || !modalBuildings) return;
    const list = modalBuildings.querySelector("#building-list");
    list.innerHTML = "";
    for (const b of BUILDINGS) {
      const lvl = buildings.level(b.id);
      const maxLvl = b.levels.length;
      const next = lvl < maxLvl ? b.levels[lvl] : null;
      const card = document.createElement("div");
      card.className = "building-card";
      card.innerHTML = `
        <div class="bld-head"><span>${b.icon} ${b.name}</span><span class="bld-lvl">Ур. ${lvl}/${maxLvl}</span></div>
        <p>${b.desc}</p>
        ${next
          ? `<button class="btn btn-primary build-btn" data-id="${b.id}" ${state.money < next.cost ? "disabled" : ""}>
              ${lvl > 0 ? "Улучшить" : "Построить"} — ${next.cost} зол
             </button>`
          : `<span class="badge ok">Максимальный уровень</span>`}`;
      list.appendChild(card);
    }
    list.querySelectorAll(".build-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        if (buildings.upgrade(id, state)) {
          toast(`Здание улучшено: ${BUILDINGS.find((b) => b.id === id).name}`, "good");
          buildBuildings();
        } else {
          toast("Не хватает золота", "bad");
        }
      });
    });
  }
  document.getElementById("btn-buildings")?.addEventListener("click", () => {
    menuPanel?.classList.add("hidden");
    buildBuildings();
    modalBuildings?.showModal();
  });

  // Global keyboard shortcuts for fast play.
  window.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    // 1..6 select catalog tab
    if (e.code.startsWith("Digit")) {
      const n = parseInt(e.code.slice(5), 10);
      if (n >= 1 && n <= CATEGORIES.length) {
        activeCat = CATEGORIES[n - 1].id;
        buildTabs();
        buildItems();
      }
    } else if (e.code === "Space") {
      e.preventDefault();
      placement.placeAtCenter?.();
    } else if (e.code === "KeyF") {
      if (!btnFinish.disabled) btnFinish.click();
      else if (!btnTake.disabled) btnTake.click();
    } else if (e.code === "KeyT") {
      btnSkip.click();
    }
  });

  buildTabs();
  buildItems();

  return {
    refreshHUD,
    refreshOrder: () => {
      buildItems();
      refreshOrder();
    },
    setTime,
    refreshHP,
  };
}

function toast(text, kind = "") {
  const host = document.getElementById("toast-host");
  if (!host) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = text;
  host.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}
