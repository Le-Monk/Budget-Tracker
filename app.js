const STORAGE_KEY = "moneypilot-items";
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const menuButton = document.querySelector(".menu-button");
const mainNav = document.querySelector(".main-nav");
const form = document.getElementById("payment-form");
const syncStatus = document.getElementById("sync-status");
const totalDueEl = document.getElementById("total-due");
const coveragePercentEl = document.getElementById("coverage-percent");
const coverageDetailEl = document.getElementById("coverage-detail");
const disciplineScoreEl = document.getElementById("discipline-score");
const scoreDetailEl = document.getElementById("score-detail");
const gaugeValueEl = document.getElementById("gauge-value");
const gaugePercentEl = document.getElementById("gauge-percent");
const statusListEl = document.getElementById("status-list");
const itemListEl = document.getElementById("item-list");
const spendDonutEl = document.getElementById("spend-donut");
const legendEl = document.getElementById("legend");
const timelineEl = document.getElementById("bill-timeline");
const automationCountEl = document.getElementById("automation-count");
const automationDetailEl = document.getElementById("automation-detail");
const clearPaidButton = document.getElementById("clear-paid");
const syncMessage = document.getElementById("sync-message");
const levelLabel = document.getElementById("level-label");
const streakLabel = document.getElementById("streak-label");
const xpFill = document.getElementById("xp-fill");
const questListEl = document.getElementById("quest-list");
const barChartEl = document.getElementById("bar-chart");
const alertListEl = document.getElementById("alert-list");

let items = loadItems();

if (menuButton && mainNav) {
  menuButton.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  });
}

if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const amount = Number(formData.get("amount"));

    if (!Number.isFinite(amount) || amount < 0) {
      setMessage("Enter a valid amount before adding this item.");
      return;
    }

    items.push({
      id: makeId(),
      name: String(formData.get("name")).trim(),
      type: String(formData.get("type")),
      amount,
      dueDate: String(formData.get("date")),
      frequency: String(formData.get("frequency")),
      status: String(formData.get("status")),
      createdAt: new Date().toISOString(),
    });

    form.reset();
    document.getElementById("item-date").valueAsDate = new Date();
    saveAndRender("Payment added and dashboard updated.");
  });
}

if (clearPaidButton) {
  clearPaidButton.addEventListener("click", () => {
    const paidCount = items.filter((item) => item.status === "Paid").length;
    items = items.filter((item) => item.status !== "Paid");
    saveAndRender(paidCount ? "Paid items cleared." : "There are no paid items to clear.");
  });
}

function loadItems() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function saveAndRender(message) {
  saveItems();
  render();
  setMessage(message);
}

function makeId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function setMessage(message) {
  if (syncMessage) {
    syncMessage.textContent = message;
  }

  if (syncStatus) {
    syncStatus.textContent = "Saved locally";
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });
}

