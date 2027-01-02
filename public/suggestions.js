for (const input of document.querySelectorAll("input[data-sellers]")) {
  const menu = document.createElement("nav");
  menu.className = "seller-suggestions";
  menu.setAttribute("aria-label", "Matching sellers and businesses");
  document.body.append(menu);
  let timer, request;
  function closeMenu() {
    clearTimeout(timer);
    request?.abort();
    menu.replaceChildren();
  }
  function suggest() {
    closeMenu();
    const term = input.value.trim();
    if (!term) return;
    timer = setTimeout(async () => {
      request = new AbortController();
      const {signal} = request;
      try {
        const response = await fetch("/api/sellers?q=" + encodeURIComponent(term.slice(0,120)), {signal});
        if (!response.ok) return;
        const profiles = await response.json();
        if (signal.aborted || document.activeElement !== input) return;
        const rect = input.getBoundingClientRect();
        menu.style.width = Math.min(innerWidth - 24, Math.max(300, rect.width)) + "px";
        menu.style.left = Math.max(12, Math.min(rect.left, innerWidth - 12 - parseFloat(menu.style.width))) + "px";
        menu.style.top = rect.bottom + 8 + "px";
        menu.style.maxHeight = Math.max(0, innerHeight - rect.bottom - 20) + "px";
        for (const profile of profiles) {
          const link = document.createElement("a");
          link.href = profile.href;
          link.textContent = profile.name + " · " + profile.kind;
          menu.append(link);
        }
      } catch {
        // The search form still works if suggestions are unavailable.
      }
    }, 220);
  }
  function navigate(event) {
    if (!menu.childElementCount) return;
    if (event.key === "Escape") {
      input.focus();
      closeMenu();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const items = [input, ...menu.children];
      const delta = event.key === "ArrowDown" ? 1 : -1;
      items[(items.indexOf(event.target) + delta + items.length) % items.length].focus();
    }
  }
  input.addEventListener("input", suggest);
  input.addEventListener("focus", e => { if (!menu.contains(e.relatedTarget)) suggest(); });
  for (const element of [input, menu]) {
    element.addEventListener("keydown", navigate);
    element.addEventListener("focusout", e => {
      if (e.relatedTarget !== input && !menu.contains(e.relatedTarget)) closeMenu();
    });
  }
  window.addEventListener("resize", closeMenu);
  window.addEventListener("scroll", closeMenu);
}
