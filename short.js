(() => {
  "use strict";

  // Advanced Short Question Test: 4-mark questions generated from the NBF 11th
  // class Biology book, NOT FBISE past paper questions. The student writes an
  // answer, opens the marking points and ticks the ones the answer contains.
  // The questions cover summative SLOs only (checked by tools/make_short.py).
  const DATA = "data/short-biology.json?v=1";
  const CHAPTERS = ["Cells and Sub-Cellular Organelles", "Molecular Biology", "Enzymes", "Bioenergetics", "Acellular Life",
    "Prokaryotes", "Protista and Fungi", "Kingdom Plantae", "Diversity in Plant Functions", "Animalia",
    "Reproduction", "Inheritance", "Chromosome and DNA", "Evolution", "Ecology"];
  // 2027 paper: 80 minutes for the 40 marks of Sections B and C.
  const MINUTES_PER_MARK = 2;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const chapterName = (n) => `${n}. ${CHAPTERS[n - 1]}`;
  const half = (n) => (n % 1 ? `${Math.floor(n) || ""}½` : String(n));
  const markWord = (n) => `${half(n)} mark${n > 1 ? "s" : ""}`;
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  let pool = [];
  let selected = new Set();
  let count = 7;
  let test = [];

  function show(section) {
    for (const id of ["setup", "test", "result"]) $(id).hidden = id !== section;
    window.scrollTo({ top: section === "setup" ? 0 : $(section).offsetTop - 70, behavior: "smooth" });
  }

  // ---- Setup ----
  function usable() {
    return pool.filter((q) => selected.has(q.chapter) && !($("skipLow").checked && q.conf !== "high"));
  }

  function updatePool() {
    const n = usable().length;
    $("pool").textContent = selected.size ? `${n} question${n === 1 ? "" : "s"} available` : "Pick at least one chapter";
    $("startBtn").disabled = n === 0;
    document.querySelectorAll(".chap input").forEach((i) => { i.checked = selected.has(Number(i.value)); });
  }

  function renderChapters() {
    $("chapters").innerHTML = CHAPTERS.map((_, i) => {
      const n = i + 1;
      return `<label class="chap"><input type="checkbox" value="${n}">
        <span>${esc(chapterName(n))}</span><b>${pool.filter((q) => q.chapter === n).length}</b></label>`;
    }).join("");
    $("chapters").querySelectorAll("input").forEach((i) => i.addEventListener("change", () => {
      const n = Number(i.value);
      if (i.checked) selected.add(n); else selected.delete(n);
      updatePool();
    }));
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---- Test ----
  // The topic is not shown before the marking points are open, because it can give the answer away.
  function qHead(q, i) {
    const [head, ...rows] = q.table;
    const cells = (row, tag) => `<tr>${row.map((c) => `<${tag}>${esc(c)}</${tag}>`).join("")}</tr>`;
    return `<div class="q-meta"><span class="qno">Q${i + 1}</span>
      <span class="chap-tag">Ch ${q.chapter}</span>
      <span class="gen-tag">Practice</span>
      <span class="q-marks">${q.split.includes("+") ? `${esc(q.split)} = ` : ""}${q.marks} marks</span></div>
      <p class="q-text">${esc(q.text)}</p>
      ${head ? `<div class="q-table"><table>${cells(head, "th")}${rows.map((r) => cells(r, "td")).join("")}</table></div>` : ""}`;
  }

  const groupTitle = (g) => (sum(g.points.map((p) => p[1])) > g.need ? `Any of these, up to ${markWord(g.need)}` : "");

  function pointsHtml(q, i) {
    return `<p class="mark-title">Model answer. Tick each point that your answer has:</p>
      ${q.groups.map((g, k) => {
        const title = groupTitle(g);
        return `<fieldset class="mark-group${title ? " any" : ""}">${title ? `<legend>${title}</legend>` : ""}
          ${g.points.map(([text, marks], p) => `<label class="opt point"><input type="checkbox" data-q="${i}" data-g="${k}" data-p="${p}">
            <span>${esc(text)}</span><b>${half(marks)}</b></label>`).join("")}</fieldset>`;
      }).join("")}
      <p class="verdict"><strong id="score${i}">0 / ${q.marks}</strong>
        <span class="muted">${esc(q.topic)} · NBF Biology 11, PDF page ${q.pages.join(", ")}</span>
        <span class="conf ${esc(q.conf)}">${q.conf === "high" ? "High" : "Medium"} confidence</span></p>
      ${q.note ? `<p class="unsure-note">${esc(q.note)}</p>` : ""}`;
  }

  function startTest(questions) {
    test = shuffle(questions.slice()).map((q) => ({ ...q, open: false, ticks: q.groups.map((g) => g.points.map(() => false)) }));
    $("unmarkedNote").hidden = true;
    finishPending = false;
    const marks = sum(test.map((q) => q.marks));
    $("time").textContent = `${marks} marks. At the speed of the 2027 paper this takes about ${marks * MINUTES_PER_MARK} minutes.`;
    $("qlist").innerHTML = test.map((q, i) => `
      <li class="q tq c-${esc(q.conf)}" id="tq${i}">
        ${qHead(q, i)}
        <textarea class="answer" rows="4" aria-label="Your answer to question ${i + 1} (optional)" placeholder="Write your answer here, or on paper"></textarea>
        <button type="button" class="pill reveal" data-q="${i}" aria-expanded="false" aria-controls="points${i}">Show marking points</button>
        <div class="marking" id="points${i}" hidden></div>
      </li>`).join("");
    updateProgress();
    show("test");
  }

  // Marks of one group are capped at what the group is worth ("any 2" gives 2 at most).
  const groupScore = (q, k) => Math.min(q.groups[k].need, sum(q.groups[k].points.map((p, j) => (q.ticks[k][j] ? p[1] : 0))));
  const score = (q) => sum(q.groups.map((_, k) => groupScore(q, k)));

  function updateProgress() {
    $("progress").innerHTML = `<strong>${test.filter((q) => q.open).length}</strong> of ${test.length} marked · score <strong>${half(sum(test.map(score)))}</strong>`;
  }

  function reveal(btn) {
    const i = Number(btn.dataset.q);
    const box = $(`points${i}`);
    if (!test[i].open) {
      test[i].open = true;
      box.innerHTML = pointsHtml(test[i], i);
      $("unmarkedNote").hidden = true;
      finishPending = false;
      updateProgress();
    }
    box.hidden = !box.hidden;
    btn.textContent = box.hidden ? "Show marking points" : "Hide marking points";
    btn.setAttribute("aria-expanded", String(!box.hidden));
  }

  function tick(input) {
    const { q: i, g, p } = input.dataset;
    const q = test[i];
    q.ticks[g][p] = input.checked;
    $(`score${i}`).textContent = `${half(score(q))} / ${q.marks}`;
    updateProgress();
  }

  // ---- Result ----
  let finishPending = false;
  function finish() {
    const left = test.filter((q) => !q.open).length;
    if (left && !finishPending) {
      finishPending = true;
      const note = $("unmarkedNote");
      note.textContent = `You have not marked ${left} question${left === 1 ? "" : "s"}. ${left === 1 ? "It" : "They"} will count as 0. Press Finish again to end the test, or keep going.`;
      note.hidden = false;
      note.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    finishPending = false;
    showResult();
  }

  function showResult() {
    const got = sum(test.map(score));
    const total = sum(test.map((q) => q.marks));
    const pct = Math.round((got / total) * 100);
    $("scoreNum").textContent = `${half(got)}/${total}`;
    $("scorePct").textContent = `${pct}%`;
    const left = test.filter((q) => !q.open).length;
    $("scoreLine").textContent = `Your own marking: ${markWord(got)} out of ${total}${left ? `, ${left} question${left === 1 ? "" : "s"} not marked` : ""}. ` +
      (pct >= 80 ? "Excellent work!" : pct >= 60 ? "Good effort, revise the points below." : "Keep practising, the points below show what to add to your answers.");

    const byCh = new Map();
    test.forEach((q) => {
      const s = byCh.get(q.chapter) || { got: 0, total: 0 };
      s.got += score(q); s.total += q.marks;
      byCh.set(q.chapter, s);
    });
    $("byChapter").innerHTML = byCh.size > 1 ? `<h3>Score by chapter</h3><ul>${[...byCh.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([c, s]) => `<li><span>${esc(chapterName(c))}</span><b>${half(s.got)}/${s.total}</b></li>`).join("")}</ul>` : "";

    const items = test.map((q, i) => ({ q, i })).filter(({ q }) => score(q) < q.marks);
    $("missedTitle").hidden = !items.length;
    $("review").innerHTML = items.length ? items.map(({ q, i }) => `
      <li class="q rq c-${esc(q.conf)} wrong">
        ${qHead(q, i)}
        <p class="verdict"><strong>${half(score(q))} / ${q.marks}</strong> ${q.open ? "" : "Not marked."}</p>
        ${q.groups.map((g, k) => {
          if (groupScore(q, k) >= g.need) return "";
          const title = groupTitle(g);
          return `${title ? `<p class="missed-any">${title}:</p>` : ""}<ul class="missed">${g.points
            .filter((_, j) => !q.ticks[k][j]).map((p) => `<li>${esc(p[0])}</li>`).join("")}</ul>`;
        }).join("")}
        <p class="why muted">${esc(q.topic)} · NBF Biology 11, PDF page ${q.pages.join(", ")}</p>
        ${q.note ? `<p class="unsure-note">${esc(q.note)}</p>` : ""}
      </li>`).join("") : `<li class="q"><p class="q-text">Full marks. Well done!</p></li>`;
    show("result");
  }

  // ---- Events ----
  $("selAll").addEventListener("click", () => { selected = new Set(pool.map((q) => q.chapter)); updatePool(); });
  $("selNone").addEventListener("click", () => { selected.clear(); updatePool(); });
  $("skipLow").addEventListener("change", updatePool);
  document.querySelectorAll("#counts .pill").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#counts .pill").forEach((x) => x.classList.toggle("active", x === b));
    count = Number(b.dataset.n);
  }));
  $("startBtn").addEventListener("click", () => {
    const qs = shuffle(usable());
    startTest(count ? qs.slice(0, count) : qs);
  });
  $("qlist").addEventListener("click", (e) => { const b = e.target.closest(".reveal"); if (b) reveal(b); });
  $("qlist").addEventListener("change", (e) => { if (e.target.type === "checkbox") tick(e.target); });
  $("finishBtn").addEventListener("click", finish);
  $("finishBtn2").addEventListener("click", finish);
  $("backBtn").addEventListener("click", () => show("test"));
  $("retakeBtn").addEventListener("click", () => startTest(test.map(({ open, ticks, ...q }) => q)));
  $("newBtn").addEventListener("click", () => show("setup"));
  // Typed answers are kept only on the open page, so ask before it closes in the middle of a test.
  window.addEventListener("beforeunload", (e) => {
    if (!$("test").hidden && [...document.querySelectorAll(".answer")].some((t) => t.value.trim())) e.preventDefault();
  });

  fetch(DATA).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => {
    pool = j.questions;
    renderChapters();
    selected = new Set(pool.map((q) => q.chapter));
    updatePool();
  }).catch(() => { $("chapters").textContent = "Could not load the questions. Please refresh the page."; });
})();
