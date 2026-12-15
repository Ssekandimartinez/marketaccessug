const find = (s, node = document) => node.querySelector(s);
const toggle = find("#toggle");
toggle.onclick = () =>
  toggle.setAttribute(
    "aria-expanded",
    String(find("#nav").classList.toggle("open")),
  );
if (find("[name=token]")) {
  find("[name=token]").value = location.hash.slice(1);
  history.replaceState(null, "", "/reset");
}
const id = find("[data-view]")?.dataset.view;
function track(kind) {
  navigator.sendBeacon("/api/event", new URLSearchParams({ id, kind }));
}
if (id && document.visibilityState === "visible") track("View");
for (const a of document.querySelectorAll("[data-click]"))
  a.onclick = () => track(a.dataset.click);
for (const form of document.forms)
  form.addEventListener("submit", (e) => {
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
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.8),
  );
  if (!blob || blob.type !== "image/webp" || blob.size > 1500000)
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
for (const box of document.querySelectorAll("[data-ad]")) {
  const ad = box.dataset.ad,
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
