const find = (s, node = document) => node.querySelector(s);
const searchToggle = find("#search-toggle");
const compactHeader = matchMedia("(max-width:800px)");
const compactFooter = matchMedia("(max-width:660px)");
function layoutFooter() {
  for (const group of document.querySelectorAll("footer details")) {
    group.name = compactFooter.matches ? "footer" : "";
    group.open = !compactFooter.matches;
    group.querySelector("summary").tabIndex = compactFooter.matches ? 0 : -1;
  }
}
compactFooter.addEventListener("change", layoutFooter);
layoutFooter();
for (const button of [find("#toggle"), searchToggle]) {
  if (!button) continue;
  const panel = document.getElementById(button.getAttribute("aria-controls"));
  function setOpen(open) {
    panel.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  }
  compactHeader.addEventListener("change", () => setOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !panel.classList.contains("open")) return;
    if (find(".pick-menu:not([hidden])", panel)) return;
    setOpen(false);
    button.focus();
  });
  button.onclick = () => {
    const open = !panel.classList.contains("open");
    setOpen(open);
    if (open && button === searchToggle) find(".finder input", panel).focus();
  };
  document.addEventListener("click", (e) => {
    if (!panel.classList.contains("open") || button.contains(e.target)) return;
    if (!panel.contains(e.target) || e.target.closest("a")) setOpen(false);
  }, true);
}
if (find("[name=token]")) {
  find("[name=token]").value = location.hash.slice(1);
  history.replaceState(null, "", "/reset");
}
const id = find("[data-view]")?.dataset.view;
function track(kind, adId = id) {
  navigator.sendBeacon("/api/event", new URLSearchParams({ id: adId, kind }));
}
if (id && document.visibilityState === "visible") track("View");
for (const a of document.querySelectorAll("[data-click]"))
  a.onclick = () => track(a.dataset.click, a.dataset.ad);
