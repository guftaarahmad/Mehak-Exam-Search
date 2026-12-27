# Mehak's Exam Search

Pick a subject (Biology, Chemistry or Physics), type a topic and see every FBISE HSSC-I (11th class) past paper question on it.

Live site: https://guftaarahmad.github.io/Mehak-Exam-Search/

- `index.html`: home page with a subject menu and four main buttons: Past paper Questions by Topic, MCQ test from Past papers, Advanced MCQ Practice Test and Advanced Short Question Test. Old links with `?q=` are forwarded to the search page.
- `search.html`, `app.js`: the topic search page (no build step). The subject menu switches data files; `?subject=chemistry` or `?subject=physics` opens that subject directly.
- `style.css`: shared styles for all pages.
- `data/questions.json`: all Biology questions, generated from per-paper files.
- `data/chemistry.json`: all Chemistry questions, generated the same way.
- `data/physics.json`: all Physics questions, generated the same way.

Biology papers: 2016 to 2019 (National Book Foundation and Punjab Textbook Board versions) and 2022 to 2026 (Local, Hard Area, new and old curriculum sets). The 2024 MCQs (versions B and D) come from FBISE's combined HSSC-I 2024 file; three 2024 MCQs that rely on diagrams were left out.

Chemistry papers: 2016 to 2019 (Revised and Old syllabus versions, paper codes L and ON) and 2022 to 2026 (Local, Hard Area, SP and Second Session for 2023, versions B and D for 2024, new and old curriculum sets for 2025 and 2026). The 2024 MCQs come from FBISE's combined HSSC-I 2024 file (the per-subject 2024 files have none). A few MCQs from 2016 and 2022 that could not be read clearly from the scans were left out.

Physics papers: 2016 to 2018 (paper codes L and ON), 2019 (Revised L and ON, and Old syllabus) and 2022 to 2026 (Local and Hard Area for 2022 and 2023, Second Session for 2023, versions B and D for 2024, new and old curriculum sets for 2025 and 2026). One 2023 Hard Area MCQ whose options are graphs was left out.

No HSSC-I exam was held in 2020 and no 2021 paper was found.

## MCQ test

`test.html` + `test.js` (linked from the home page and the search page) let a student pick a subject, choose all MCQs or one or more chapters, set the number of questions and take a test. Questions and options are shuffled every time. On submit the page shows the score, a per-chapter score and every question with the correct answer; mistakes are highlighted.

- Chapters follow the newest NBF 11th class books (National Curriculum 2022-23, examined by FBISE from 2025): Biology 15 chapters, Chemistry 22, Physics 14. MCQs on older-syllabus topics that are not in the new 11th book (chapter 0 in the keys) are left out of tests; they still show up in the question finder.
- Answers, chapters and confidence live in `keys/<subject>.json` (key: `paper|number`). After rebuilding a data file with `build.py`, run `python3 tools/add_keys.py data/<file>.json keys/<subject>.json` to add `answer` (0-3 or null), `chapter` and `conf` to each MCQ.
- FBISE does not publish MCQ answer keys. The only official key found is in the Physics-I (Local) 2022 marking scheme (version 3081), so those 17 answers are `official`. All other answers were worked out and rated `high`, `medium` or `low` confidence; the result page shows this, and low-confidence answers stand out most. MCQs with `answer: null` (diagram questions, or options with no correct answer as typed) are left out of tests.

## Practice MCQs (generated, not past papers)

`practice.html` + `practice.js` (third button on the home page) run the same kind of test as `test.html`, but on **generated practice MCQs** written chapter by chapter from the NBF 11th class Biology (1st edition 2024), Chemistry (1st edition 2024) and Physics (2nd edition 2025) books (National Curriculum 2022-23) for students sitting the 2027 exams. They are not FBISE past paper questions and their answers are not official; the page says so at the top and tags every question "Practice".