function formatDate(value) {
  if (!value) {
    return "No date";
  }

  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function daysUntil(value) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${value}T00:00:00`);
  return Math.round((due - today) / MS_PER_DAY);
}

function getOpenItems() {
  return items.filter((item) => item.status !== "Paid");
}

function getSortedItems() {
  return [...items].sort((a, b) => {
    return new Date(`${a.dueDate}T00:00:00`) - new Date(`${b.dueDate}T00:00:00`);
  });
}

function getTypeTotals() {
  return items.reduce(
    (totals, item) => {
      totals[item.type] = (totals[item.type] || 0) + item.amount;
      return totals;
    },
    { Bill: 0, Subscription: 0, Payment: 0 }
  );
}

function updateSummary() {
  const totalDue = getOpenItems().reduce((sum, item) => sum + item.amount, 0);
  const paidCount = items.filter((item) => item.status === "Paid").length;
  const coverage = items.length ? Math.round((paidCount / items.length) * 100) : 0;
  const dueSoonCount = getOpenItems().filter((item) => daysUntil(item.dueDate) <= 7).length;
  const disciplineScore = Math.min(999, 500 + paidCount * 45 + items.length * 10 - dueSoonCount * 15);

  totalDueEl.textContent = formatCurrency(totalDue);
  coveragePercentEl.textContent = `${coverage}%`;
  coverageDetailEl.textContent = items.length
    ? `${paidCount} of ${items.length} items paid`
    : "No items yet";
  disciplineScoreEl.textContent = String(Math.max(0, disciplineScore));
  scoreDetailEl.textContent = dueSoonCount
    ? `${dueSoonCount} open due date${dueSoonCount === 1 ? "" : "s"} this week`
    : "No urgent open items";
  gaugePercentEl.textContent = `${coverage}%`;
  gaugeValueEl.style.strokeDashoffset = String(440 - 440 * (coverage / 100));
}

function renderStatusList() {
  if (!statusListEl) {
    return;
  }

  const openItems = getOpenItems();
  const urgentItems = openItems
    .filter((item) => daysUntil(item.dueDate) <= 7)
    .sort((a, b) => daysUntil(a.dueDate) - daysUntil(b.dueDate))
    .slice(0, 4);

  if (!items.length) {
    statusListEl.innerHTML = `<li><span class="status neutral" aria-hidden="true"></span>Add a bill, subscription, or payment to start tracking.</li>`;
    return;
  }

  if (!urgentItems.length) {
    statusListEl.innerHTML = `<li><span class="status ok" aria-hidden="true"></span>All open due dates are more than a week away.</li>`;
    return;
  }

  statusListEl.innerHTML = urgentItems
    .map((item) => {
      const days = daysUntil(item.dueDate);
      const statusClass = days < 0 ? "risk" : days <= 2 ? "warn" : "ok";
      const label = days < 0 ? `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} late` : `due in ${days} day${days === 1 ? "" : "s"}`;
      return `<li><span class="status ${statusClass}" aria-hidden="true"></span>${escapeHtml(item.name)} ${label}</li>`;
    })
    .join("");
}

function renderItemList() {
  if (!itemListEl) {
    return;
  }

  if (!items.length) {
    itemListEl.innerHTML = `<div class="empty-state">No tracked items yet. Add your first bill, subscription, or payment.</div>`;
    return;
  }

  itemListEl.innerHTML = getSortedItems()
    .map(
      (item) => `
        <section class="tracked-item">
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <span>${escapeHtml(item.type)} - ${formatCurrency(item.amount)} - due ${formatDate(item.dueDate)}</span>
          </div>
          <div class="item-actions">
            <button type="button" data-action="toggle" data-id="${item.id}">
              ${item.status === "Paid" ? "Mark Unpaid" : "Mark Paid"}
            </button>
            <button type="button" data-action="delete" data-id="${item.id}">Delete</button>
          </div>
        </section>
      `
    )
    .join("");

  itemListEl.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      const id = button.dataset.id;

      if (action === "toggle") {
        items = items.map((item) =>
          item.id === id ? { ...item, status: item.status === "Paid" ? "Unpaid" : "Paid" } : item
        );
        saveAndRender("Payment status updated.");
      }

      if (action === "delete") {
        items = items.filter((item) => item.id !== id);
        saveAndRender("Tracked item deleted.");
      }
    });
  });
}

function renderSpending() {
  const totals = getTypeTotals();
  const grandTotal = Object.values(totals).reduce((sum, value) => sum + value, 0);
  const billStop = grandTotal ? (totals.Bill / grandTotal) * 100 : 0;
  const subscriptionStop = grandTotal ? billStop + (totals.Subscription / grandTotal) * 100 : 0;

  spendDonutEl.style.background = grandTotal
    ? `radial-gradient(circle, var(--panel) 0 43%, transparent 44%),
       conic-gradient(var(--green) 0 ${billStop}%,
       var(--blue) ${billStop}% ${subscriptionStop}%,
       var(--gold) ${subscriptionStop}% 100%)`
    : `radial-gradient(circle, var(--panel) 0 43%, transparent 44%),
       conic-gradient(#d8e3dd 0 100%)`;

  legendEl.innerHTML = [
    ["Bill", totals.Bill, "groceries"],
    ["Subscription", totals.Subscription, "transit"],
    ["Payment", totals.Payment, "fun"],
  ]
    .map(
      ([label, value, className]) =>
        `<span><i class="swatch ${className}"></i>${label}<b>${formatCurrency(value)}</b></span>`
    )
    .join("");
}

function renderTimeline() {
  if (!timelineEl) {
    return;
  }

  const sortedItems = getSortedItems();

  if (!sortedItems.length) {
    timelineEl.innerHTML = `<div class="empty-state">Due dates will appear here after you add payments.</div>`;
    return;
  }

  timelineEl.innerHTML = sortedItems
    .map((item) => {
      const days = daysUntil(item.dueDate);
      const timing = days < 0 ? `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} late` : days === 0 ? "Due today" : `Due in ${days} day${days === 1 ? "" : "s"}`;
      return `
        <section class="timeline-item ${item.status === "Paid" ? "is-paid" : ""}">
          <div class="timeline-date">${formatDate(item.dueDate)}</div>
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <small>${escapeHtml(item.type)} - ${escapeHtml(item.frequency)} - ${timing}</small>
          </div>
          <div class="timeline-amount">${formatCurrency(item.amount)}</div>
        </section>
      `;
    })
    .join("");
}