for (const form of document.forms)
  form.addEventListener("submit", (e) => {
    // Dialog forms stay open and manage their own pending state.
    if (form.method === "dialog") return;
    const b = e.submitter;
    if (!b) return;
    if (
      (b.value === "Removed" ||
        find("[name=deactivate]", form)?.checked ||
        ["/api/role", "/api/block", "/api/verify"].includes(
          form.getAttribute("action"),
        )) &&
      !confirm("Confirm this change?")
    ) {
      e.preventDefault();
      return;
    }
    b.setAttribute("aria-busy", "true");
    b.textContent = "Working…";
  });
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
const editor = find(".editor");
if (editor) {
  const category = find("[name=category]", editor);
  category.onchange = () => {
    for (const box of editor.querySelectorAll("[data-cat]")) {
      box.hidden = box.dataset.cat !== category.value;
      for (const el of box.querySelectorAll("input,select"))
        el.disabled = box.hidden;
    }
  };
  category.onchange();
  find("#preview").onclick = () => {
    const summary = find("#summary");
    summary.textContent = Array.from(new FormData(editor))
      .filter(([k, v]) => v && !["id", "images"].includes(k))
      .map(([k, v]) => k.replace("spec.", "") + " • " + v)
      .join("\n");
    for (const img of editor.querySelectorAll(".photos img"))
      summary.append(img.cloneNode());
  };
  editor.oninput = () => find("#summary").replaceChildren();
}
async function compress(file) {
  if (
    !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
    file.size > 10000000
  )
    throw Error("Choose JPEG, WebP or PNG up to 10 MB.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  let blob;
  try {
    for (const [edge, quality] of [[1600, 0.8], [1280, 0.72], [960, 0.67], [720, 0.6]]) {
      const scale = Math.min(1, edge / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", quality),
      );
      if (blob?.size && blob.size <= 240000) break;
    }
  } finally {
    image.close();
  }
  if (!blob || blob.type !== "image/webp" || blob.size > 240000)
    throw Error("Unable to compress. Choose a smaller photo.");
  // Keep just the opaque VP8 frame. Some browsers also emit a color profile.
  const buf = await blob.arrayBuffer(),
    view = new DataView(buf);
  for (let i = 12; i + 8 <= buf.byteLength;) {
    const size = view.getUint32(i + 4, true);
    const end = i + 8 + size + (size % 2);
    if (view.getUint32(i) === 0x56503820) {
      view.setUint32(4, end - i + 4, true);
      return new Blob([buf.slice(0, 12), buf.slice(i, end)], {
        type: "image/webp",
      });
    }
    i = end;
  }
  throw Error("Try a different image format.");
}
for (const box of document.querySelectorAll("[data-upload-ad]")) {
  const ad = box.dataset.uploadAd,
    list = find(".photos", box),
    input = find("[type=file]", box),
    progress = find("progress", box),
    output = find("output", box);
  function controls(item) {
    for (const label of ad ? ["Earlier", "Later", "Remove"] : ["Remove"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.onclick = () => {
        if (label === "Remove") item.remove();
        else if (label === "Earlier") item.previousElementSibling?.before(item);
        else item.nextElementSibling?.after(item);
        find("#summary")?.replaceChildren();
      };
      item.append(b);
    }
  }
  for (const item of list.children) controls(item);
  input.onchange = async () => {
    const buttons = box
      .closest("form")
      .querySelectorAll("button:not([type=button])");
    try {
      if (input.files.length + list.children.length > (ad ? 8 : 1))
        throw Error("Remove a photo before adding more.");
      buttons.forEach((b) => (b.disabled = true));
      input.disabled = true;
      progress.hidden = false;
      for (const file of input.files) {
        progress.value = 0;
        output.textContent = "Optimizing photo…";
        const blob = await compress(file);
        const result = await fetch("/api/presign?ad=" + ad, { method: "POST" });
        if (!result.ok)
          throw Error("Upload unavailable. Check sign-in or daily allowance.");
        const { key } = await result.json();
        output.textContent = "Uploading…";
        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", "/api/upload?key=" + key);
          xhr.upload.onprogress = (e) =>
            (progress.value = (100 * e.loaded) / e.total);
          xhr.onerror = xhr.ontimeout = () =>
            reject(Error("Connection failed. Please retry."));
          xhr.timeout = 90000;
          xhr.onload = () =>
            xhr.status === 204
              ? resolve()
              : reject(Error("Upload rejected. Try a different photo."));
          xhr.send(blob);
        });
        const item = document.createElement("div"),
          img = new Image(),
          hidden = document.createElement("input");
        img.alt = "Photo preview";
        img.src = "/media/" + key;
        hidden.type = "hidden";
        hidden.name = ad ? "images" : "avatar";
        hidden.value = key;
        item.append(img, hidden);
        controls(item);
        list.append(item);
        output.textContent = "Uploaded";
      }
    } catch (e) {
      output.textContent = e.message;
    } finally {
      buttons.forEach((b) => (b.disabled = false));
      input.disabled = false;
      input.value = "";
      progress.hidden = true;
    }
  };
}

