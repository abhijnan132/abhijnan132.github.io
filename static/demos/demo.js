const tracker = document.body.classList.contains("tracker");
const storageKey = tracker ? "portfolio-applications-v1" : "portfolio-tasks-v1";
const type = tracker ? "application" : "task";
const editor = document.querySelector("#editor");
const list = document.querySelector("#records");
const activity = document.querySelector("#activity");
const save = document.querySelector("#save");
const cancel = document.querySelector("#cancel");
const filter = document.querySelector("#filter");
const companyFilter = document.querySelector("#company-filter");
let editing = null;

function dateString() {
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

const seed = tracker
  ? [{id: "sample", company: "Example Technologies", title: "Software Engineering Intern",
      status: "Saved", due: dateString(), tasks: []}]
  : [{id: "sample", title: "Review the Flask routes", description: "Check form validation",
      status: "To Do", due: dateString(), priority: "Medium"}];
let records = seed;
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(stored)) records = stored;
} catch {}

function commit(message) {
  activity.textContent = message;
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    activity.textContent += " Browser storage is unavailable. Changes will reset on reload.";
  }
  render();
}

function button(label, action) {
  const control = document.createElement("button");
  control.type = "button";
  control.textContent = label;
  control.addEventListener("click", action);
  return control;
}

function clearEditor() {
  editing = null;
  editor.reset();
  editor.elements.due.value = dateString();
  save.textContent = "Add " + type;
  cancel.hidden = true;
}

function edit(record) {
  editing = record.id;
  for (const field of new FormData(editor).keys()) {
    editor.elements[field].value = record[field] ?? "";
  }
  save.textContent = "Save changes";
  cancel.hidden = false;
  editor.elements.title.focus();
}

function followUpForm(record) {
  const form = document.createElement("form");
  form.innerHTML = '<label>Follow-up title<input name="title" required maxlength="100"></label><label>Due date<input name="due" type="date" required></label><button type="submit">Add follow-up</button>';
  form.elements.due.value = dateString();
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = form.elements.title.value.trim();
    if (!title) return;
    record.tasks.push({title, due: form.elements.due.value, done: false});
    commit("Follow-up added.");
  });
  return form;
}

function renderActions() {
  const section = document.querySelector("#next-actions");
  section.replaceChildren();
  const heading = document.createElement("h2");
  heading.textContent = "Follow-ups";
  section.append(heading);
  const groups = new Map([["Overdue", []], ["Due Today", []], ["Upcoming", []], ["Completed", []]]);
  for (const record of records) {
    for (const task of record.tasks) {
      const group = task.done ? "Completed" :
        task.due < dateString() ? "Overdue" : task.due === dateString() ? "Due Today" : "Upcoming";
      groups.get(group).push({record, task});
    }
  }
  for (const [group, entries] of groups) {
    const title = document.createElement("h3");
    title.textContent = group;
    const items = document.createElement("ul");
    for (const {record, task} of entries) {
      const item = document.createElement("li");
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.done;
      checkbox.addEventListener("change", () => {
        task.done = checkbox.checked;
        commit(task.done ? "Follow-up completed." : "Follow-up reopened.");
      });
      label.append(checkbox, " " + task.title + " · " + record.company + " · " + record.title + " · " + task.due);
      item.append(label);
      items.append(item);
    }
    if (!entries.length) {
      const empty = document.createElement("li");
      empty.textContent = "No follow-ups.";
      items.append(empty);
    }
    section.append(title, items);
  }
}

function render() {
  list.replaceChildren();
  const company = companyFilter?.value.trim().toLowerCase();
  const visible = records.filter((record) =>
    (!filter.value || record.status === filter.value) &&
    (!company || record.company.toLowerCase().includes(company))
  );
  for (const record of visible) {
    const row = document.createElement("li");
    row.className = "record";
    const name = document.createElement("strong");
    name.textContent = tracker ? record.company + " · " + record.title : record.title;
    const due = document.createElement("span");
    const overdue = !tracker && record.status !== "Done" && record.due < dateString();
    due.textContent = [record.due, record.priority, overdue && "Overdue"].filter(Boolean).join(" · ");
    const stage = document.createElement("select");
    stage.setAttribute("aria-label", "Status for " + record.title);
    stage.replaceChildren(...Array.from(editor.elements.status.options, (option) => option.cloneNode(true)));
    stage.value = record.status;
    stage.addEventListener("change", () => {
      record.status = stage.value;
      if (editing === record.id) editor.elements.status.value = record.status;
      commit("Status updated.");
    });
    row.append(name, due, stage, button("Edit", () => edit(record)), button("Delete", () => {
      if (!window.confirm("Delete this " + type + "?")) return;
      records = records.filter((entry) => entry.id !== record.id);
      if (editing === record.id) clearEditor();
      commit("Deleted.");
    }));
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = tracker ? "Application details and follow-up" : "Task details";
    details.append(summary);
    if (tracker) {
      try {
        const url = new URL(record.link);
        if (["https:", "http:"].includes(url.protocol)) {
          const link = document.createElement("a");
          link.href = url.href;
          link.textContent = "Open job listing";
          details.append(link);
        }
      } catch {}
      details.append(followUpForm(record));
    } else {
      const description = document.createElement("p");
      description.textContent = record.description || "No description.";
      details.append(description);
    }
    row.append(details);
    list.append(row);
  }
  if (!visible.length) {
    const empty = document.createElement("li");
    empty.textContent = "No matching " + (tracker ? "applications." : "tasks.");
    list.append(empty);
  }
  if (tracker) renderActions();
}

editor.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = Object.fromEntries(Array.from(new FormData(editor), ([name, value]) => [name, value.trim()]));
  if (!fields.title || (tracker && !fields.company)) {
    activity.textContent = "Enter a " + (tracker ? "company and role." : "task title.");
    return;
  }
  if (tracker && fields.link && !/^https?:\/\//i.test(fields.link)) {
    activity.textContent = "Enter an HTTP or HTTPS job link.";
    return;
  }
  const record = records.find((entry) => entry.id === editing);
  if (record) {
    Object.assign(record, fields);
  } else {
    records.push({...fields, id: crypto.randomUUID(), ...(tracker ? {tasks: []} : {})});
  }
  clearEditor();
  commit(record ? "Changes saved." : "Added.");
});
cancel.addEventListener("click", clearEditor);
filter.addEventListener("change", render);
companyFilter?.addEventListener("input", render);
clearEditor();
render();