function renderAutomation() {
  const openItems = getOpenItems();
  automationCountEl.textContent = `${items.length} item${items.length === 1 ? "" : "s"} tracked`;
  automationDetailEl.textContent = openItems.length
    ? `${openItems.length} open item${openItems.length === 1 ? "" : "s"} still need attention.`
    : "All tracked items are currently paid.";
}

function renderQuests() {
  const openItems = getOpenItems();
  const dueSoon = openItems.filter((item) => daysUntil(item.dueDate) <= 7).length;
  const paid = items.filter((item) => item.status === "Paid").length;
  const xp = Math.min(100, paid * 18 + Math.max(0, items.length - dueSoon) * 8);
  const level = Math.max(1, Math.floor((paid + items.length) / 3) + 1);

  levelLabel.textContent = `Level ${level}`;
  streakLabel.textContent = paid ? `${paid} paid item${paid === 1 ? "" : "s"} logged` : "Pay items to build a streak";
  xpFill.style.width = `${xp}%`;

  const quests = [
    {
      label: "Add the next payment before it is due",
      done: Boolean(items.length),
    },
    {
      label: "Mark at least one item paid",
      done: paid > 0,
    },
    {
      label: "Keep this week clear of overdue payments",
      done: !openItems.some((item) => daysUntil(item.dueDate) < 0),
    },
  ];

  questListEl.innerHTML = quests
    .map(
      (quest) => `
        <label class="${quest.done ? "is-complete" : ""}">
          <input type="checkbox" ${quest.done ? "checked" : ""} disabled />
          ${quest.label}
        </label>
      `
    )
    .join("");
}

function renderCashflow() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const openItems = getOpenItems();
  const dailyTotals = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    const iso = date.toISOString().slice(0, 10);
    return openItems
      .filter((item) => item.dueDate === iso)
      .reduce((sum, item) => sum + item.amount, 0);
  });
  const max = Math.max(...dailyTotals, 1);

  barChartEl.innerHTML = dailyTotals
    .map((total, index) => {
      const height = total ? Math.max(14, Math.round((total / max) * 100)) : 4;
      return `<span style="--bar: ${height}%" title="Day ${index + 1}: ${formatCurrency(total)}"></span>`;
    })
    .join("");
}

function renderAlerts() {
  const openItems = getOpenItems();
  const overdue = openItems.filter((item) => daysUntil(item.dueDate) < 0);
  const dueSoon = openItems.filter((item) => {
    const days = daysUntil(item.dueDate);
    return days >= 0 && days <= 3;
  });
  const subscriptions = openItems.filter((item) => item.type === "Subscription");
  const alerts = [];

  if (overdue.length) {
    alerts.push({
      title: "Overdue payment",
      detail: `${escapeHtml(overdue[0].name)} was due ${formatDate(overdue[0].dueDate)}.`,
    });
  }

  if (dueSoon.length) {
    alerts.push({
      title: "Due soon",
      detail: `${escapeHtml(dueSoon[0].name)} is due ${formatDate(dueSoon[0].dueDate)} for ${formatCurrency(dueSoon[0].amount)}.`,
    });
  }

  if (subscriptions.length) {
    const total = subscriptions.reduce((sum, item) => sum + item.amount, 0);
    alerts.push({
      title: "Subscription total",
      detail: `${subscriptions.length} open subscription${subscriptions.length === 1 ? "" : "s"} total ${formatCurrency(total)}.`,
    });
  }

  if (!alerts.length) {
    alerts.push({
      title: "No urgent alerts",
      detail: items.length ? "Everything tracked is paid or comfortably ahead." : "Add due dates to generate alerts.",
    });
  }

  alertListEl.innerHTML = alerts
    .slice(0, 3)
    .map(
      (alert) => `
        <section>
          <b>${escapeHtml(alert.title)}</b>
          <span>${alert.detail}</span>
        </section>
      `
    )
    .join("");
}

function render() {
  updateSummary();
  renderStatusList();
  renderItemList();
  renderSpending();
  renderTimeline();
  renderAutomation();
  renderQuests();
  renderCashflow();
  renderAlerts();
}

document.getElementById("item-date").valueAsDate = new Date();
render();