if (searchToggle) {
  const finder = find(".finder");
  const area = find("[name=location]", finder);
  const scope = find("#scope");
  area.oninput = () => {
    scope.disabled = !area.value.trim();
  };
  finder.addEventListener("submit", () => {
    area.name = scope.disabled ? "location" : scope.value;
  });
  const strip = find(".departments .categories");
  const next = find(".cat-next");

  const prev = find(".cat-prev");
  const department = find(".departments");
  const triggers = strip.querySelectorAll("[data-dept]");
  const menus = department.querySelectorAll("[data-menu]");
  const picker = find(".picker");
  const togglePicker = find(".pick-toggle");
  const choices = find(".pick-menu");
  compactHeader.addEventListener("change", () => {
    showPicker(false);
    showDepartment();
  });
  function showPicker(open) {
    choices.hidden = !open;
    togglePicker.setAttribute("aria-expanded", String(open));
    if (open) showDepartment();
  }
  function showDepartment(slug) {
    for (const menu of menus) menu.hidden = menu.dataset.menu !== slug;
    for (const link of triggers)
      link.setAttribute("aria-expanded", String(link.dataset.dept === slug));
    if (slug) {
      showPicker(false);
      const popup = find(".welcome");
      if (popup) popup.hidden = true;
    }
  }
  for (const link of triggers) {
    if (link.pathname === location.pathname)
      link.setAttribute("aria-current", "page");
    link.onmouseenter = () => showDepartment(link.dataset.dept);
    link.onkeydown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        showDepartment(link.dataset.dept);
        find(".mega:not([hidden]) a").focus();
      }
    };
  }
  for (const menu of menus)
    find("button", menu).onclick = () => showDepartment();
  department.onmouseleave = () => showDepartment();
  department.onfocusout = (e) => {
    if (!department.contains(e.relatedTarget)) showDepartment();
  };
  function move(dir) {
    showDepartment();
    strip.scrollBy({
      left: dir * strip.clientWidth * 0.72,
      behavior: "smooth",
    });
  }
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  strip.onscroll = () => {
    prev.hidden = strip.scrollLeft < 1;
    next.disabled =
      strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  };
  togglePicker.onclick = () => showPicker(choices.hidden);
  const options = choices.querySelectorAll("[data-options]");
  for (const item of choices.querySelectorAll("[data-choice]")) {
    const slug = item.dataset.choice;
    if (!item.dataset.sub)
      item.onmouseenter = item.onfocus = () => {
        for (const group of options)
          group.hidden = group.dataset.options !== slug;
      };
    item.onclick = () => {
      if (
        compactHeader.matches &&
        slug &&
        !item.dataset.sub &&
        !item.hasAttribute("data-ready")
      ) {
        for (const other of choices.querySelectorAll("[data-ready]"))
          other.removeAttribute("data-ready");
        item.setAttribute("data-ready", "");
        item.onmouseenter();
        return;
      }
      finder.elements.namedItem("category").value = slug;
      finder.elements.namedItem("sub").value = item.dataset.sub || "";
      find("span", togglePicker).textContent = item.textContent;
      showPicker(false);
      togglePicker.focus();
    };
  }
  function dismissMenus(e) {
    if (!picker.contains(e.target)) showPicker(false);
    if (!department.contains(e.target)) showDepartment();
  }
  document.addEventListener("pointerdown", dismissMenus);
  document.addEventListener("click", dismissMenus, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!choices.hidden) togglePicker.focus();
      showPicker(false);
      showDepartment();
    }
  });
  picker.onfocusout = (e) => {
    if (e.relatedTarget && !picker.contains(e.relatedTarget)) showPicker(false);
  };
  const welcome = find(".welcome");
  if (welcome) {
    try {
      welcome.hidden = sessionStorage.getItem("welcomeClosed") === "1";
    } catch {}
    const closeWelcome = () => {
      welcome.hidden = true;
      try {
        sessionStorage.setItem("welcomeClosed", "1");
      } catch {}
    };
    find("button", welcome).onclick = closeWelcome;
    function dismissWelcome(e) {
      if (!welcome.contains(e.target)) closeWelcome();
    }
    document.addEventListener("pointerdown", dismissWelcome);
    document.addEventListener("click", dismissWelcome, true);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeWelcome();
    });
  }
}
const panel = find(".filter-panel");
if (panel) {
  const mobile = matchMedia("(max-width:800px)");
  panel.open = !mobile.matches;
  mobile.onchange = () => {
    panel.open = !mobile.matches;
  };
}
const gallery = find(".showcase .grid");
if (gallery && gallery.children.length > 1) {
  const advance = document.createElement("button");
  advance.className = "gallery-next";
  advance.setAttribute("aria-label", "Next gallery ad");
  advance.textContent = String.fromCharCode(8250);
  advance.onclick = () => gallery.append(gallery.firstElementChild);
  gallery.after(advance);
}

for (const button of document.querySelectorAll(".demo-heart")) {
  const key = "demo-favourite:" + button.dataset.demo;
  try {
    button.setAttribute("aria-pressed", String(localStorage.getItem(key) === "1"));
  } catch { /* Storage may be disabled. */ }
  button.addEventListener("click", () => {
    const saved = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(saved));
    try {
      if (saved) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
    } catch { /* Keep the selection for this page. */ }
  });
}

