const offline = document.querySelector("#offline");
const activity = document.querySelector("#activity");
const queue = document.querySelector("#incidents");
const stages = ["New", "In Progress", "Resolved"];
const priority = { Critical: 0, High: 1, Medium: 2 };
const storageKey = "portfolio-chainresq-v1";
let reports;
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({reports, offline: offline.checked}));
  } catch {
    activity.textContent += " Browser storage is unavailable.";
  }
}

function renderQueue() {
  queue.replaceChildren();
  const ranked = [...reports].sort((first, second) => priority[first.severity] - priority[second.severity]);
  for (const report of ranked) {
    const row = document.createElement("li");
    const label = document.createElement("strong");
    label.textContent = report.type + " · " + report.severity;
    const status = document.createElement("span");
    status.textContent = report.queued ? "Queued offline" : report.stage;
    row.append(label, status);
    if (!report.queued && report.stage !== "Resolved") {
      const nextStage = stages[stages.indexOf(report.stage) + 1];
      const advance = document.createElement("button");
      advance.type = "button";
      advance.disabled = offline.checked;
      advance.textContent = "Mark " + nextStage;
      advance.setAttribute("aria-label", advance.textContent + " for " + report.type);
      advance.addEventListener("click", () => {
        report.stage = nextStage;
        activity.textContent = report.type + " marked " + nextStage + ".";
        persist();
        if (nextStage === "Resolved") {
          advance.remove();
          status.textContent = nextStage;
        } else {
          renderQueue();
          queue.children[ranked.indexOf(report)].querySelector("button").focus();
        }
      });
      row.append(advance);
    }
    queue.append(row);
  }
}

function reset() {
  offline.checked = false;
  reports = [{ type: "Flood", severity: "Critical", stage: "New", queued: false }];
  activity.textContent = "Online · 0 reports waiting to sync.";
  persist();
  renderQueue();
}

document.querySelector("#report").addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  reports.push({
    type: fields.get("type"),
    severity: fields.get("severity"),
    stage: "New",
    queued: offline.checked,
  });
  activity.textContent = offline.checked ? "Sample report queued for sync." : "Sample report added to triage.";
  persist();
  renderQueue();
});

offline.addEventListener("change", () => {
  if (offline.checked) {
    activity.textContent = "Offline · New reports will be queued.";
  } else {
    const pending = reports.filter((report) => report.queued);
    pending.forEach((report) => { report.queued = false; });
    activity.textContent = "Online · Sample reports synced: " + pending.length + ".";
  }
  persist();
  renderQueue();
});

document.querySelector("#reset").addEventListener("click", reset);
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved?.reports)) {
    reports = saved.reports;
    offline.checked = saved.offline === true;
  }
} catch {}
if (reports) {
  activity.textContent = offline.checked ? "Offline · New reports will be queued." : "Online · Triage ready.";
  renderQueue();
} else {
  reset();
}
