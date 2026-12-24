const steps = document.querySelectorAll(".steps a");
const preview = document.querySelector("figure a");
const image = preview.querySelector("img");
const caption = document.querySelector("figcaption");
for (const step of steps) {
  step.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    for (const item of steps) item.removeAttribute("aria-current");
    step.setAttribute("aria-current", "step");
    const title = step.querySelector("b").textContent;
    preview.href = step.href;
    image.src = step.href;
    image.alt = title + " — OpenEMS console";
    caption.textContent = step.lastChild.textContent + " · Sample data · Select image to enlarge";
  });
}

const frame = document.querySelector(".screen iframe");
const cursor = document.querySelector("#pointer");
const hint = document.querySelector("#hint");
const watch = document.querySelector("#watch");
const free = document.querySelector("#free");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width: 860px)");
let started = false;
let playback;

function takeOver(message = "Explore freely. Refresh to reset the simulation.") {
  started = true;
  playback?.abort();
  playback = undefined;
  cursor.setAttribute("hidden", "");
  watch.textContent = "▶ Replay walkthrough";
  hint.textContent = message;
}

function listenToViewer() {
  // These listeners belong to the embedded document and expire on reload.
  for (const event of ["pointerdown", "keydown", "wheel", "touchstart"]) {
    frame.contentDocument?.addEventListener(event, (input) => {
      if (input.isTrusted && (!started || playback)) takeOver();
    }, { capture: true, passive: true });
  }
}

function interrupt() {
  if (playback) takeOver();
}

frame.addEventListener("load", listenToViewer);
listenToViewer();
free.addEventListener("click", () => takeOver());
watch.addEventListener("click", playTour);
watch.hidden = free.hidden = false;
compact.addEventListener("change", interrupt);
reduced.addEventListener("change", interrupt);

async function playTour() {
  if (playback) {
    takeOver();
    return;
  }
  playback = new AbortController();
  const { signal } = playback;

  async function wait(ms) {
    await new Promise((resolve) => setTimeout(resolve, ms));
    signal.throwIfAborted();
  }

  async function point(selector, title) {
    hint.textContent = title;
    for (let n = 0; n < 80; n++) {
      const element = frame.contentDocument?.querySelector(selector);
      if (element?.getBoundingClientRect().width) {
        const box = element.getBoundingClientRect();
        const x = box.left + Math.min(70, box.width / 2);
        const y = box.top + box.height / 2;
        cursor.toggleAttribute("hidden", reduced.matches);
        cursor.style.transform = "translate(" + x + "px," + y + "px)";
        await wait(1500);
        return element;
      }
      await wait(150);
    }
    throw new Error("Console step unavailable");
  }

  try {
    if (started) frame.src = "console/";
    started = true;
    watch.textContent = "Ⅱ Stop walkthrough";
    await wait(900);
    const devices = await point('a[href$="#/endpoints"]', "1 / 3   Open Devices to see policy status across the fleet.");
    devices.click();
    await wait(900);
    const field = await point('input[placeholder*="Search"],input[placeholder*="Buscar"]', "2 / 3   Find the finance laptop by name.");
    // Dispatch native input events from the frame's own realm so React sees each change.
    const win = frame.contentWindow;
    const set = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, "value").set;
    let query = "";
    for (const char of "FIN-LAPTOP") {
      await wait(115);
      query += char;
      set.call(field, query);
      field.dispatchEvent(new win.Event("input", { bubbles: true }));
    }
    await wait(850);
    const laptop = await point('button[aria-label$="LAB-SP-001"]', "3 / 3   Open FIN-LAPTOP-01 and check the applied policy.");
    laptop.click();
    await wait(800);
    takeOver("Your turn. Inspect the device or close its details and try Web filter.");
  } catch (error) {
    if (!signal.aborted) {
      console.warn("Console walkthrough unavailable", error);
      takeOver("Explore manually or select Replay to try again. The illustrated guide is below.");
    }
  }
}

new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting && !started && !reduced.matches && !compact.matches) playTour();
}, { threshold: .42 }).observe(frame);
