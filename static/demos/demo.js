const tracker = document.body.classList.contains("tracker");
const stages = tracker
  ? ["Saved", "Applied", "Interview"]
  : ["To Do", "In Progress", "Done"];
function addRow(title, stage) {
  const row = document.createElement("li");
  const name = document.createElement("strong");
  name.textContent = title;
  const status = document.createElement("select");
  status.setAttribute("aria-label", "Status for " + title);
  stages.forEach((value) => status.add(new Option(value, value)));
  status.selectedIndex = stage;
  row.append(name, status);
  document.querySelector("ul").append(row);
}
const examples = tracker
  ? ["Backend internship", "Software engineering role", "Graduate developer"]
  : ["Sketch the dashboard", "Build the Flask routes", "Review the schema"];
examples.forEach((name, index) => addRow(name, index));
document.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = event.target.querySelector("input");
  if (input.value.trim()) addRow(input.value.trim(), 0);
  input.value = "";
  input.focus();
});