- Biology: 724 MCQs (50 per chapter; Chapters 11 and 14 have 37), of which the formative ones are skipped (see below).
- Chemistry: 879 MCQs in Chapters 2 to 22, including 19 scenario sets of four questions. Chapter 1 has none, because its only SLO is formative. Written from summative SLOs only.
- Physics: 761 MCQs in 14 chapters, including 16 scenario sets of four questions (each question carries its scenario text, so it can be shuffled alone). They were written from summative SLOs only, so nothing needs to be skipped.
- The subject menu switches data files; `?subject=chemistry` or `?subject=physics` opens that subject directly.
- After submitting, each answer shows the book page/section and a one-line reason. Items marked `medium` confidence (unclear book wording, or the book differs from other references) carry a note, and the setup page can leave them out.
- Source files: `practice-src/<subject>/chNN-*.json` (one per chapter). Rebuild the page data with `python3 tools/make_practice.py practice-src/<subject> data/practice-<subject>.json`.
- The past paper search and MCQ test do not use these files.

## Advanced Short Question Test (generated, not past papers)

`short.html` + `short.js` (fourth button on the home page) is a self-marked test of **generated short questions**. Biology only so far. Each question carries 4 marks, as in Section B of the FBISE 2027 pattern (notification of 7 August 2026). The student writes an answer, opens the marking points and ticks the ones the answer has; the page adds up the marks and lists the points to revise.

- 272 questions in 15 chapters, written from the NBF Grade 11 Biology book (1st edition 2024). They cover all 181 SLOs that FBISE examines in the written theory paper; formative and practical-only SLOs are left out.
- The marking points together form the model answer. They are not an official FBISE marking scheme, and no question is copied from a past paper.
- In the data, `groups` holds the marking points; `need` is the most marks a group can give, so "any 2" lists cannot give more than 2.
- Source files: `short-src/biology/chNN-*.json`. Rebuild with `python3 tools/make_short.py short-src/biology data/short-biology.json assessment-framework/biology-slos.json`; it stops if marks do not add up to 4 or an SLO is not examined.

## Formative topics are not examined (Biology)

FBISE's Assessment Framework for Biology Grade XI (National Curriculum 2022-23, pages 1-32) marks every SLO as **Summative** (examined) or **Formative** (taught, but not in the annual examination). MCQs on formative topics are flagged, not deleted, and the Practice MCQs page and the MCQ test skip them.

- `assessment-framework/biology-slos.json`: the SLO list with Summative/Formative (and "practical only") from the framework.
- `assessment-framework/practice-topic-map.json`: practice-MCQ topic -> SLO(s), plus per-question decisions for topics that mix both kinds.
- `assessment-framework/test-formative.json`: past paper MCQs on formative SLOs (found by reading the question text; 31 so far).
- `python3 tools/apply_formative.py` writes the flags (`formative`, `af_slo`, `af_status`, `af_ambiguous`, `af_note`) into `practice-src/biology/*.json` and `keys/biology.json`; then rebuild with `tools/make_practice.py` and `tools/add_keys.py`.
- To bring the questions back, set `EXCLUDE_FORMATIVE = false` at the top of `practice.js` and `test.js`.
- Questions on SLOs that are "summative for practical only" (PBA) are flagged `practical: true` (list in `assessment-framework/test-practical.json` for past papers) and also skipped (`EXCLUDE_PRACTICAL`); they are kept for class 12.
- `af_ambiguous: true` means the question could belong to a formative or a summative SLO; see `af_note`. 

## Installable app (PWA)

The site can be installed on a phone and used offline. This is a layer on top of the pages; they work the same without it.

- `manifest.webmanifest` and `icons/` (PNG files drawn from `icons/icon.svg`): app name, colours and icon. All paths are relative, except `id`, which must stay the same so installed apps are recognised.
- `sw.js`: the offline worker. It finds the pages, scripts and data files by reading the site itself, so **no list needs updating** when a page or data file is added. For this to work, link pages from `index.html` as `href="name.html"`, and write data files in scripts as `"data/name.json?v=1"`.
- `pwa.js`: loaded by every page. It shows the install hint (home page only, hidden for 30 days after closing) and the "Refresh" bar when files used by the open page have changed.
- Keep raising the `?v=` numbers as before: a higher number is fetched at once. Without it, students get the change at the next check, about once an hour.
- `install.html`: a separate link to share for installing the app (Android). It shows only the name and an Install button, and forwards to the site when the app is already installed (`related_applications` in the manifest makes that check possible). It is not linked from the site on purpose.
- `app.css`: used only inside the installed app. It shows the short labels (`class="app-label" hidden` in the pages) and hides the long headings, descriptions and notes, which stay on the website. Change an app label in the page itself.
- A new page needs the same block of tags in its `<head>` as the other pages, from `rel="manifest"` to `pwa.js`.