for (const viewer of document.querySelectorAll(".photo-viewer")) {
  const thumbs = [...viewer.querySelectorAll(".photo-strip button")];
  if (!thumbs.length) continue;
  const full = find(".photo-full", viewer);
  let current = 0;
  function showPhoto(index) {
    current = (index + thumbs.length) % thumbs.length;
    const selected = thumbs[current];
    const crop = selected.dataset.crop;
    full.href = find("img", full).src = find("img", selected).src;
    full.dataset.crop = crop;
    const zoom = thumbs.some(t => t.dataset.crop !== "0");
    find("output span", viewer).textContent = zoom
      ? (current ? "Close-up " + current : "1 / 1")
      : (current + 1) + " / " + thumbs.length;
    thumbs.forEach((t,i) => t.setAttribute("aria-pressed", String(i === current)));
    const strip = selected.parentElement;
    strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
  }
  thumbs.forEach((thumb,i) => thumb.onclick = () => showPhoto(i));
  for (const btn of viewer.querySelectorAll("[data-step]"))
    btn.onclick = () => showPhoto(current + Number(btn.dataset.step));
  viewer.onkeydown = e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      showPhoto(current + (e.key === "ArrowLeft" ? -1 : 1));
    }
  };
  let start;
  full.ontouchstart = e => { start = e.touches[0]; };
  full.ontouchend = e => {
    if (!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy))) showPhoto(current + Math.sign(dx));
    start = null;
  };
}

const mailbox = find("[data-inbox]");
if (mailbox) {
  const thread = mailbox.classList.contains("thread");
  const latest = mailbox.dataset.page === "1";
  let seen;
  async function markRead() {
    const {last,ad,buyer} = mailbox.dataset;
    if (!latest || !last || last === seen || document.hidden ||
        mailbox.scrollHeight - mailbox.clientHeight - mailbox.scrollTop > 24) return;
    seen = last;
    try {
      const response = await fetch("/api/read-messages", {
        method:"POST", body:new URLSearchParams({id:ad,buyer,through:last})
      });
      if (!response.ok) seen = undefined;
    } catch { seen = undefined; }
  }
  if (latest) {
    mailbox.scrollTop = mailbox.scrollHeight;
    mailbox.addEventListener("scroll", markRead);
    markRead();
  }
  let pending = false;
  async function refreshInbox() {
    if (pending || document.hidden || (thread && !latest)) return;
    pending = true;
    try {
      const response = await fetch(location.href);
      if (response.redirected || response.status === 404) return location.reload();
      if (!response.ok) return;
      const page = new DOMParser().parseFromString(await response.text(),"text/html");
      const next = find("[data-inbox]",page);
      if (!next || next.dataset.inbox !== mailbox.dataset.inbox ||
          next.dataset.active !== mailbox.dataset.active) return location.reload();
      const badge = find('#nav a[href="/inbox"]');
      if (badge) badge.textContent = find('#nav a[href="/inbox"]',page).textContent;
      if (thread ? next.dataset.last !== mailbox.dataset.last : next.innerHTML !== mailbox.innerHTML) {
        const pinned = mailbox.scrollHeight - mailbox.clientHeight - mailbox.scrollTop < 24;
        mailbox.replaceChildren(...next.childNodes);
        if (thread) mailbox.dataset.last = next.dataset.last;
        if (thread && pinned) mailbox.scrollTop = mailbox.scrollHeight;
      }
      markRead();
    } catch { /* Retry after temporary connection loss. */ }
    finally { pending = false; }
  }
  setInterval(refreshInbox, 8000);
  document.addEventListener("visibilitychange", refreshInbox);
}

const previewChat = find(".sample-inbox");
if (previewChat) {
  const input = find("textarea",previewChat);
  const log = find(".thread",previewChat);
  find("button",previewChat).onclick = () => {
    if (!input.value.trim()) return input.focus();
    const bubble = document.createElement("article");
    bubble.className = "outgoing";
    const message = document.createElement("p");
    message.textContent = input.value.trim();
    bubble.append(message);
    log.hidden = false;
    log.append(bubble);
    log.scrollTop = log.scrollHeight;
    input.value = "";
    input.focus();
  };
}

if (previewChat) {
  find('.write a[href="#compose"]').addEventListener("click", () => {
    previewChat.open = true;
    find("textarea", previewChat).focus();
  });
}

for (const menu of document.querySelectorAll('.seller-menu [role="navigation"], .rail-links')) {
  const current = menu.querySelector('[aria-current="page"]');
  if (!current) continue;
  const observer = new ResizeObserver(() => {
    if (menu.scrollWidth <= menu.clientWidth) return;
    const tab = current.getBoundingClientRect();
    const bounds = menu.getBoundingClientRect();
    menu.scrollLeft += tab.left - bounds.left - (bounds.width - tab.width) / 2;
  });
  observer.observe(menu);
}
for (const button of document.querySelectorAll(".password-toggle")) {
  const input = button.parentElement.querySelector("input");
  button.onclick = () => {
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    button.classList.toggle("revealed", reveal);
    button.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
  };
}

