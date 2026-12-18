(() => {
  // src/panel.css
  var panel_default = ':host{all:initial;color-scheme:dark}*{box-sizing:border-box}dialog{--line:#393e3b;--dim:#aab3ac;--mint:#b7e8c3;margin:auto;padding:0;width:min(960px,94vw);height:min(630px,86vh);border:1px solid #535c56;border-radius:16px;background:#191c1a;color:#f0f3ec;box-shadow:0 24px 100px #0008;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}dialog::backdrop{background:#09100dae;backdrop-filter:blur(3px)}main{display:flex;height:100%;flex-direction:column}header,footer,.bar,.actions{display:flex;align-items:center;gap:12px}header,footer,.bar{padding:13px 22px;border-bottom:1px solid var(--line)}header{font-weight:650}.logo{width:28px;height:28px;object-fit:contain}.spacer{flex:1}button,select,input{font:inherit;color:inherit}button,select{border:1px solid var(--line);background:#282e2a;border-radius:7px;padding:6px 10px;cursor:pointer}button:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--mint)}button:hover{background:#374039}.primary{background:var(--mint);color:#122719;border-color:transparent}.primary:hover{background:#d0f5d8}.bar input{flex:1;min-width:0;font-size:21px;padding:4px 0;border:0;background:transparent;outline:none}.bar:focus-within{border-color:#8aa791}.bar select{max-width:32%}.panes{display:grid;grid-template-columns:41% 59%;min-height:0;flex:1}.results,.preview,.setup{overflow:auto}.results{border-right:1px solid var(--line);padding:9px}.result{display:block;width:100%;text-align:left;background:none;border:1px solid transparent;padding:12px 13px}.result[aria-current=true]{background:#29372e;border-color:#435b49}.result strong,.result small,.result span{display:block}.result small,.meta,.hint,footer{color:var(--dim)}.result span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#cbd2cb}.preview,.setup{padding:22px 26px}.preview{background:#1e221f}.preview h2,.setup h2{font:30px/1.15 Georgia,serif;margin:8px 0 14px}.passage{font:18px/1.65 Georgia,serif;overflow-wrap:anywhere}mark{background:#b8da96;color:#132410;border-radius:2px}footer{margin-top:auto;border-top:1px solid var(--line);border-bottom:0;font-size:12px;flex-wrap:wrap}.setup{flex:1}.setup label{display:flex;gap:8px;align-items:baseline;padding:5px 0}.setup details{padding-left:14px}.setup summary{cursor:pointer}.setup summary label{display:inline-flex}.setup input{accent-color:var(--mint)}.error{color:#ffcaa7}.actions{flex-wrap:wrap;margin:16px 0}.count{margin:4px 12px 8px;font-size:12px;color:var(--dim)}@media(max-width:600px){.panes{grid-template-columns:1fr;grid-template-rows:40% 60%}.preview{border-top:1px solid var(--line)}.bar,header,footer{padding:10px}.preview,.setup{padding:15px}}\n';

  // static/icons/search-48.png
  var search_48_default = "data:image/png;base64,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";

  // src/search.js
  function words(text) {
    return text.toLowerCase().trim().split(/\s+/u).filter(Boolean);
  }
  function mask(text) {
    let bits = 0;
    text = text.toLowerCase();
    for (let i = 2; i < text.length; i++) bits |= 1 << (text.charCodeAt(i - 2) * 31 + text.charCodeAt(i - 1) * 7 + text.charCodeAt(i) & 31);
    return bits;
  }
  function search(docs, query, course) {
    const terms = words(query), phrase = terms.join(" ");
    if (!phrase) return [];
    const needed = terms.reduce((m, t) => m | mask(t), 0), results = [];
    for (const doc of docs) {
      if (course && doc.course !== course) continue;
      const hits = [];
      for (const p of doc.parts) {
        if ((p.bits & needed) !== needed) continue;
        const lower = p.text.toLowerCase();
        if (!terms.every((t) => lower.includes(t))) continue;
        const offsets = [];
        for (let at = lower.indexOf(phrase); at >= 0; at = lower.indexOf(phrase, at + phrase.length)) offsets.push(at);
        if (offsets.length) for (const at of offsets) hits.push({ ...p, at, score: 2 });
        else hits.push({ ...p, at: Math.min(...terms.map((t) => lower.indexOf(t))), score: 1 });
      }
      if (hits.length) {
        hits.sort((a, b) => b.score - a.score);
        results.push({ ...doc, hits });
      }
    }
    return results.sort((a, b) => b.hits[0].score - a.hits[0].score || b.hits.length - a.hits.length || a.title.localeCompare(b.title));
  }
  function selected(rule, item) {
    if (!rule) return false;
    if (Object.hasOwn(rule.items, item.id)) return rule.items[item.id];
    return item.sources.some((s) => rule.categories[s] ?? rule.all);
  }

  // src/panel.js
  var groups = ["Assignments", "Files", "Modules", "Pages", "Announcements", "Syllabus"];
  function install() {
    if (globalThis.canvasSearchInstalled) return;
    globalThis.canvasSearchInstalled = true;
    let host, root, dlg, library, key, timer, mode, epoch = 0, results = [], row = 0, hit = 0, filter = "", query = "", draft, rules, previous;
    let logo = search_48_default;
    function showLogo(value) {
      logo = value || search_48_default;
      if (host && $(".logo")) $(".logo").src = logo;
    }
    const $ = (s) => root.querySelector(s);
    function el(tag, text, cls) {
      const n = document.createElement(tag);
      if (text != null) n.textContent = text;
      if (cls) n.className = cls;
      return n;
    }
    function button(label, fn, cls) {
      const b = el("button", label, cls);
      b.onclick = () => Promise.resolve().then(fn).catch(fail);
      return b;
    }
    async function rpc(op, args = {}) {
      const result = await chrome.runtime.sendMessage({ op, key, ...args });
      if (result.error) throw Error(result.error);
      return result.value;
    }
    function fail(e) {
      if (!host) return;
      clearInterval(timer);
      mode = "error";
      shell();
      $(".setup").append(el("p", e.message, "error"), button("Try again", open));
    }
    function close() {
      epoch++;
      clearInterval(timer);
      dlg?.close();
      host?.remove();
      host = null;
      key = null;
      library = null;
      draft = null;
      rules = null;
      results = [];
      previous?.focus();
    }
    function shell() {
      const main = el("main"), header = el("header");
      const icon = el("img", null, "logo");
      icon.src = logo;
      icon.alt = "";
      header.append(icon, el("span", "Canvas Search"), el("i", null, "spacer"));
      if (library?.s.saved && mode !== "search") header.append(button("Back to search", showSearch));
      if (mode === "search") header.append(button("Manage library", manage));
      const x = button("\xD7", close);
      x.setAttribute("aria-label", "Close Canvas Search");
      header.append(x);
      main.append(header, el("section", null, "setup"));
      dlg.replaceChildren(main);
    }
    async function open() {
      if (host) close();
      const id = ++epoch;
      previous = document.activeElement;
      mode = "search";
      query = "";
      filter = "";
      row = hit = 0;
      host = el("div");
      document.documentElement.append(host);
      root = host.attachShadow({ mode: "closed" });
      const style = el("style", panel_default);
      dlg = el("dialog");
      dlg.setAttribute("aria-label", "Canvas Search");
      root.append(style, dlg);
      dlg.oncancel = (e) => {
        e.preventDefault();
        close();
      };
      dlg.onclick = (e) => {
        if (e.target === dlg) close();
      };
      dlg.showModal();
      searchShell();
      rpc("logo").then((value) => {
        if (epoch === id) showLogo(value);
      }).catch(() => {
      });
      try {
        const data = await rpc("view");
        if (epoch !== id) return;
        library = data;
        key = data.key;
        if (!data.s.saved) await chooseCourses();
        else if (mode === "search") {
          populate();
          render();
        }
        timer = setInterval(async () => {
          if (epoch !== id || mode !== "search" || document.hidden) return;
          try {
            const data2 = await rpc("view", { revision: library?.revision });
            if (epoch !== id || mode !== "search") return;
            if (data2.unchanged) {
              if (library.busy === data2.busy) return;
              library.busy = data2.busy;
            } else library = data2;
            render();
          } catch (e) {
            if (epoch === id) fail(e);
          }
        }, 6500);
      } catch (e) {
        if (epoch === id) fail(e);
      }
    }
    function searchShell() {
      shell();
      const main = $("main");
      $(".setup").remove();
      const bar = el("div", null, "bar"), input = el("input");
      input.placeholder = "Search course materials\u2026";
      input.setAttribute("aria-label", "Search course materials");
      input.value = query;
      input.oninput = () => {
        query = input.value;
        row = hit = 0;
        render();
      };
      const select = el("select");
      select.setAttribute("aria-label", "Course filter");
      select.onchange = () => {
        filter = select.value;
        row = hit = 0;
        render();
      };
      const panes = el("div", null, "panes");
      panes.append(el("section", null, "results"), el("section", null, "preview"));
      bar.append(input, select);
      main.append(bar, panes, el("footer"));
      populate();
      render();
      input.focus();
    }
    function populate() {
      const select = $("select");
      select.replaceChildren(new Option("All courses", ""));
      for (const c of library?.s.courses || []) select.add(new Option(c.name, c.id));
      select.value = filter;
    }
    function showSearch() {
      mode = "search";
      searchShell();
    }
    function courseName(id) {
      return library?.s.courses.find((c) => c.id === id)?.name || id;
    }
    function highlight(text) {
      const fragment = document.createDocumentFragment(), terms = words(query).sort((a, b) => b.length - a.length), lower = text.toLowerCase();
      let i = 0;
      while (i < text.length) {
        let at = -1, term = "";
        for (const t of terms) {
          const pos = lower.indexOf(t, i);
          if (pos >= 0 && (at < 0 || pos < at)) {
            at = pos;
            term = t;
          }
        }
        if (at < 0) {
          fragment.append(text.slice(i));
          break;
        }
        fragment.append(text.slice(i, at), el("mark", text.slice(at, at + term.length)));
        i = at + term.length;
      }
      return fragment;
    }
    function render() {
      const left = $(".results");
      if (!left) return;
      results = search(library?.docs || [], query, filter);
      row = Math.max(0, Math.min(row, results.length - 1));
      left.replaceChildren(el("div", results.length + " matching " + (results.length === 1 ? "document" : "documents"), "count"));
      results.forEach((d2, i) => {
        const b = button("", () => {
          row = i;
          hit = 0;
          render();
        }, "result"), p = d2.hits[0];
        b.setAttribute("aria-current", String(i === row));
        b.append(el("small", courseName(d2.course)), el("strong", d2.title), el("span", p.text.slice(Math.max(0, p.at - 24), p.at + 85)));
        left.append(b);
      });
      const right = $(".preview");
      right.replaceChildren();
      const d = results[row];
      if (d) {
        hit = Math.min(hit, d.hits.length - 1);
        const p = d.hits[hit], nav = el("div", null, "actions");
        const move = (n) => {
          hit = (hit + n + d.hits.length) % d.hits.length;
          render();
        };
        nav.append(el("span", "Match " + (hit + 1) + " of " + d.hits.length, "meta"));
        if (d.hits.length > 1) nav.append(button("Previous", () => move(-1)), button("Next", () => move(1)));
        const passage = el("p", null, "passage");
        passage.append(highlight(p.text.slice(Math.max(0, p.at - 200), p.at + 420)));
        right.append(el("small", courseName(d.course), "meta"), el("h2", d.title), nav, el("strong", p.label), passage, button("Open in Canvas \u2197", openResult, "primary"));
      } else right.append(el("h2", query ? "No matching passages" : "Search your library"), el("p", query ? "Try a shorter phrase or a different course." : "Enter words from a reading, lecture, or Canvas page.", "hint"));
      const docs = library?.docs || [], total = Object.values(library?.s.catalogs || {}).flatMap((c) => c.items).filter((i) => selected(library.s.rules[i.course], i)).length;
      $("footer").textContent = library ? [library.busy || "", docs.filter((d2) => !d2.error).length + " indexed", docs.filter((d2) => d2.error).length + " skipped", Math.max(0, total - docs.length) + " queued", "\u2191 \u2193 navigate \xB7 \u21B5 open \xB7 esc close"].filter(Boolean).join("   \xB7   ") : "Checking Canvas sign-in\u2026";
    }
    function openResult() {
      const d = results[row];
      if (d) {
        const url = new URL(d.url);
        if (d.hits[hit].anchor) url.hash = encodeURIComponent(d.hits[hit].anchor);
        window.open(url.href, "_blank", "noopener,noreferrer");
      }
    }
    function manage() {
      mode = "manage";
      shell();
      const box = $(".setup");
      box.append(el("h2", "Your library"), el("p", library.s.courses.map((c) => c.name).join(" \xB7 ")), el("p", (library.bytes / 1048576).toFixed(2) + " MiB of library data \xB7 64 MiB total limit", "meta"));
      const actions = el("div", null, "actions");
      actions.append(button("Change selection", chooseCourses, "primary"), button("Extension settings", () => rpc("settings")), button("Clear library", () => {
        box.replaceChildren(el("h2", "Clear this library?"), el("p", "Remove this account\u2019s selection and extracted text from this device."), button("Clear library", async () => {
          await rpc("clear");
          await open();
        }), button("Cancel", manage));
      }));
      box.append(actions);
      for (const msg of [...library.issues, ...library.docs.filter((d) => d.error).map((d) => d.title + " \xB7 " + d.error)]) box.append(el("p", msg, "error"));
    }
    function check(text, checked, change) {
      const label = el("label"), input = el("input");
      input.type = "checkbox";
      input.checked = checked;
      input.onchange = () => change(input.checked);
      label.append(input, document.createTextNode(text));
      return label;
    }
    async function chooseCourses() {
      const id = epoch;
      mode = "courses";
      shell();
      const box = $(".setup");
      box.append(el("h2", "Choose your courses"), el("p", "Checking active student enrollments\u2026", "hint"));
      const data = await rpc("courses");
      if (id !== epoch || mode !== "courses") return;
      box.lastChild.textContent = "Confirm the courses you want to search this semester.";
      const chosen = /* @__PURE__ */ new Set();
      for (const c of data.courses) {
        const initial = library.s.saved ? library.s.courses.some((x) => x.id === c.id) : c.current;
        if (initial) chosen.add(c.id);
        box.append(check(c.name + " \xB7 " + c.term, initial, (v) => v ? chosen.add(c.id) : chosen.delete(c.id)));
      }
      box.append(button("Review materials", async () => {
        if (!chosen.size) {
          box.append(el("p", "Select at least one course.", "hint"));
          return;
        }
        mode = "loading";
        shell();
        $(".setup").append(el("h2", "Reading course catalogs\u2026"), el("p", "Checking available sources and linked Canvas files.", "hint"));
        const dataDraft = await rpc("refreshCatalog", { courses: data.courses.filter((c) => chosen.has(c.id)) });
        if (id !== epoch || mode !== "loading") return;
        draft = dataDraft;
        rules = {};
        for (const c of draft.courses) rules[c.id] = structuredClone(library.s.rules[c.id] || { all: true, categories: {}, items: {} });
        selection();
      }, "primary"));
    }
    function selection() {
      mode = "selection";
      shell();
      const box = $(".setup");
      box.append(el("h2", "Select materials"), el("p", "Whole-course and category selections include future materials.", "hint"));
      function branch(parent, name, on, change) {
        const detail = el("details"), summary = el("summary");
        summary.append(check(name, on, change));
        detail.append(summary);
        parent.append(detail);
        return detail;
      }
      const checks = [];
      for (const c of draft.courses) {
        let sync = function() {
          for (const fn of checks) fn();
        }, reflect = function(label, flag, members) {
          checks.push(() => {
            const i = label.querySelector("input");
            i.checked = flag();
            i.indeterminate = members.some((x) => selected(rule, x) !== i.checked);
          });
        };
        const rule = rules[c.id], items = draft.catalogs[c.id].items;
        const course = branch(box, c.name, rule.all, (v) => {
          rule.all = v;
          rule.categories = {};
          rule.items = {};
          sync();
        });
        course.open = true;
        reflect(course, () => rule.all, items);
        for (const group of groups) {
          const members = items.filter((i) => i.sources.includes(group));
          const cat = branch(course, group + " (" + members.length + ")", rule.categories[group] ?? rule.all, (v) => {
            rule.categories[group] = v;
            for (const i of members) {
              delete rule.items[i.id];
              if (selected(rule, i) !== v) rule.items[i.id] = v;
            }
            sync();
          });
          reflect(cat, () => rule.categories[group] ?? rule.all, members);
          for (const i of members) {
            const label = check(i.title, selected(rule, i), (v) => {
              rule.items[i.id] = v;
              sync();
            });
            cat.append(label);
            checks.push(() => label.firstChild.checked = selected(rule, i));
          }
        }
        for (const issue of draft.catalogs[c.id].issues) course.append(el("p", issue, "error"));
      }
      checks.forEach((fn) => fn());
      box.append(button("Save and index", async () => {
        await rpc("save", { rules, draftId: draft.draftId });
        await open();
      }, "primary"));
    }
    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === "KeyK") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!host) open();
        else $(".bar input")?.focus();
        return;
      }
      if (!host || mode !== "search" || !results.length || root.activeElement?.tagName === "SELECT") return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        row = Math.max(0, Math.min(results.length - 1, row + (e.key === "ArrowDown" ? 1 : -1)));
        hit = 0;
        render();
        $(".result[aria-current=true]")?.scrollIntoView({ block: "nearest" });
      }
      if (e.key === "Enter" && root.activeElement?.tagName === "INPUT") {
        e.preventDefault();
        openResult();
      }
    }, true);
    function containPaletteKey(event) {
      if (host && event.target === host) event.stopImmediatePropagation();
    }
    for (const type of ["keydown", "keypress", "keyup"]) {
      window.addEventListener(type, containPaletteKey, true);
    }
    window.addEventListener("pagehide", () => {
      if (host) close();
    });
    chrome.runtime.onMessage.addListener((m) => {
      if (m.op === "open") open();
      if (m.op === "logoChanged") showLogo(m.logo);
    });
  }
  install();
})();
