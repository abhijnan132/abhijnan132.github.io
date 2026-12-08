(() => {
  let theme;
  try {
    theme = localStorage.getItem("portfolio-theme");
  } catch {}
  document.documentElement.dataset.theme = theme || "dark";
})();
