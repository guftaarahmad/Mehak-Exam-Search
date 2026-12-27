(() => {
  "use strict";

  // Practice MCQs: generated from the NBF 11th class books (National
  // Curriculum 2022-23), NOT FBISE past paper questions. Same flow as the
  // past paper test (test.js): pick chapters and a number, answer shuffled
  // questions, then see the score, mistakes and the book page for each answer.
  // FBISE's Assessment Framework marks some SLOs "formative": taught but NOT examined.
  // MCQs on those topics stay in the data file (flag "formative") but are skipped here.
  // Set to false to bring them back.
  const EXCLUDE_FORMATIVE = true;
  // MCQs on SLOs that are "summative for practical" (PBA) only are kept for class 12 but left out here.
  const EXCLUDE_PRACTICAL = true;
  const SUBJECTS = {
    biology: {
      name: "Biology", edition: "1st edition 2024", data: "data/practice-biology.json?v=3",
      chapters: ["Cells and Sub-Cellular Organelles", "Molecular Biology", "Enzymes", "Bioenergetics", "Acellular Life",
        "Prokaryotes", "Protista and Fungi", "Kingdom Plantae", "Diversity in Plant Functions", "Animalia",
        "Reproduction", "Inheritance", "Chromosome and DNA", "Evolution", "Ecology"],
    },
    // Chapter 1 has no MCQs: its only SLO is formative.
    chemistry: {
      name: "Chemistry", edition: "1st edition 2024", data: "data/practice-chemistry.json?v=1",
      chapters: ["History of Chemistry", "Atomic Structure", "Chemical Bonding", "Stoichiometry",
        "States and Phases of Matter", "Energetics", "Chemical Kinetics", "Chemical Equilibrium",
        "Acids-Bases Chemistry", "Periodic Table", "Nitrogen and Sulphur", "Halogens",
        "Environmental Chemistry: Air", "Environmental Chemistry: Water", "Organic Chemistry", "Hydrocarbons",
        "Halogenoalkanes", "Alcohols", "Carbonyl Compounds", "Nitrogen Compounds: Amines", "Organic Synthesis", "Energy"],
    },
    physics: {
      name: "Physics", edition: "2nd edition 2025", data: "data/practice-physics.json?v=1",
      chapters: ["Physical Quantities and Measurements", "Vectors", "Translatory Motion", "Rotational and Circular Motion",
        "Work and Energy", "Fluid Mechanics", "Physics of Solids", "Heat and Thermodynamics", "Waves",
        "Electrostatics", "Electricity", "Electromagnetism", "Relativity", "Particle Physics"],
    },
  };
  const CONF_LABEL = { high: "High confidence", medium: "Medium confidence" };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L = "ABCD";

  const params = new URL(location.href).searchParams;
  let subject = SUBJECTS[params.get("subject")] ? params.get("subject") : "biology";
  const cache = {};
  let pool = [];
  let selected = new Set();
  let count = 20;
  let test = [];
  let answers = [];

  const chapterName = (n) => `${n}. ${SUBJECTS[subject].chapters[n - 1]}`;

  function show(section) {
    for (const id of ["setup", "test", "result"]) $(id).hidden = id !== section;
    window.scrollTo({ top: section === "setup" ? 0 : $(section).offsetTop - 70, behavior: "smooth" });
  }

  function usable() {
    return pool.filter((q) => selected.has(q.chapter) && !($("skipLow").checked && q.conf !== "high"));
  }

  function updatePool() {
    const n = usable().length;
    $("pool").textContent = selected.size ? `${n} MCQ${n === 1 ? "" : "s"} available` : "Pick at least one chapter";
    $("startBtn").disabled = n === 0;
    document.querySelectorAll(".chap input").forEach((i) => { i.checked = selected.has(Number(i.value)); });
  }

  function renderChapters() {
    $("chapters").innerHTML = SUBJECTS[subject].chapters.map((_, i) => {
      const n = i + 1;
      const c = pool.filter((q) => q.chapter === n).length;
      return `<label class="chap${c ? "" : " empty"}"><input type="checkbox" value="${n}" ${c ? "" : "disabled"}>
        <span>${esc(chapterName(n))}</span><b>${c}</b></label>`;
    }).join("");
    $("chapters").querySelectorAll("input").forEach((i) => i.addEventListener("change", () => {
      const n = Number(i.value);
      if (i.checked) selected.add(n); else selected.delete(n);
      updatePool();
    }));
  }

  function selectAll() {
    selected = new Set(pool.map((q) => q.chapter));
    updatePool();
  }

  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch(SUBJECTS[name].data).then((r) => r.json())
        .then((j) => j.questions.filter((q) => Number.isInteger(q.answer) && q.options && q.options.length === 4 && !(EXCLUDE_FORMATIVE && q.formative) && !(EXCLUDE_PRACTICAL && q.practical)));
    }
    return cache[name];
  }

  function setSubject(name) {
    subject = name;
    const url = new URL(location.href);
    if (name !== "biology") url.searchParams.set("subject", name); else url.searchParams.delete("subject");
    history.replaceState(null, "", url);
    const sq = name === "biology" ? "" : `?subject=${name}`;
    $("homeLink").href = `./${sq}`;
    document.querySelectorAll(".test-link").forEach((a) => { a.href = `test.html${sq}`; });
    document.querySelectorAll(".subject").forEach((b) => {
      const on = b.dataset.subject === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    document.querySelectorAll(".subj-name").forEach((el) => { el.textContent = SUBJECTS[name].name; });
    document.querySelectorAll(".subj-edition").forEach((el) => { el.textContent = SUBJECTS[name].edition; });
    $("chapters").textContent = "Loading MCQs…";
    $("pool").textContent = "";
    $("startBtn").disabled = true;
    show("setup");
    return load(name).then((qs) => {
      if (subject !== name) return;
      pool = qs;
      renderChapters();
      selectAll();
    }).catch(() => {
      delete cache[name];
      if (subject === name) $("chapters").textContent = "Could not load MCQs. Please refresh the page.";
    });
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function qHead(q, i) {
    return `<div class="q-meta"><span class="qno">Q${i + 1}</span>
      <span>${esc(q.topic)}</span>
      <span class="chap-tag">${esc(`Ch ${q.chapter}`)}</span>
      <span class="gen-tag">Practice</span></div>
      <p class="q-text">${esc(q.text)}</p>`;
  }

  function startTest(questions) {
    test = shuffle(questions.slice()).map((q) => ({ ...q, order: shuffle([0, 1, 2, 3]) }));
    test.forEach((t) => { t.key = t.order.indexOf(t.answer); });
    answers = test.map(() => null);
    $("unansweredNote").hidden = true;
    $("qlist").innerHTML = test.map((q, i) => `
      <li class="q tq" id="tq${i}">
        ${qHead(q, i)}
        <div class="opts" role="radiogroup" aria-label="Question ${i + 1} options">
          ${q.order.map((k, j) => `<label class="opt"><input type="radio" name="q${i}" value="${j}"><b>${L[j]}</b><span>${esc(q.options[k])}</span></label>`).join("")}
        </div>
      </li>`).join("");
    $("qlist").querySelectorAll("input[type=radio]").forEach((r) => r.addEventListener("change", () => {
      answers[Number(r.name.slice(1))] = Number(r.value);
      updateProgress();
    }));
    updateProgress();
    show("test");
  }

  function updateProgress() {
    const done = answers.filter((a) => a !== null).length;
    $("progress").innerHTML = `<strong>${done}</strong> of ${test.length} answered`;
  }

  let confirmPending = false;
  function submit() {
    const left = answers.filter((a) => a === null).length;
    if (left && !confirmPending) {
      confirmPending = true;
      const note = $("unansweredNote");
      note.textContent = `You have ${left} unanswered question${left === 1 ? "" : "s"}. They will count as wrong. Press Submit again to finish, or keep answering.`;
      note.hidden = false;
      note.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    confirmPending = false;
    showResult();
  }

  let reviewMode = "wrong";
  function showResult() {
    const right = test.filter((q, i) => answers[i] === q.key).length;
    const pct = Math.round((right / test.length) * 100);
    $("scoreNum").textContent = `${right}/${test.length}`;
    $("scorePct").textContent = `${pct}%`;
    const skipped = answers.filter((a) => a === null).length;
    $("scoreLine").textContent = `${right} correct, ${test.length - right - skipped} wrong${skipped ? `, ${skipped} not answered` : ""}. ` +
      (pct >= 80 ? "Excellent work!" : pct >= 60 ? "Good effort, review the mistakes below." : "Keep practising, the review below shows every correct answer and its book page.");

    const byCh = new Map();
    test.forEach((q, i) => {
      const s = byCh.get(q.chapter) || { right: 0, total: 0 };
      s.total++; if (answers[i] === q.key) s.right++;
      byCh.set(q.chapter, s);
    });
    $("byChapter").innerHTML = byCh.size > 1 ? `<h3>Score by chapter</h3><ul>${[...byCh.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([c, s]) => `<li><span>${esc(chapterName(c))}</span><b>${s.right}/${s.total}</b></li>`).join("")}</ul>` : "";

    reviewMode = right === test.length ? "all" : "wrong";
    renderReview();
    show("result");
  }

  function renderReview() {
    $("showWrong").classList.toggle("active", reviewMode === "wrong");
    $("showAll").classList.toggle("active", reviewMode === "all");
    const items = test.map((q, i) => ({ q, i, a: answers[i] }))
      .filter((x) => reviewMode === "all" || x.a !== x.q.key);
    $("review").innerHTML = items.length ? items.map(({ q, i, a }) => {
      const ok = a === q.key;
      const page = String(q.source).split("PDF ").pop();
      return `<li class="q rq ${ok ? "right" : "wrong"} c-${esc(q.conf)}">
        ${qHead(q, i)}
        <ul class="ropts">${q.order.map((k, j) => {
          const cls = j === q.key ? "correct" : j === a ? "chosen" : "";
          const mark = j === q.key ? "✓" : j === a ? "✗" : "";
          return `<li class="${cls}"><b>${L[j]}</b><span>${esc(q.options[k])}</span>${mark ? `<i aria-hidden="true">${mark}</i>` : ""}</li>`;
        }).join("")}</ul>
        <p class="verdict">${a === null ? "Not answered." : ok ? "Correct." : `Your answer: ${L[a]}.`} Correct answer: <strong>${L[q.key]}</strong>
          <span class="conf ${esc(q.conf)}">${esc(CONF_LABEL[q.conf] || "")}</span></p>
        <p class="why"><b>Why:</b> ${esc(q.why)} <span class="muted">(NBF ${esc(SUBJECTS[subject].name)} 11, ${esc(page)})</span></p>
        ${q.conf !== "high" && q.note ? `<p class="unsure-note">${esc(q.note)}</p>` : ""}
      </li>`;
    }).join("") : `<li class="q"><p class="q-text">No mistakes. Well done!</p></li>`;
  }

  $("selAll").addEventListener("click", selectAll);
  $("selNone").addEventListener("click", () => { selected.clear(); updatePool(); });
  $("skipLow").addEventListener("change", updatePool);
  document.querySelectorAll("#counts .pill").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#counts .pill").forEach((x) => x.classList.toggle("active", x === b));
    count = Number(b.dataset.n);
  }));
  $("startBtn").addEventListener("click", () => {
    const qs = shuffle(usable().slice());
    startTest(count ? qs.slice(0, count) : qs);
  });
  $("submitBtn").addEventListener("click", submit);
  $("submitBtn2").addEventListener("click", submit);
  $("showWrong").addEventListener("click", () => { reviewMode = "wrong"; renderReview(); });
  $("showAll").addEventListener("click", () => { reviewMode = "all"; renderReview(); });
  $("retakeBtn").addEventListener("click", () => startTest(test.map(({ order, key, ...q }) => q)));
  $("newBtn").addEventListener("click", () => show("setup"));

  document.querySelectorAll(".subject").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.subject !== subject) setSubject(b.dataset.subject);
  }));

  setSubject(subject);
})();
