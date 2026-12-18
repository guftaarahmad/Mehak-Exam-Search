(() => {
  "use strict";

  // Related terms, so a student finds questions even when the paper uses a different word.
  const SYNONYMS = {
    "cell membrane": ["plasma membrane", "fluid mosaic"],
    "plasma membrane": ["cell membrane", "fluid mosaic"],
    "enzyme": ["enzymes", "catalyst", "active site", "substrate", "inhibitor", "coenzyme", "cofactor"],
    "photosynthesis": ["light reaction", "dark reaction", "calvin cycle", "chlorophyll", "photosystem"],
    "respiration": ["glycolysis", "krebs cycle", "electron transport", "atp", "fermentation"],
    "mitosis": ["cell division", "prophase", "metaphase", "anaphase", "telophase", "cytokinesis"],
    "meiosis": ["cell division", "crossing over", "synapsis", "chiasmata"],
    "cell division": ["mitosis", "meiosis", "cell cycle"],
    "dna": ["deoxyribonucleic", "nucleic acid", "double helix"],
    "rna": ["ribonucleic", "nucleic acid", "mrna", "trna", "rrna"],
    "virus": ["viruses", "bacteriophage", "virion", "hiv", "aids", "capsid"],
    "bacteria": ["bacterium", "prokaryote", "prokaryotic"],
    "fungi": ["fungus", "mushroom", "yeast", "hyphae", "mycelium", "lichen"],
    "carbohydrate": ["carbohydrates", "glucose", "sugar", "starch", "cellulose", "glycogen", "polysaccharide", "monosaccharide", "disaccharide"],
    "protein": ["proteins", "amino acid", "peptide", "polypeptide"],
    "lipid": ["lipids", "fat", "fats", "phospholipid", "triglyceride", "fatty acid", "wax", "steroid"],
    "mitochondria": ["mitochondrion", "cristae"],
    "chloroplast": ["chloroplasts", "thylakoid", "grana", "stroma"],
    "digestion": ["digestive", "stomach", "intestine", "liver", "pancreas"],
    "transport": ["xylem", "phloem", "transpiration", "blood", "heart", "circulation"],
    "heart": ["cardiac", "circulatory"],
    "blood": ["haemoglobin", "hemoglobin", "erythrocyte", "leucocyte", "plasma"],
    "kingdom": ["classification", "five kingdom", "taxonomy"],
    "classification": ["kingdom", "taxonomy", "binomial nomenclature"],
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    form: $("searchForm"), q: $("q"), chips: $("chips"), results: $("results"),
    empty: $("empty"), emptyTerm: $("emptyTerm"), toolbar: $("toolbar"),
    summary: $("summary"), intro: $("intro"), topbar: $("topbar"),
  };

  let DATA = [];
  let lastMatches = [];
  let lastTerms = [];
  let typeFilter = "all";

  const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Simple singular/plural tolerance.
  function stemVariants(w) {
    const v = new Set([w]);
    if (w.length > 3) {
      if (w.endsWith("ies")) v.add(w.slice(0, -3) + "y");
      else if (w.endsWith("es")) v.add(w.slice(0, -2));
      else if (w.endsWith("s")) v.add(w.slice(0, -1));
      if (w.endsWith("y")) v.add(w.slice(0, -1) + "ies");
      else if (!w.endsWith("s")) { v.add(w + "s"); v.add(w + "es"); }
    }
    return [...v];
  }

  // A query matches a question when the whole phrase (or one of its synonyms) appears,
  // or when every word of the query appears somewhere in the question.
  function buildMatchers(query) {
    const q = norm(query);
    const phrases = new Set([q]);
    for (const p of stemVariants(q)) {
      phrases.add(p);
      (SYNONYMS[p] || []).forEach((s) => phrases.add(norm(s)));
    }
    const words = q.split(" ").filter((w) => w.length > 1);
    return { phrases: [...phrases], words };
  }

  const wordRe = (w) => new RegExp(`\\b(?:${stemVariants(w).map(reEsc).join("|")})\\b`, "i");

  function matches(item, m) {
    const hay = item._hay;
    if (m.phrases.some((p) => p && new RegExp(`\\b${reEsc(p)}`, "i").test(hay))) return true;
    return m.words.length > 1 && m.words.every((w) => wordRe(w).test(hay));
  }

  function highlight(text, terms) {
    let out = esc(text);
    if (!terms.length) return out;
    const sorted = [...new Set(terms)].filter(Boolean).sort((a, b) => b.length - a.length).map(reEsc);
    const re = new RegExp(`\\b(${sorted.join("|")})`, "gi");
    return out.replace(re, "<mark>$1</mark>");
  }

  function render() {
    const list = lastMatches.filter((q) => typeFilter === "all" || q.type === typeFilter);
    const byYear = new Map();
    for (const q of list) {
      const key = q.paper;
      if (!byYear.has(key)) byYear.set(key, []);
      byYear.get(key).push(q);
    }
    const groups = [...byYear.entries()].sort((a, b) => b[1][0].year - a[1][0].year || a[0].localeCompare(b[0]));
    els.results.innerHTML = groups.map(([year, qs]) => `
      <article class="year-group">
        <h2>${esc(year)} <small>${esc(qs[0].version)} · ${qs.length} question${qs.length > 1 ? "s" : ""}</small></h2>
        ${qs.map((q) => `
          <div class="q">
            <div class="q-meta">
              <span class="tag ${esc(q.type)}">${q.type === "MCQ" ? "MCQ" : q.type + " question"}</span>
              ${q.number ? `<span>Q ${esc(String(q.number))}</span>` : ""}
              ${q.marks ? `<span>· ${esc(String(q.marks))} marks</span>` : ""}
            </div>
            <p class="q-text">${highlight(q.text, lastTerms)}</p>
            ${q.options && q.options.length ? `<ul class="q-opts">${q.options.map((o, i) =>
              `<li><b>${"ABCD"[i] || ""}</b>${highlight(o, lastTerms)}</li>`).join("")}</ul>` : ""}
          </div>`).join("")}
      </article>`).join("");
  }

  function search(query) {
    query = query.trim();
    const url = new URL(location.href);
    if (query) url.searchParams.set("q", query); else url.searchParams.delete("q");
    history.replaceState(null, "", url);

    els.topbar.hidden = !query;
    if (!query) {
      els.results.innerHTML = "";
      els.toolbar.hidden = true; els.empty.hidden = true; els.intro.hidden = false;
      return;
    }
    const m = buildMatchers(query);
    lastTerms = [...m.phrases, ...m.words.flatMap(stemVariants)];
    lastMatches = DATA.filter((q) => matches(q, m));
    els.intro.hidden = true;

    if (!lastMatches.length) {
      els.toolbar.hidden = true; els.results.innerHTML = "";
      els.emptyTerm.textContent = query; els.empty.hidden = false;
      return;
    }
    els.empty.hidden = true; els.toolbar.hidden = false;
    const years = new Set(lastMatches.map((q) => q.year));
    els.summary.innerHTML = `<strong>${lastMatches.length}</strong> question${lastMatches.length > 1 ? "s" : ""} on “${esc(query)}” across <strong>${years.size}</strong> year${years.size > 1 ? "s" : ""}`;
    render();
  }

  $("homeBtn").addEventListener("click", () => {
    els.q.value = ""; typeFilter = "all";
    document.querySelectorAll(".filter").forEach((x) => x.classList.toggle("active", x.dataset.type === "all"));
    search("");
    window.scrollTo({ top: 0, behavior: "smooth" });
    els.q.focus({ preventScroll: true });
  });
  els.form.addEventListener("submit", (e) => { e.preventDefault(); search(els.q.value); els.q.blur(); });
  let t;
  els.q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => search(els.q.value), 220); });
  document.querySelectorAll(".filter").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((x) => x.classList.toggle("active", x === b));
    typeFilter = b.dataset.type; render();
  }));

  const TOPICS = ["Enzymes", "Cell membrane", "Photosynthesis", "Mitosis", "Viruses", "Carbohydrates", "Kingdom Fungi", "Respiration"];
  els.chips.innerHTML = TOPICS.map((t) => `<button type="button" class="chip">${t}</button>`).join("");
  els.chips.addEventListener("click", (e) => {
    if (e.target.classList.contains("chip")) { els.q.value = e.target.textContent; search(els.q.value); }
  });

  fetch("data/questions.json?v=2")
    .then((r) => r.json())
    .then((json) => {
      DATA = json.questions.map((q) => ({ ...q, _hay: norm([q.text, ...(q.options || [])].join(" ")) }));
      const papers = json.papers || [];
      const years = [...new Set(DATA.map((q) => q.year))].sort();
      $("statQ").textContent = DATA.length;
      $("statP").textContent = papers.length;
      $("statY").textContent = years.length;
      $("papersList").textContent = years.join(", ") || "none yet";
      if (years.length) $("yearRange").textContent = `${years[0]} to ${years[years.length - 1]}`;
      const initial = new URL(location.href).searchParams.get("q");
      if (initial) { els.q.value = initial; search(initial); }
    })
    .catch(() => { $("papersList").textContent = "could not load questions"; });
})();
