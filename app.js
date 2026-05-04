const menuButton = document.querySelector(".menu-button");
const mainNav = document.querySelector(".main-nav");
const timelineEl = document.getElementById("bill-timeline");
const syncMessage = document.getElementById("sync-message");
const xpFill = document.getElementById("xp-fill");
const disciplineScore = document.getElementById("discipline-score");
const safeToSpend = document.getElementById("safe-to-spend");

const bills = [
  { name: "Rent", date: "May 1", amount: "$1,650", status: "Protected balance ready" },
  { name: "Phone", date: "May 4", amount: "$86", status: "Autopay scheduled" },
  { name: "Utilities", date: "May 7", amount: "$174", status: "Estimate running high" },
  { name: "Credit Card", date: "May 12", amount: "$420", status: "Statement imported" },
];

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

function renderTimeline() {
  if (!timelineEl) {
    return;
  }

  timelineEl.innerHTML = bills
    .map(
      (bill) => `
        <section class="timeline-item">
          <div class="timeline-date">${bill.date}</div>
          <div>
            <strong>${bill.name}</strong>
            <small>${bill.status}</small>
          </div>
          <div class="timeline-amount">${bill.amount}</div>
        </section>
      `
    )
    .join("");
}

function flashSyncMessage(source) {
  if (!syncMessage) {
    return;
  }

  syncMessage.textContent = `${source} sync checked. No manual entry needed.`;
  window.setTimeout(() => {
    syncMessage.textContent = "Next automation sweep starts at 8:00 PM.";
  }, 2400);
}

document.querySelectorAll(".connection-row").forEach((button) => {
  button.addEventListener("click", () => {
    flashSyncMessage(button.dataset.source || "Connection");
  });
});

function updateQuestProgress() {
  const checkedQuests = [...document.querySelectorAll(".quest-list input:checked")];
  const earnedXp = checkedQuests.reduce((total, checkbox) => {
    return total + Number(checkbox.dataset.xp || 0);
  }, 0);
  const progress = Math.min(100, 58 + earnedXp / 2);
  const score = 740 + Math.round(earnedXp * 1.4);
  const balance = 842 + checkedQuests.length * 25;

  if (xpFill) {
    xpFill.style.width = `${progress}%`;
  }

  if (disciplineScore) {
    disciplineScore.textContent = String(score);
  }

  if (safeToSpend) {
    safeToSpend.textContent = `$${balance.toLocaleString()}`;
  }
}

document.querySelectorAll(".quest-list input").forEach((checkbox) => {
  checkbox.addEventListener("change", updateQuestProgress);
});

renderTimeline();
updateQuestProgress();
