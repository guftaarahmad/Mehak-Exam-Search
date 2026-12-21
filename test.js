(() => {
  "use strict";

  // Chapters of the NBF 11th class books for the National Curriculum 2022-23
  // (FBISE HSSC-I exams from 2025). MCQs marked chapter 0 are on older-syllabus
  // topics that are not in the new 11th book, so they are left out of tests.
  // FBISE's Assessment Framework marks some SLOs "formative": taught but NOT examined.
  // Biology MCQs on those topics stay in the data (flag "formative") but are left out of tests.
  // Set to false to bring them back.
  const EXCLUDE_FORMATIVE = true;
  // MCQs on SLOs that are "summative for practical" (PBA) only are kept for class 12 but left out here.
  const EXCLUDE_PRACTICAL = true;
  const SUBJECTS = {
    biology: {
      name: "Biology", data: "data/questions.json?v=8",
      chapters: ["Cells and Sub-Cellular Organelles", "Molecular Biology", "Enzymes", "Bioenergetics", "Acellular Life",
        "Prokaryotes", "Protista and Fungi", "Kingdom Plantae", "Diversity in Plant Functions", "Animalia",
        "Reproduction", "Inheritance", "Chromosome and DNA", "Evolution", "Ecology"],
    },
    chemistry: {
      name: "Chemistry", data: "data/chemistry.json?v=4",
      chapters: ["History of Chemistry", "Atomic Structure", "Chemical Bonding", "Stoichiometry", "States and Phases of Matter",
        "Energetics", "Chemical Kinetics", "Chemical Equilibrium", "Acids-Bases Chemistry", "Periodic Table",
        "Nitrogen and Sulphur", "Halogens", "Environmental Chemistry: Air", "Environmental Chemistry: Water", "Organic Chemistry",
        "Hydrocarbons", "Halogenoalkanes", "Alcohol", "Carbonyl Compounds", "Nitrogen Compounds: Amines",
        "Organic Synthesis", "Energy"],
    },
    physics: {
      name: "Physics", data: "data/physics.json?v=3",
      chapters: ["Physical Quantities and Measurements", "Vectors", "Translatory Motion", "Rotational and Circular Motion",
        "Work and Kinetic Energy", "Fluid Mechanics", "Deformation of Solids", "Heat and Thermodynamics", "Waves",
        "Electrostatics", "Electricity", "Magnetism", "Relativity", "Particle Physics"],
    },
  };
  const CONF_LABEL = {
    official: "Official FBISE key", high: "High confidence",
    medium: "Medium confidence", low: "Low confidence, please check",
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L = "ABCD";

  const params = new URL(location.href).searchParams;
  let subject = SUBJECTS[params.get("subject")] ? params.get("subject") : "biology";
  const cache = {};
  let pool = [];          // usable MCQs of the subject
  let selected = new Set();
  let count = 20;
  let test = [];          // current questions
  let answers = [];       // chosen option index per question, or null

  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch(SUBJECTS[name].data).then((r) => r.json())
        .then((j) => j.questions.filter((q) => q.type === "MCQ" && q.chapter > 0 && Number.isInteger(q.answer) && q.options && q.options.length === 4 && !(EXCLUDE_FORMATIVE && q.formative) && !(EXCLUDE_PRACTICAL && q.practical)));
    }
    return cache[name];
  }

  function chapterName(n) {
    return `${n}. ${SUBJECTS[subject].chapters[n - 1]}`;
  }

  function show(section) {
    for (const id of ["setup", "test", "result"]) $(id).hidden = id !== section;
    window.scrollTo({ top: section === "setup" ? 0 : $(section).offsetTop - 70, behavior: "smooth" });
  }

  function usable() {
    return pool.filter((q) => selected.has(q.chapter) && !($("skipLow").checked && q.conf === "low"));
  }

  function updatePool() {
    const n = usable().length;
    $("pool").textContent = selected.size ? `${n} MCQ${n === 1 ? "" : "s"} available` : "Pick at least one chapter";
    $("startBtn").disabled = n === 0;
    document.querySelectorAll(".chap input").forEach((i) => { i.checked = selected.has(Number(i.value)); });
  }

  function renderChapters() {
    const cfg = SUBJECTS[subject];
    const nums = [...cfg.chapters.keys()].map((i) => i + 1);
    $("chapters").innerHTML = nums.map((n) => {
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

  function setSubject(name) {
    subject = name;
    const url = new URL(location.href);
    if (name !== "biology") url.searchParams.set("subject", name); else url.searchParams.delete("subject");
    history.replaceState(null, "", url);
    const sq = name === "biology" ? "" : `?subject=${name}`;
    $("searchLink").href = `search.html${sq}`;
    $("homeLink").href = `./${sq}`;
    document.querySelectorAll(".subject").forEach((b) => {
      const on = b.dataset.subject === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    document.querySelectorAll(".subj-name").forEach((el) => { el.textContent = SUBJECTS[name].name; });
    $("chapters").textContent = "Loading MCQs…";
    $("startBtn").disabled = true;
    show("setup");
    return load(name).then((qs) => {
      if (subject !== name) return;
      pool = qs;
      renderChapters();
      selectAll();
    }).catch(() => { $("chapters").textContent = "Could not load MCQs. Please refresh the page."; });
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
      <span>${esc(q.paper)} · Q ${esc(q.number)}</span>
      <span class="chap-tag">${esc(`Ch ${q.chapter}`)}</span></div>
      <p class="q-text">${esc(q.text)}</p>`;
  }

  // Each test item keeps the question and its own shuffled option order
  // (order[k] = index of the option shown in position k).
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
      note.innerHTML = `You have ${left} unanswered question${left === 1 ? "" : "s"}. They will count as wrong. Press Submit again to finish, or keep answering.`;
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
      (pct >= 80 ? "Excellent work!" : pct >= 60 ? "Good effort, review the mistakes below." : "Keep practising, the review below shows every correct answer.");

    const byCh = new Map();
    test.forEach((q, i) => {
      const s = byCh.get(q.chapter) || { right: 0, total: 0 };
      s.total++; if (answers[i] === q.key) s.right++;
      byCh.set(q.chapter, s);
    });
    $("byChapter").innerHTML = byCh.size > 1 ? `<h3>Score by chapter</h3><ul>${[...byCh.entries()]
      .sort((a, b) => (a[0] || 99) - (b[0] || 99))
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
      const unsure = q.conf === "medium" || q.conf === "low";
      return `<li class="q rq ${ok ? "right" : "wrong"} c-${esc(q.conf)}">
        ${qHead(q, i)}
        <ul class="ropts">${q.order.map((k, j) => {
          const cls = j === q.key ? "correct" : j === a ? "chosen" : "";
          const mark = j === q.key ? "✓" : j === a ? "✗" : "";
          return `<li class="${cls}"><b>${L[j]}</b><span>${esc(q.options[k])}</span>${mark ? `<i aria-hidden="true">${mark}</i>` : ""}</li>`;
        }).join("")}</ul>
        <p class="verdict">${a === null ? "Not answered." : ok ? "Correct." : `Your answer: ${L[a]}.`} Correct answer: <strong>${L[q.key]}</strong>
          <span class="conf ${esc(q.conf)}">${esc(CONF_LABEL[q.conf] || "")}</span></p>
        ${unsure ? `<p class="unsure-note">${q.conf === "low"
          ? "This answer is not verified and the question can be read more than one way. If your answer differs, check it with your teacher or textbook before counting it wrong."
          : "This answer is not from an official key. It is very likely right, but check with your textbook if you disagree."}</p>` : ""}
      </li>`;
    }).join("") : `<li class="q"><p class="q-text">No mistakes. Well done!</p></li>`;
  }

  // Events
  document.querySelectorAll(".subject").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.subject !== subject) setSubject(b.dataset.subject);
  }));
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

  setSubject(subject);
})();
