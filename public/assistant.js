(() => {
  const dialog = document.querySelector("#market-help");
  const form = dialog.querySelector("form"),
    input = form.querySelector("input"),
    log = dialog.querySelector(".help-log");
  let questions = [],
    pending;
  document.querySelector("#ask-market").onclick = () => {
    dialog.showModal();
    input.focus();
  };
  dialog.querySelector(".help-title button").onclick = () => dialog.close();
  dialog.onclose = () => {
    pending?.abort();
    pending = null;
    questions = [];
    log.querySelectorAll(".bubble").forEach((el) => el.remove());
    form.querySelector("button").disabled = false;
    input.value = "";
    log.scrollTop = 0;
  };
  function bubble(message) {
    const el = document.createElement("div");
    el.className = "bubble";
    el.textContent = message;
    log.append(el);
    return el;
  }
  for (const b of log.querySelectorAll("button"))
    b.onclick = () => {
      if (pending) return;
      input.value = b.textContent;
      form.requestSubmit();
    };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || pending) return;
    const request = (pending = new AbortController());
    const timer = setTimeout(() => request.abort(), 20000);
    form.querySelector("button").disabled = true;
    bubble(q).classList.add("visitor");
    input.value = "";
    input.focus();
    const answer = bubble("Checking the guides…");
    log.scrollTop = log.scrollHeight;
    const next = [...questions, q].slice(-4);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
        signal: request.signal,
      });
      if (res.status === 429) {
        answer.textContent =
          "Please try again in ten minutes or contact human support.";
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      if (request !== pending) return;
      questions = next;
      answer.textContent = data.answer;
      const link = document.createElement("a");
      link.href = data.href;
      link.textContent =
        (data.generated ? "Learn more · " : "Guide · ") + data.label;
      answer.append(link);
    } catch {
      answer.textContent =
        "I couldn’t connect. Please try again or contact human support.";
    } finally {
      clearTimeout(timer);
      if (request === pending) {
        pending = null;
        form.querySelector("button").disabled = false;
        log.scrollTop = log.scrollHeight;
      }
    }
  };
})();
