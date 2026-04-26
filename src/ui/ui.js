import { CATEGORIES, CATALOG, getItem } from "../game/items.js";

export function initUI({ state, orders, placement, dayCycle, save }) {
  placement.setOrderManager(orders);

  const moneyEl = document.getElementById("money-value");
  const dayEl = document.getElementById("day-value");
  const timeEl = document.getElementById("time-value");
  const orderBody = document.getElementById("order-body");
  const orderDeadline = document.getElementById("order-deadline");
  const btnTake = document.getElementById("btn-take-order");
  const btnFinish = document.getElementById("btn-finish-order");
  const btnSkip = document.getElementById("btn-skip-day");
  const tabsEl = document.getElementById("catalog-tabs");
  const itemsEl = document.getElementById("catalog-items");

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
      card.innerHTML = `
        <span class="name">${it.name}</span>
        <span class="price">${it.price} зол</span>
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
      orderBody.innerHTML = next
        ? `<div class="row"><span>Следующий заказчик</span><strong>${next.clientName}</strong></div>
           <div class="row"><span>Усопший</span><span>${next.deceasedName}</span></div>
           <div class="row"><span>Достаток</span><span>${next.wealthLabel}</span></div>
           <div class="row"><span>Бюджет</span><strong>${next.budget} зол</strong></div>
           <div class="row"><span>Срок</span><span>${next.days} дн</span></div>
           <div class="row"><span>Идеал. пышность</span><span>~${next.idealPomp}</span></div>`
        : "Заказчиков нет. Подожди.";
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
    const rows = [
      ["Усопший", o.deceasedName],
      ["Заказчик", `${o.clientName} (${o.wealthLabel})`],
      ["Бюджет", `${o.spent}/${o.budget} зол`],
      ["Пышность", `${o.pomp} (идеал ~${o.idealPomp})`],
      ["Могила", grave ? "вырыта" : "не вырыта"],
      ["Имя", named ? "указано" : "не указано"],
    ];
    let html = rows
      .map(
        ([k, v]) =>
          `<div class="row"><span>${k}</span><strong>${v}</strong></div>`
      )
      .join("");
    if (ev && ev.reasons.length) {
      html += `<div class="row miss"><span>Замечания</span><span>${ev.reasons.join("; ")}</span></div>`;
    } else if (ev) {
      html += `<div class="row ok"><span>Готово к сдаче</span><strong>+${ev.payout} зол</strong></div>`;
    }
    orderBody.innerHTML = html;
    btnTake.disabled = true;
    btnFinish.disabled = !ev || !ev.acceptable;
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
      toast(`Заказ сдан! +${r.payout} зол (бонус ${r.bonus})`, "good");
    } else if (r) {
      toast(r.reasons.join("; "), "bad");
    }
    refreshOrder();
  });

  btnSkip.addEventListener("click", () => {
    dayCycle.skipDay();
    toast("Прошёл день", "");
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

  buildTabs();
  buildItems();

  return {
    refreshHUD,
    refreshOrder: () => {
      buildItems();
      refreshOrder();
    },
    setTime,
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
