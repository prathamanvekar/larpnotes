const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");

function updateThemeLabel() {
  const dark = document.documentElement.dataset.theme === "dark";
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#202020" : "#ffffff");
  button?.setAttribute(
    "aria-label",
    `Switch to ${dark ? "light" : "dark"} theme`,
  );
}

button?.addEventListener("click", () => {
  const theme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("larpnotes-theme", theme);
  } catch {}
  updateThemeLabel();
});
updateThemeLabel();
document.documentElement.classList.add("enhanced");