const themePicker = document.querySelector("#dashboard-theme");
if (themePicker) {
  const dashboard = themePicker.closest("main");
  try {
    const saved = localStorage.getItem("dashboard-theme");
    themePicker.value = saved === "night" || saved === "teal" ? "night" : "light";
  } catch { /* Storage may be disabled. */ }
  dashboard.dataset.theme = themePicker.value;
  themePicker.onchange = () => {
    dashboard.dataset.theme = themePicker.value;
    try {
      localStorage.setItem("dashboard-theme", themePicker.value);
    } catch { /* Keep the selection for this page. */ }
  };
}

const feedback = find("#visit-feedback");
if (feedback) {
  const key = "visit-feedback-shown";
  const thread = find(".thread");
  const form = find("form", feedback);
  const close = find("button", feedback);
  close.onclick = () => feedback.close();

  function scheduleSurvey() {
    try {
      if (sessionStorage.getItem(key)) return;
    } catch { /* Storage may be disabled. */ }
    if (location.pathname.startsWith("/inbox/") &&
        (!thread || thread.dataset.active === "false" ||
         (thread.dataset.page && thread.dataset.page !== "1") ||
         !find(".incoming", thread) || !find(".outgoing", thread))) return;
    observer?.disconnect();
    function showWhenIdle() {
      if (document.hidden || find("dialog[open]") ||
          document.activeElement.matches("input,textarea,select,[contenteditable=true]")) {
        setTimeout(showWhenIdle, 3000);
        return;
      }
      feedback.showModal();
      try { sessionStorage.setItem(key, "1"); } catch { /* Optional storage. */ }
    }
    setTimeout(showWhenIdle, 5000);
  }
  const observer = thread && new MutationObserver(scheduleSurvey);
  observer?.observe(thread, {childList: true});
  scheduleSurvey();

  form.onsubmit = async (event) => {
    event.preventDefault();
    const send = find("button", form);
    const status = find('[role="status"]', feedback);
    if (send.disabled) return;
    send.disabled = true;
    try {
      const response = await fetch(form.action, {method:"POST", body:new FormData(form)});
      if (!response.ok || !(await response.text()).includes("data-survey-sent")) throw Error();
      form.remove();
      find("h2", feedback).textContent = "Thanks for your feedback!";
      status.textContent = "Your feedback has been recorded.";
      close.focus();
    } catch {
      status.textContent = "We could not confirm your response. Please try again.";
      send.disabled = false;
      send.removeAttribute("aria-busy");
      send.textContent = "Send feedback";
    }
  };
}

const feedView = find("#phone-feed button");
if (feedView) {
  feedView.onclick = () => {
    const active = document.body.classList.toggle("phone-list");
    feedView.setAttribute("aria-pressed", String(active));
  };
  find(".phone-links button").onclick = () => find("#ask-market").click();
}

const productShare = find(".ad-share[data-url]");
if (productShare) {
  const { url, caption } = productShare.dataset;
  const status = find('[role="status"]', productShare);
  const manual = find("textarea", productShare);
  const native = find("[data-native]", productShare);
  const data = { title: document.title, text: caption, url };
  if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
    native.hidden = false;
    native.onclick = async () => {
      manual.hidden = true;
      status.textContent = "";
      try {
        await navigator.share(data);
      } catch (error) {
        if (error.name !== "AbortError")
          status.textContent = "Couldn’t open sharing. Copy the link instead.";
      }
    };
  }
  for (const button of productShare.querySelectorAll("[data-copy]")) {
    button.hidden = false;
    button.onclick = async () => {
      const linkOnly = button.dataset.copy === "link";
      const text = linkOnly ? url : caption + "\n" + url;
      manual.hidden = true;
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = linkOnly ? "Link copied." : "Caption and link copied.";
      } catch {
        status.textContent = "Select and copy the text below.";
        manual.value = text;
        manual.hidden = false;
        manual.focus();
        manual.select();
      }
    };
  }
}
