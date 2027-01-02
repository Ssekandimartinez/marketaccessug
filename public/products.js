(async () => {
  const root = document.querySelector("#product-demo");
  const get = (selector) => root.querySelector(selector);
  const category = get("select"),
    search = get("input"),
    grid = get(".product-grid");
  const status = get("[role=status]"),
    dialog = get("dialog"),
    photo = get("dialog img");
  const [prev, next] = root.querySelectorAll(".product-pages button");
  const url = (key, size = "small") =>
    "https://amazon-berkeley-objects.s3.amazonaws.com/images/" +
    size +
    "/" +
    key.slice(0, 2) +
    "/" +
    key +
    ".jpg";
  const load = async (name) => {
    const result = await fetch("/products/" + name + ".json");
    if (!result.ok) throw Error("Catalog unavailable");
    return result.json();
  };
  const image = (key) => {
    const img = new Image();
    img.alt = "";
    img.loading = "lazy";
    img.src = url(key);
    img.onerror = () => {
      img.onerror = null;
      img.src = url(key, "original");
    };
    return img;
  };
  let selection = 0;
  function show([title, keys, listingKey]) {
    get("dialog h2").textContent = title;
    get(".product-listing").href = "/sample/" + listingKey + "-ab00-4000-8000-000000000001";
    const thumbs = get(".product-thumbs");
    photo.alt = title;
    function select(key) {
      const request = ++selection;
      const original = new Image();
      const link = get("dialog a");
      photo.src = url(key);
      original.onload = () => {
        if (request === selection) photo.src = original.src;
      };
      original.onerror = () => {
        if (request === selection) link.href = photo.src;
      };
      link.href = original.src = url(key, "original");
      Array.from(thumbs.children).forEach((b, i) =>
        b.setAttribute("aria-pressed", String(keys[i] === key)),
      );
    }
    thumbs.replaceChildren(
      ...keys.map((key, i) => {
        const btn = document.createElement("button");
        btn.setAttribute("aria-label", "View photo " + (i + 1));
        btn.append(image(key));
        btn.onclick = () => select(key);
        return btn;
      }),
    );
    select(keys[0]);
    dialog.showModal();
  }
  let covers, guides, items = [],
    matches = [],
    page = 0;
  const size = 24;
  function render(n) {
    page = n;
    const total = Math.ceil(matches.length / size);
    prev.disabled = page === 0;
    next.disabled = page + 1 >= total;
    get(".product-pages span").textContent = total
      ? page + 1 + " / " + total
      : "";
    status.textContent =
      matches.length.toLocaleString("en") +
      " products with " +
      matches
        .reduce((sum, item) => sum + item[1].length, 0)
        .toLocaleString("en") +
      " photos";
    grid.replaceChildren(
      ...matches.slice(n * size, (n + 1) * size).map((item) => {
        const [title, keys] = item;
        const btn = document.createElement("button"),
          label = document.createElement("span");
        const count = document.createElement("small");
        label.textContent = title;
        count.textContent =
          keys.length === 1 ? "1 photo" : keys.length + " photos";
        btn.append(image(keys[0]), label, count);
        btn.onclick = () => show(item);
        return btn;
      }),
    );
  }
  function filter() {
    const query = search.value.trim().toLowerCase();
    matches = items.filter(([title]) => title.toLowerCase().includes(query));
    render(0);
  }
  search.oninput = filter;
  prev.onclick = () => {
    render(page - 1);
    category.scrollIntoView({ block: "center" });
  };
  next.onclick = () => {
    render(page + 1);
    category.scrollIntoView({ block: "center" });
  };
  async function change(initialItems) {
    category.disabled = search.disabled = prev.disabled = next.disabled = true;
    search.value = "";
    status.textContent = "Loading products...";
    grid.replaceChildren();
    try {
      items = (initialItems ?? await load(category.value)).map(([title, keys]) => {
        const id = keys[0], cover = covers[id];
        const ordered = cover ? [cover, ...keys.filter(k => k !== cover)] : keys;
        return [guides[id] || title, ordered, id];
      });
      filter();
    } catch {
      items = [];
      status.textContent =
        "Could not load products. Choose another category or refresh.";
    } finally {
      category.disabled = search.disabled = false;
    }
  }
  try {
    const [groups, coverMap, guideMap, first] = await Promise.all([
      load("index"), load("covers"), load("size-guides"), load("0").catch(() => null),
    ]);
    covers = coverMap;
    guides = guideMap;
    groups.forEach(({ name, count }, i) =>
      category.add(
        new Option(
          name + " (" + count.toLocaleString("en") + " photos)",
          String(i),
        ),
      ),
    );
    category.onchange = () => change();
    await change(first);
  } catch {
    status.textContent = "Could not load the catalog. Refresh to try again.";
  }
})();
