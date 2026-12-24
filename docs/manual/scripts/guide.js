"use strict";

const root = document.documentElement;
const en = root.lang === "en";
const select = (selector) => document.querySelector(selector);
const nav = select("#nav");
const menu = select(".menu");
const theme = select(".theme");
const search = select("#search");
const query = search.querySelector("input");
const matches = search.querySelector(".matches");
const zoom = select("#zoom");
const base = new URL(root.dataset.base + "/", location.href);
const translated = new Set(Array.from(document.querySelectorAll("#nav section a"), (a) => a.pathname));

function changeMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.onclick = () => changeMenu(!nav.classList.contains("open"));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target) && !nav.contains(event.target)) changeMenu(false);
});
root.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
try {
  root.dataset.theme = localStorage.getItem("openems-docs-theme") || root.dataset.theme;
} catch {
  console.info("Theme preferences are unavailable.");
}
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("openems-docs-theme", root.dataset.theme);
  } catch {
    console.info("Using the selected theme for this visit only.");
  }
};

const normalize = (value) => value.normalize("NFD").replace(/\p{Mark}/gu, "").toLowerCase();
let index;
function renderResults() {
  if (!index) return;
  const words = normalize(query.value).split(/\s+/).filter(Boolean);
  matches.replaceChildren();
  const entries = index.filter((item) => words.every((word) => item.key.includes(word)));
  const score = (item) => words.filter((word) => item.heading.includes(word)).length;
  if (words.length) entries.sort((a,b) => score(b) - score(a));
  for (const item of entries.slice(0, 9)) {
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.title;
    const detail = document.createElement("small");
    detail.textContent = item.text.slice(0, 120);
    link.append(detail);
    matches.append(link);
  }
  if (!entries.length) matches.textContent = en ? "No matches. Try a shorter term." : "Sem resultados. Tente um termo mais curto.";
}
async function openSearch() {
  changeMenu(false);
  search.showModal();
  query.select();
  if (!index) {
    matches.textContent = en ? "Loading…" : "Carregando…";
    try {
      const response = await fetch(new URL("search/search_index.json", base));
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      index = data.docs.flatMap((item) => {
        const url = new URL(item.location || "./", base);
        if (url.origin !== location.origin || !translated.has(url.pathname)) return [];
        return [{ ...item, href: url.href, heading: normalize(item.title), key: normalize(item.title + " " + item.text) }];
      });
    } catch {
      matches.textContent = en ? "Search is unavailable. Use the section links." : "Busca indisponível. Use os links das seções.";
      return;
    }
  }
  renderResults();
}
select(".search").onclick = openSearch;
query.oninput = renderResults;
query.onkeydown = (event) => {
  if (event.key === "Enter" || event.key === "ArrowDown") {
    event.preventDefault();
    const link = matches.querySelector("a");
    if (event.key === "Enter") link?.click();
    else link?.focus();
  }
};
matches.onkeydown = (event) => {
  if (event.key === "ArrowUp") (event.target.previousElementSibling || query).focus();
  if (event.key === "ArrowDown") event.target.nextElementSibling?.focus();
};
search.addEventListener("click", (event) => {
  if (event.target.closest("a")) search.close();
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (!search.open && !zoom.open) openSearch();
  } else if (event.key === "Escape" && search.open) {
    event.preventDefault();
    search.close();
  } else if (event.key === "Escape" && nav.classList.contains("open")) {
    changeMenu(false);
    menu.focus();
  }
});
for (const image of document.querySelectorAll("figure img")) {
  const button = document.createElement("button");
  button.className = "enlarge";
  button.setAttribute("aria-label", (en ? "Enlarge " : "Ampliar ") + image.alt);
  image.replaceWith(button);
  button.append(image);
  button.onclick = () => {
    const full = zoom.querySelector("img");
    full.src = image.src;
    full.alt = image.alt;
    zoom.showModal();
  };
}
for (const block of document.querySelectorAll(".highlight pre")) {
  const button = document.createElement("button");
  const label = en ? "Copy" : "Copiar";
  button.textContent = label;
  block.before(button);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(block.textContent);
      button.textContent = en ? "Copied" : "Copiado";
    } catch {
      button.textContent = en ? "Select text to copy" : "Selecione o texto";
    }
    setTimeout(() => { button.textContent = label; }, 2000);
  };
}
const sections = Array.from(document.querySelectorAll('aside a[href^="#"]'));
function updateSection() {
  const active = sections.filter((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))?.getBoundingClientRect().top <= 130).pop();
  for (const a of sections) a.classList.toggle("active", a === active);
}
window.addEventListener("scroll", updateSection, { passive: true });
updateSection();
