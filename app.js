(() => {
  "use strict";

  // Related terms, so a student finds questions even when the paper uses a different word.
  const BIO_SYNONYMS = {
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

  const CHEM_SYNONYMS = {
    "mole": ["moles", "avogadro", "molar mass", "number of molecules"],
    "stoichiometry": ["limiting reactant", "percentage yield", "theoretical yield", "mole"],
    "limiting reactant": ["non-limiting", "excess reactant", "limiting reagent"],
    "yield": ["percentage yield", "theoretical yield", "actual yield"],
    "atomic structure": ["bohr", "quantum number", "orbital", "electronic configuration", "spectrum"],
    "bohr": ["bohr's", "radius of", "orbit"],
    "quantum number": ["quantum numbers", "azimuthal", "principal", "magnetic", "spin"],
    "electronic configuration": ["electron configuration", "aufbau", "hund", "pauli", "n + l", "n+l"],
    "spectrum": ["spectral", "balmer", "lyman", "paschen", "wave number"],
    "x-rays": ["x-ray", "moseley"],
    "chemical bonding": ["hybridization", "vsepr", "sigma", "pi bond", "molecular orbital", "valence bond", "dipole moment", "bond energy"],
    "hybridization": ["hybridisation", "sp3", "sp2", "hybrid orbitals"],
    "vsepr": ["shape", "geometry", "lone pair", "bond angle"],
    "molecular orbital": ["mot", "bond order", "paramagnetic", "diamagnetic"],
    "dipole moment": ["polar", "polarity", "ionic character"],
    "gas": ["gases", "boyle", "charles", "graham", "dalton", "ideal gas", "real gas", "kinetic molecular", "van der waals"],
    "gas laws": ["boyle", "charles", "avogadro's law", "general gas equation", "ideal gas"],
    "real gas": ["van der waals", "deviation", "non-ideal", "compressibility"],
    "diffusion": ["effusion", "graham"],
    "liquid": ["liquids", "vapour pressure", "vapor pressure", "boiling point", "surface tension", "viscosity", "evaporation", "hydrogen bonding"],
    "intermolecular forces": ["london dispersion", "dipole-dipole", "hydrogen bonding", "hydrogen bond"],
    "hydrogen bonding": ["hydrogen bond", "h-bond"],
    "solid": ["solids", "crystalline", "amorphous", "lattice", "unit cell", "isomorphism", "polymorphism", "anisotropy"],
    "crystal": ["crystals", "crystalline", "unit cell", "cleavage"],
    "lattice energy": ["born-haber", "born haber", "lattice"],
    "equilibrium": ["equilibria", "le chatelier", "kc", "kp", "reversible", "haber"],
    "le chatelier": ["le chatelier's", "lechatelier", "le-chatelier"],
    "acid": ["acids", "base", "bronsted", "lewis", "ph", "pka", "buffer"],
    "ph": ["poh", "pka", "pkb", "buffer"],
    "buffer": ["buffers", "buffer solution", "buffer capacity"],
    "solubility product": ["ksp", "precipitation", "common ion"],
    "kinetics": ["rate of reaction", "rate constant", "order of reaction", "half-life", "half life", "activation energy", "catalyst", "arrhenius", "collision theory"],
    "rate of reaction": ["reaction rate", "rate law", "rate equation", "rate constant", "order of reaction"],
    "catalyst": ["catalysis", "catalysts", "enzyme"],
    "solution": ["solutions", "molarity", "molality", "mole fraction", "raoult", "colligative", "osmotic", "freezing point", "boiling point"],
    "colligative": ["colligative properties", "vapour pressure", "freezing point", "boiling point", "osmotic", "raoult"],
    "concentration": ["molarity", "molality", "mole fraction", "ppm", "percentage"],
    "thermochemistry": ["enthalpy", "hess", "calorimeter", "calorimetry", "exothermic", "endothermic", "heat of", "internal energy", "thermodynamics"],
    "enthalpy": ["heat of", "hess", "born-haber", "atomization", "combustion", "formation"],
    "hess's law": ["hess", "energy cycle"],
    "electrochemistry": ["electrode", "cell", "emf", "redox", "oxidation number", "electrolysis", "battery", "faraday", "corrosion"],
    "redox": ["oxidation", "reduction", "oxidation number", "ion-electron", "half reaction"],
    "battery": ["cell", "dry cell", "lead storage", "accumulator", "fuel cell"],
    "periodic table": ["periodicity", "ionization", "electron affinity", "electronegativity", "atomic radius", "group", "period"],
    "halogen": ["halogens", "halide", "halides", "chlorine", "fluorine", "bromine", "iodine"],
    "sulphur": ["sulfur", "so2", "so3", "h2so4"],
    "organic": ["hydrocarbon", "alkane", "alkene", "alcohol", "aldehyde", "ketone", "carboxylic", "amine", "isomer", "functional group"],
    "alkane": ["alkanes", "methane", "ethane", "free radical"],
    "alkene": ["alkenes", "ethene", "propene", "markovnikov", "ozonolysis"],
    "alkyl halide": ["alkyl halides", "halogenoalkane", "haloalkane", "ethyl bromide", "ethyl chloride", "nucleophilic substitution"],
    "alcohol": ["alcohols", "ethanol", "methanol", "propanol", "lucas"],
    "aldehyde": ["aldehydes", "ketone", "carbonyl", "tollens", "fehling", "iodoform", "2,4-dnph"],
    "carboxylic acid": ["carboxylic acids", "ethanoic acid", "acetic acid", "ester", "esterification"],
    "amine": ["amines", "ethyl amine", "methylamine"],
    "isomerism": ["isomer", "isomers", "chain", "positional", "functional group isomer", "metamer"],
    "environment": ["acid rain", "smog", "pan", "peroxyacetyl", "water", "pollution"],
  };

  const PHYS_SYNONYMS = {
    "measurement": ["significant figures", "uncertainty", "error", "errors", "precision", "accuracy", "least count", "vernier"],
    "uncertainty": ["percentage uncertainty", "absolute uncertainty", "error", "errors"],
    "error": ["errors", "uncertainty", "systematic", "random"],
    "dimensions": ["dimension", "dimensional", "dimensionally", "homogeneous"],
    "dimensional analysis": ["dimensionally", "dimensions", "homogeneous"],
    "si units": ["si unit", "base units", "derived units", "supplementary units", "prefix"],
    "vector": ["vectors", "resultant", "rectangular components", "unit vector", "head to tail", "head-to-tail"],
    "scalar product": ["dot product", "a.b", "a·b"],
    "dot product": ["scalar product"],
    "vector product": ["cross product", "a×b", "a x b"],
    "cross product": ["vector product"],
    "torque": ["moment of force", "couple", "moment arm", "principle of moments"],
    "equilibrium": ["conditions of equilibrium", "first condition", "second condition"],
    "motion": ["velocity", "acceleration", "displacement", "equations of motion", "free fall", "freely falling"],
    "free fall": ["freely falling", "falling body", "dropped"],
    "projectile": ["projectiles", "projectile motion", "range", "time of flight", "maximum height", "angle of projection", "ballistic"],
    "momentum": ["linear momentum", "impulse", "collision", "collisions"],
    "impulse": ["impulsive force", "momentum"],
    "collision": ["collisions", "elastic", "inelastic", "head-on"],
    "newton's laws": ["newton's first", "newton's second", "newton's third", "law of inertia", "law of motion", "laws of motion"],
    "work": ["work done", "work-energy", "work energy"],
    "energy": ["kinetic energy", "potential energy", "k.e", "p.e", "work-energy", "conservation of energy"],
    "kinetic energy": ["k.e", "ke"],
    "potential energy": ["p.e", "absolute potential energy", "gravitational potential", "elastic potential"],
    "power": ["watt", "horse power", "kilowatt"],
    "conservative": ["conservative field", "conservative force", "non-conservative", "independent of path"],
    "energy sources": ["renewable", "non-renewable", "non-conventional", "tides", "solar energy", "wind energy", "conventional sources"],
    "circular motion": ["centripetal", "angular velocity", "angular displacement", "angular acceleration", "radian", "banking"],
    "centripetal": ["centripetal force", "centripetal acceleration", "centrifugal"],
    "angular momentum": ["conservation of angular momentum", "l = mvr", "spin"],
    "moment of inertia": ["rotational inertia", "rotational kinetic", "disc", "hoop", "ring", "flywheel", "fly wheel"],
    "rotational motion": ["moment of inertia", "angular momentum", "torque", "rotational kinetic", "angular acceleration"],
    "radian": ["radians", "steradian", "steradians"],
    "gravitation": ["gravitational", "gravity", "escape velocity", "orbital velocity", "satellite", "weightlessness", "artificial gravity", "geostationary"],
    "satellite": ["satellites", "orbital velocity", "orbit", "geostationary", "artificial gravity", "weightlessness"],
    "escape velocity": ["vesc", "escape speed"],
    "weightlessness": ["weightless", "artificial gravity", "apparent weight", "free fall"],
    "fluid": ["fluids", "fluid flow", "bernoulli", "viscosity", "viscous", "streamline", "laminar", "turbulent", "continuity", "efflux"],
    "bernoulli": ["bernoulli's", "venturi", "aerofoil", "torricelli", "efflux", "magnus", "swing", "carburettor", "atomizer", "chimney"],
    "viscosity": ["viscous", "drag force", "stokes", "terminal velocity", "fog droplet"],
    "terminal velocity": ["terminal speed", "stokes", "drag force", "viscous"],
    "equation of continuity": ["continuity", "flow rate", "av = constant"],
    "oscillation": ["oscillations", "simple harmonic", "shm", "s.h.m", "pendulum", "mass spring", "damped", "forced", "resonance"],
    "shm": ["s.h.m", "simple harmonic", "oscillation", "pendulum", "mass spring"],
    "simple harmonic motion": ["shm", "s.h.m", "oscillation"],
    "pendulum": ["simple pendulum", "second's pendulum", "seconds pendulum", "time period"],
    "resonance": ["resonant", "natural frequency", "forced oscillation"],
    "damping": ["damped", "damped oscillations"],
    "waves": ["wave", "wavelength", "frequency", "progressive", "transverse", "longitudinal", "crest", "trough"],
    "sound": ["speed of sound", "velocity of sound", "laplace", "newton's formula", "organ pipe", "beats", "doppler", "ultrasonic", "ultrasound"],
    "stationary waves": ["stationary wave", "standing waves", "nodes", "node", "antinode", "harmonics", "organ pipe", "stretched string"],
    "organ pipe": ["open pipe", "closed pipe", "harmonics", "fundamental frequency"],
    "doppler": ["doppler's", "doppler effect", "apparent frequency", "red shift", "blue shift", "radar"],
    "beats": ["beat frequency", "tuning fork"],
    "light": ["interference", "diffraction", "polarization", "young's", "wavefront", "huygen"],
    "interference": ["young's double slit", "young's", "fringe", "fringes", "thin film", "coherent", "michelson", "newton's rings", "path difference"],
    "young's double slit": ["young's", "double slit", "fringe spacing", "fringe width"],
    "diffraction": ["grating", "x-rays", "bragg", "single slit"],
    "polarization": ["polarized", "polaroid", "brewster", "optically active", "polarisation"],
    "michelson interferometer": ["michelson", "interferometer", "compensator"],
    "optics": ["lens", "microscope", "telescope", "magnification", "resolving power", "optical fibre", "spectrometer", "magnifying"],
    "optical fibre": ["optic fibre", "optical fiber", "fibre", "fiber", "total internal reflection", "single-mode", "multimode"],
    "thermodynamics": ["first law", "second law", "carnot", "entropy", "heat engine", "refrigerator", "isothermal", "adiabatic", "internal energy"],
    "first law of thermodynamics": ["first law", "internal energy", "δq", "isothermal", "adiabatic", "isochoric", "isobaric"],
    "second law of thermodynamics": ["second law", "kelvin statement", "clausius", "entropy", "heat engine"],
    "carnot": ["carnot engine", "carnot cycle", "carnot's", "carnot theorem", "heat engine", "efficiency"],
    "entropy": ["degradation of energy", "time arrow", "disorder", "δs"],
    "heat engine": ["engine", "carnot", "efficiency", "petrol engine", "diesel engine", "refrigerator"],
    "kinetic theory": ["kinetic molecular", "ideal gas", "pressure of gas", "boyle", "charles", "rms", "translational"],
    "specific heat": ["molar specific heat", "cp", "cv", "cp - cv", "cp-cv"],
    "electric field": ["electric field intensity", "electric field strength", "coulomb", "potential", "potential gradient", "electric potential"],
    "current electricity": ["current", "resistance", "resistivity", "ohm", "kirchhoff", "wheatstone", "potentiometer", "drift velocity", "emf", "ldr"],
    "magnetism": ["magnetic field", "magnetic flux", "magnetic force", "tesla", "weber", "lorentz", "cyclotron", "velocity selector"],
    "electromagnetic induction": ["faraday", "lenz", "induced emf", "flux linkage", "motional emf"],
    "relativity": ["special theory of relativity", "time dilation", "length contraction", "mass increase", "relativistic", "inertial frame", "mass-energy", "e = mc2"],
    "particle physics": ["quark", "quarks", "lepton", "hadron", "baryon", "meson", "photon", "gluon", "higgs", "neutrino", "positron", "annihilation"],
    "solids": ["crystalline", "amorphous", "polymeric", "stress", "strain", "young's modulus", "elastic", "plastic", "brittle", "ductile", "unit cell"],
    "elasticity": ["elastic", "stress", "strain", "young's modulus", "hooke", "elastic potential energy", "plastic deformation"],
  };

  const SUBJECTS = {
    biology: {
      name: "Biology", data: "data/questions.json?v=5", synonyms: BIO_SYNONYMS,
      placeholder: "Try photosynthesis, enzymes, mitosis…",
      topics: ["Enzymes", "Cell membrane", "Photosynthesis", "Mitosis", "Viruses", "Carbohydrates", "Kingdom Fungi", "Respiration"],
    },
    chemistry: {
      name: "Chemistry", data: "data/chemistry.json?v=3", synonyms: CHEM_SYNONYMS,
      placeholder: "Try hybridization, buffer, Hess's law…",
      topics: ["Hybridization", "Buffer", "Hess's law", "Limiting reactant", "VSEPR", "Equilibrium", "Rate of reaction", "Alcohol"],
    },
    physics: {
      name: "Physics", data: "data/physics.json?v=2", synonyms: PHYS_SYNONYMS,
      placeholder: "Try projectile, Bernoulli, Doppler effect…",
      topics: ["Projectile", "Vectors", "Bernoulli", "SHM", "Doppler", "Carnot", "Interference", "Escape velocity"],
    },
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    form: $("searchForm"), q: $("q"), chips: $("chips"), results: $("results"),
    empty: $("empty"), emptyTerm: $("emptyTerm"), toolbar: $("toolbar"),
    summary: $("summary"), intro: $("intro"), topbar: $("topbar"),
  };

  let subject = SUBJECTS[new URL(location.href).searchParams.get("subject")] ? new URL(location.href).searchParams.get("subject") : "biology";
  let SYNONYMS = SUBJECTS[subject].synonyms;
  const cache = {};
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
      Object.keys(SYNONYMS).filter((k) => norm(k) === p).forEach((k) => SYNONYMS[k].forEach((s) => phrases.add(norm(s))));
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
              `<li><b>${"ABCD"[i] || ""}</b>${esc(o)}</li>`).join("")}</ul>` : ""}
          </div>`).join("")}
      </article>`).join("");
  }

  function search(query) {
    query = query.trim();
    const url = new URL(location.href);
    if (query) url.searchParams.set("q", query); else url.searchParams.delete("q");
    if (subject !== "biology") url.searchParams.set("subject", subject); else url.searchParams.delete("subject");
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

  els.chips.addEventListener("click", (e) => {
    if (e.target.classList.contains("chip")) { els.q.value = e.target.textContent; search(els.q.value); }
  });

  function loadSubject(name) {
    const cfg = SUBJECTS[name];
    if (!cache[name]) {
      cache[name] = fetch(cfg.data).then((r) => r.json()).then((json) => ({
        questions: json.questions.map((q) => ({ ...q, _hay: norm(q.text) })),
        papers: json.papers || [],
      }));
    }
    return cache[name];
  }

  function setSubject(name, initialQuery) {
    subject = name;
    const cfg = SUBJECTS[name];
    SYNONYMS = cfg.synonyms;
    document.querySelectorAll(".subject").forEach((b) => {
      const on = b.dataset.subject === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    });
    document.querySelectorAll(".subj-name").forEach((el) => { el.textContent = cfg.name; });
    $("testLink").href = name === "biology" ? "test.html" : `test.html?subject=${name}`;
    els.q.placeholder = cfg.placeholder;
    els.chips.innerHTML = cfg.topics.map((t) => `<button type="button" class="chip">${esc(t)}</button>`).join("");
    DATA = [];
    $("papersList").textContent = "loading…";
    return loadSubject(name)
      .then(({ questions, papers }) => {
        if (subject !== name) return;
        DATA = questions;
        const years = [...new Set(DATA.map((q) => q.year))].sort();
        $("statQ").textContent = DATA.length;
        $("statP").textContent = papers.length;
        $("statY").textContent = years.length;
        $("papersList").textContent = years.join(", ") || "none yet";
        if (years.length) $("yearRange").textContent = `${years[0]} to ${years[years.length - 1]}`;
        const q = initialQuery !== undefined ? initialQuery : els.q.value;
        if (initialQuery !== undefined) els.q.value = initialQuery;
        search(q);
      })
      .catch(() => { $("papersList").textContent = "could not load questions"; });
  }

  document.querySelectorAll(".subject").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.subject !== subject) setSubject(b.dataset.subject);
  }));

  setSubject(subject, new URL(location.href).searchParams.get("q") || "");
})();
