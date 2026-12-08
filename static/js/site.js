const themeButton = document.querySelector(".theme");
themeButton.addEventListener("click", () => {
  const next =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("portfolio-theme", next);
  } catch {}
});
const menuButton = document.querySelector(".mobile-menu");
function toggleMenu(open) {
  document.querySelector("#menu").classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
}
menuButton.addEventListener("click", () =>
  toggleMenu(menuButton.getAttribute("aria-expanded") !== "true"),
);
document
  .querySelector("#menu")
  .addEventListener("click", () => toggleMenu(false));
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    menuButton.getAttribute("aria-expanded") === "true"
  ) {
    toggleMenu(false);
    menuButton.focus();
  }
});
const filters = document.querySelectorAll(".filters button");
filters.forEach((button) =>
  button.addEventListener("click", () => {
    filters.forEach((other) =>
      other.setAttribute("aria-pressed", String(other === button)),
    );
    document.querySelectorAll("[data-category]").forEach((card) => {
      card.hidden =
        !button.hasAttribute("data-all") &&
        card.dataset.category !== button.dataset.filter;
    });
  }),
);
document.querySelector(".pdf")?.addEventListener("toggle", (event) => {
  const frame = event.target.querySelector("iframe");
  if (event.target.open && !frame.hasAttribute("src"))
    frame.src = frame.dataset.src;
});

const demoPanel = document.querySelector("#project-demo");
const demoTitle = document.querySelector("#project-demo-title");
const demoFrame = document.querySelector("#project-demo-frame");
const demoFull = document.querySelector("#project-demo-full");
let activeDemo;

document.querySelectorAll(".demo-launch").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    activeDemo = link;
    const name = link.dataset.demo;
    demoTitle.textContent = name;
    demoFrame.title = name + " interactive demo";
    if (demoFrame.src !== link.href) demoFrame.src = link.href;
    demoFull.href = link.href;
    demoPanel.hidden = false;
    demoTitle.focus({preventScroll: true});
    demoPanel.scrollIntoView({block: "start"});
  });
});

document.querySelector("#project-demo-close").addEventListener("click", () => {
  demoPanel.hidden = true;
  activeDemo?.focus();
});
