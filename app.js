// =================================
// ELEMENTS
// =================================
const $ = id => document.getElementById(id);

const itemInput = $("itemInput");
const addBtn = $("addBtn");
const shoppingList = $("shoppingList");
const completedList = $("completedList");
const remainingCount = $("remainingCount");
const completedCount = $("completedCount");
const progressFill = $("progressFill");
const progressPercent = $("progressPercent");
const themeToggle = $("themeToggle");
const completedHeader = $("completedHeader");
const completedToggle = $("completedToggle");
const listDialog = $("listDialog");
const listForm = $("listForm");
const listNameInput = $("listNameInput");
const listError = $("listError");
const cancelListBtn = $("cancelListBtn");
const settingsBtn = $("settingsBtn");
const settingsDialog = $("settingsDialog");
const fontMinus = $("fontMinus");
const fontPlus = $("fontPlus");
const fontValue = $("fontValue");
const resetAppBtn = $("resetAppBtn");
const listBtn = $("listBtn");
const listBtnText = $("listBtnText");
const listMenu = $("listMenu");
const confirmDialog = $("confirmDialog");
const confirmTitle = $("confirmTitle");
const confirmText = $("confirmText");
const confirmCancel = $("confirmCancel");
const confirmOk = $("confirmOk");
const suggestions = $("suggestions");
const savedBtn = $("savedBtn");
const savedDialog = $("savedDialog");
const savedSub = $("savedSub");
const savedInput = $("savedInput");
const savedAddBtn = $("savedAddBtn");
const savedList = $("savedList");
const exportBtn = $("exportBtn");
const importBtn = $("importBtn");
const exportSavedBtn = $("exportSavedBtn");
const importFile = $("importFile");
const backupMsg = $("backupMsg");
const clearBtn = $("clearBtn");
const clearDialog = $("clearDialog");
const clearText = $("clearText");
const clearCancel = $("clearCancel");
const clearConfirm = $("clearConfirm");

const TRASH_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/>' +
  '<path d="M10 11v5M14 11v5"/></svg>';

// =================================
// APP DATA (safe load)
// =================================
function defaultData(){
  return { currentList: "Groceries", showCompleted: true, lists: { Groceries: [] }, saved: {} };
}

function loadData(){
  try{
    const parsed = JSON.parse(localStorage.getItem("buykart-data"));
    if(parsed && parsed.lists && typeof parsed.lists === "object" &&
       Object.keys(parsed.lists).length){
      if(!parsed.lists[parsed.currentList]){
        parsed.currentList = Object.keys(parsed.lists)[0];
      }
      if(!parsed.saved || typeof parsed.saved !== "object") parsed.saved = {};
      if(typeof parsed.showCompleted !== "boolean") parsed.showCompleted = true;
      return parsed;
    }
  }catch(e){}
  return defaultData();
}

let appData = loadData();

function saveData(){
  try{ localStorage.setItem("buykart-data", JSON.stringify(appData)); }catch(e){}
}

function newId(){
  return (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random());
}

// =================================
// THEME
// =================================
function applyTheme(dark){
  document.documentElement.classList.toggle("dark", dark);
  themeToggle.textContent = dark ? "☀️" : "🌙";
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.content = dark ? "#0f172a" : "#2563EB";
}

function loadTheme(){
  let saved = null;
  try{ saved = localStorage.getItem("theme"); }catch(e){}
  const dark = saved
    ? saved === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(dark);
}

themeToggle.addEventListener("click", () => {
  const dark = !document.documentElement.classList.contains("dark");
  applyTheme(dark);
  try{ localStorage.setItem("theme", dark ? "dark" : "light"); }catch(e){}
});

// =================================
// SETTINGS: ITEM TEXT SIZE
// =================================
const FONT_MIN = 12, FONT_MAX = 26, FONT_DEFAULT = 19;

function loadFontSize(){
  try{
    const n = parseInt(localStorage.getItem("buykart-item-font"), 10);
    if(n >= FONT_MIN && n <= FONT_MAX) return n;
  }catch(e){}
  return FONT_DEFAULT;
}

let itemFont = loadFontSize();

function applyFontSize(){
  document.documentElement.style.setProperty("--item-font", itemFont + "px");
  fontValue.textContent = itemFont;
  fontMinus.disabled = itemFont <= FONT_MIN;
  fontPlus.disabled = itemFont >= FONT_MAX;
}

function setFontSize(n){
  itemFont = Math.min(FONT_MAX, Math.max(FONT_MIN, n));
  try{ localStorage.setItem("buykart-item-font", String(itemFont)); }catch(e){}
  applyFontSize();
}

settingsBtn.addEventListener("click", () => settingsDialog.showModal());
fontMinus.addEventListener("click", () => setFontSize(itemFont - 1));
fontPlus.addEventListener("click", () => setFontSize(itemFont + 1));
resetAppBtn.addEventListener("click", () => {
  askConfirm(
    "Reset the whole app?",
    "This erases all your lists and items, lists you created, items you saved yourself, " +
    "and your theme and text size. The starter categories and items from defaults.json " +
    "come back as on a fresh install. This cannot be undone, so use Export backup first if unsure.",
    "Erase everything",
    () => {
      try{ localStorage.clear(); }catch(e){}
      location.reload();
    });
});

// =================================
// LISTS
// =================================
// Starter categories come from defaults.json and cannot be deleted
function isStarter(name){
  return Object.keys(defaults).some(k => norm(k) === norm(name));
}

// Starter categories first (file order), then lists you created
function orderedLists(){
  const names = Object.keys(appData.lists);
  const starter = [];
  Object.keys(defaults).forEach(k => {
    const m = names.find(n => norm(n) === norm(k));
    if(m && !starter.includes(m)) starter.push(m);
  });
  return [...starter, ...names.filter(n => !starter.includes(n))];
}

function closeListMenu(){
  listMenu.hidden = true;
  listBtn.setAttribute("aria-expanded", "false");
}

function renderLists(){
  listBtnText.textContent = appData.currentList;
  listMenu.innerHTML = "";
  orderedLists().forEach(name => {
    const row = document.createElement("div");
    row.className = "list-row" + (name === appData.currentList ? " current" : "");
    row.setAttribute("role", "option");

    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "list-opt";
    const label = document.createElement("span");
    label.textContent = name;
    pick.appendChild(label);
    if(name === appData.currentList){
      const tick = document.createElement("span");
      tick.className = "tick";
      tick.textContent = "✓";
      pick.appendChild(tick);
    }
    pick.onclick = () => {
      appData.currentList = name;
      saveData();
      closeListMenu();
      render();
    };
    row.appendChild(pick);

    if(!isStarter(name)){
      const del = iconBtn("list-del", "Delete list " + name, TRASH_SVG);
      del.onclick = e => {
        e.stopPropagation();
        closeListMenu();
        const n = appData.lists[name].length;
        askConfirm(
          'Delete "' + name + '"?',
          "This deletes the list, its " + n + (n === 1 ? " item" : " items") +
          ", and the items you saved for it.",
          "Delete list",
          () => deleteList(name));
      };
      row.appendChild(del);
    }
    listMenu.appendChild(row);
  });

  const add = document.createElement("button");
  add.type = "button";
  add.className = "list-new";
  add.textContent = "+  New list";
  add.onclick = () => { closeListMenu(); openListDialog(); };
  listMenu.appendChild(add);
}

function deleteList(name){
  delete appData.lists[name];
  delete appData.saved[name];
  if(appData.currentList === name) appData.currentList = orderedLists()[0];
  saveData();
  render();
}

listBtn.addEventListener("click", () => {
  const open = listMenu.hidden;
  listMenu.hidden = !open;
  listBtn.setAttribute("aria-expanded", String(open));
});
document.addEventListener("pointerdown", e => {
  if(!listMenu.hidden && !e.target.closest("#listPicker")) closeListMenu();
});
document.addEventListener("keydown", e => { if(e.key === "Escape") closeListMenu(); });

// Generic confirmation dialog
let confirmAction = null;
function askConfirm(title, text, okLabel, action){
  confirmTitle.textContent = title;
  confirmText.textContent = text;
  confirmOk.textContent = okLabel;
  confirmAction = action;
  confirmDialog.showModal();
}
confirmCancel.addEventListener("click", () => confirmDialog.close());
confirmOk.addEventListener("click", () => {
  const action = confirmAction;
  confirmAction = null;
  confirmDialog.close();
  if(action) action();
});

// New list dialog (replaces prompt/alert, which behave poorly in installed PWAs)
function openListDialog(){
  listNameInput.value = "";
  listError.hidden = true;
  listDialog.showModal();
  listNameInput.focus();
}

cancelListBtn.addEventListener("click", () => listDialog.close());

listForm.addEventListener("submit", e => {
  e.preventDefault();
  const name = listNameInput.value.trim();
  if(!name){
    listError.textContent = "Enter a list name.";
    listError.hidden = false;
    return;
  }
  const exists = Object.keys(appData.lists)
    .some(n => n.toLowerCase() === name.toLowerCase());
  if(exists){
    listError.textContent = "A list with this name already exists.";
    listError.hidden = false;
    return;
  }
  appData.lists[name] = [];
  appData.currentList = name;
  saveData();
  listDialog.close();
  render();
});

// =================================
// COLLAPSE COMPLETED
// =================================
function toggleCompleted(){
  appData.showCompleted = !appData.showCompleted;
  saveData();
  render();
}
completedHeader.addEventListener("click", toggleCompleted);
completedHeader.addEventListener("keydown", e => {
  if(e.key === "Enter" || e.key === " "){ e.preventDefault(); toggleCompleted(); }
});

// =================================
// ADD ITEM
// =================================
function addToCurrent(text){
  const items = appData.lists[appData.currentList];
  const existing = items.find(i => norm(i.text) === norm(text));
  if(existing){
    if(!existing.done) return;          // already pending: nothing to do
    existing.done = false;              // completed earlier: bring it back
  }else{
    items.unshift({ id: newId(), text: text, done: false });
  }
  saveData();
  render();
}

function addItem(){
  const value = itemInput.value.trim();
  if(!value) return;
  addToCurrent(value);
  itemInput.value = "";
  suggestions.hidden = true;
}

// =================================
// ITEM ROW
// =================================
let editingId = null;

function startEdit(id){
  editingId = id;
  render();
  const input = document.querySelector(".edit-input");
  if(input){ input.focus(); input.select(); }
}

function starSvg(filled, ring){
  const star = filled
    ? '<polygon points="12.00,4.60 13.70,9.65 19.04,9.71 14.76,12.90 16.35,17.99 12.00,14.90 7.65,17.99 9.24,12.90 4.96,9.71 10.30,9.65" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>'
    : '<polygon points="12.00,4.60 13.70,9.65 19.04,9.71 14.76,12.90 16.35,17.99 12.00,14.90 7.65,17.99 9.24,12.90 4.96,9.71 10.30,9.65" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>';
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    (ring ? '<circle class="star-ring" cx="12" cy="12" r="10.8"/>' : '') + star + '</svg>';
}

function iconBtn(cls, label, content){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "icon-btn " + cls;
  b.setAttribute("aria-label", label);
  b.innerHTML = content;
  return b;
}

function createItem(item){
  const li = document.createElement("li");

  const check = document.createElement("button");
  check.type = "button";
  check.className = "check" + (item.done ? " checked" : "");
  check.setAttribute("aria-pressed", String(item.done));
  check.setAttribute("aria-label",
    (item.done ? "Mark as pending: " : "Mark as done: ") + item.text);
  if(item.done) check.textContent = "✓";
  check.onclick = () => { item.done = !item.done; saveData(); render(); };
  li.appendChild(check);

  // ----- Edit mode -----
  if(item.id === editingId){
    const input = document.createElement("input");
    input.className = "edit-input";
    input.value = item.text;
    input.setAttribute("aria-label", "Edit item name");
    input.setAttribute("enterkeyhint", "done");
    input.autocomplete = "off";

    let finished = false;
    const finish = save => {
      if(finished) return;
      finished = true;
      const value = input.value.trim();
      if(save && value && value !== item.text){
        item.text = value;
        saveData();
      }
      editingId = null;
      render();
    };

    input.addEventListener("keydown", e => {
      if(e.key === "Enter"){ e.preventDefault(); finish(true); }
      else if(e.key === "Escape"){ finish(false); }
    });
    input.addEventListener("blur", () => finish(true));

    const save = iconBtn("save", "Save changes", "✓");
    const cancel = iconBtn("cancel", "Cancel editing", "✕");
    [save, cancel].forEach(b =>
      b.addEventListener("pointerdown", e => e.preventDefault())); // keep input focused
    save.onclick = () => finish(true);
    cancel.onclick = () => finish(false);

    li.append(input, save, cancel);
    return li;
  }

  // ----- Normal mode -----
  const text = document.createElement("div");
  text.className = "item-text" + (item.done ? " completed" : "");
  text.textContent = item.text;
  text.tabIndex = 0;
  text.setAttribute("role", "button");
  text.setAttribute("aria-label", "Edit " + item.text);
  text.onclick = () => startEdit(item.id);
  text.addEventListener("keydown", e => {
    if(e.key === "Enter" || e.key === " "){ e.preventDefault(); startEdit(item.id); }
  });

  const entry = savedFor(appData.currentList).find(s => norm(s.text) === norm(item.text));
  const star = iconBtn("star-btn" + (entry ? " on" + (entry.builtin ? " builtin" : "") : ""),
    !entry ? "Save to saved items"
           : entry.builtin ? "In saved items (built in)" : "Remove from saved items",
    starSvg(!!entry, !!(entry && entry.builtin)));
  if(entry && entry.builtin) star.disabled = true;
  star.onclick = () => {
    const list = appData.currentList;
    const arr = appData.saved[list] = appData.saved[list] || [];
    if(entry){
      const i = arr.findIndex(t => norm(t) === norm(item.text));
      if(i > -1) arr.splice(i, 1);
    }else{
      arr.push(item.text);
    }
    saveData();
    render();
  };

  const del = iconBtn("delete-btn", "Delete " + item.text, TRASH_SVG);
  del.onclick = () => {
    const items = appData.lists[appData.currentList];
    const index = items.findIndex(i => i.id === item.id);
    if(index === -1) return;
    items.splice(index, 1);
    saveData();
    render();
  };

  li.append(text, star, del);
  return li;
}

// =================================
// RENDER
// =================================
function render(){
  renderLists();
  shoppingList.innerHTML = "";
  completedList.innerHTML = "";

  const items = appData.lists[appData.currentList];
  let pending = 0, completed = 0;

  items.forEach(item => {
    const row = createItem(item);
    if(item.done){
      completed++;
      if(appData.showCompleted) completedList.appendChild(row);
    }else{
      pending++;
      shoppingList.appendChild(row);
    }
  });

  remainingCount.textContent = pending;
  completedCount.textContent = completed;

  const total = pending + completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  progressPercent.textContent = percent + "%";
  progressFill.style.width = percent + "%";
  completedToggle.textContent = appData.showCompleted ? "▼" : "▶";
  clearBtn.disabled = items.length === 0;
}

// =================================
// SAVED ITEMS (per list) + SUGGESTIONS
// =================================
const norm = s => String(s).trim().toLowerCase();

// Built-in starter items come from defaults.json (shipped with the app files)
let defaults = {};
let defaultsOk = null;   // null = loading, true = loaded, false = failed
let defaultsErr = "";
const defaultsReady = fetch("defaults.json")
  .then(r => {
    if(!r.ok) throw new Error("server answered " + r.status + " (file not found)");
    return r.text();
  })
  .then(text => {
    let d;
    try{ d = JSON.parse(text); }
    catch(e){ throw new Error("the file is missing or is not valid JSON (check commas and quotes)"); }
    if(!d || typeof d !== "object" || Array.isArray(d)){
      throw new Error('wrong format, expected {"List name": ["item", "item"]}');
    }
    defaults = d;
    mergeCategories();
    defaultsOk = true;
    render();                                  // refresh stars now that starter items are known
    if(savedDialog.open) renderSaved();
  })
  .catch(e => {
    defaultsOk = false;
    defaultsErr = (e instanceof TypeError)
      ? "the browser could not read it (open the app from its web address, not as a local file)"
      : e.message;
  });

// Every category in defaults.json must exist as a list (your items are never touched)
function mergeCategories(){
  Object.keys(defaults).forEach(name => {
    if(!Array.isArray(defaults[name])) return;
    if(!Object.keys(appData.lists).some(k => norm(k) === norm(name))) appData.lists[name] = [];
  });
  saveData();
}

function savedFor(list){
  const out = [], seen = new Set();
  const key = Object.keys(defaults).find(k => norm(k) === norm(list));
  const add = (t, builtin) => {
    if(typeof t !== "string" || !t.trim() || seen.has(norm(t))) return;
    seen.add(norm(t));
    out.push({ text: t.trim(), builtin });
  };
  if(key && Array.isArray(defaults[key])) defaults[key].forEach(t => add(t, true));
  (appData.saved[list] || []).forEach(t => add(t, false));
  return out;
}

function updateSuggestions(){
  const q = norm(itemInput.value);
  suggestions.innerHTML = "";
  if(!q){ suggestions.hidden = true; return; }
  const items = appData.lists[appData.currentList];
  const matches = savedFor(appData.currentList)
    .filter(s => norm(s.text).includes(q) &&
      !items.some(i => !i.done && norm(i.text) === norm(s.text)))
    .sort((a, b) => norm(b.text).startsWith(q) - norm(a.text).startsWith(q))
    .slice(0, 5);
  matches.forEach(s => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = s.text;
    ["pointerdown", "mousedown"].forEach(ev =>
      b.addEventListener(ev, e => e.preventDefault()));          // keep the input focused
    b.onclick = () => {
      addToCurrent(s.text);
      itemInput.value = "";
      suggestions.hidden = true;
      itemInput.focus();
    };
    suggestions.appendChild(b);
  });
  suggestions.hidden = matches.length === 0;
}

itemInput.addEventListener("input", updateSuggestions);
itemInput.addEventListener("focus", updateSuggestions);
// Hide after a short delay so a tap on a suggestion is not lost to the blur
itemInput.addEventListener("blur", () => {
  setTimeout(() => { if(document.activeElement !== itemInput) suggestions.hidden = true; }, 200);
});

function renderSaved(){
  const list = appData.currentList;
  const items = appData.lists[list];
  savedSub.textContent = "for " + list;
  savedList.innerHTML = "";
  if(defaultsOk === false){
    const warn = document.createElement("li");
    warn.className = "saved-warn";
    warn.textContent = "defaults.json could not be loaded: " + defaultsErr +
      ". It must be named exactly defaults.json and sit in the same folder as index.html.";
    savedList.appendChild(warn);
  }
  const all = savedFor(list);
  if(!all.length){
    const p = document.createElement("li");
    p.className = "saved-empty";
    p.textContent = "Nothing saved yet. Add an item above, or tap ☆ on any list item.";
    savedList.appendChild(p);
    return;
  }
  all.forEach(s => {
    const li = document.createElement("li");
    const onList = items.some(i => !i.done && norm(i.text) === norm(s.text));
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "saved-pick";
    pick.disabled = onList;
    const name = document.createElement("span");
    name.textContent = s.text;
    const tag = document.createElement("span");
    tag.className = "saved-tag";
    tag.textContent = onList ? "On list" : "Add";
    pick.append(name, tag);
    pick.onclick = () => { addToCurrent(s.text); renderSaved(); };
    li.appendChild(pick);
    if(!s.builtin){
      const rm = iconBtn("cancel", "Remove " + s.text + " from saved items", "✕");
      rm.onclick = () => {
        const arr = appData.saved[list] || [];
        const i = arr.findIndex(t => norm(t) === norm(s.text));
        if(i > -1) arr.splice(i, 1);
        saveData(); renderSaved(); render();
      };
      li.appendChild(rm);
    }
    savedList.appendChild(li);
  });
}

function addSavedFromInput(){
  const value = savedInput.value.trim();
  if(!value) return;
  const list = appData.currentList;
  if(!savedFor(list).some(s => norm(s.text) === norm(value))){
    (appData.saved[list] = appData.saved[list] || []).push(value);
    saveData();
    render();
  }
  savedInput.value = "";
  renderSaved();
  savedInput.focus();
}

savedBtn.addEventListener("click", () => {
  renderSaved();
  savedDialog.showModal();
});
savedAddBtn.addEventListener("click", addSavedFromInput);
savedInput.addEventListener("keydown", e => {
  if(e.key === "Enter"){ e.preventDefault(); addSavedFromInput(); }
});

// =================================
// BACKUP (export / import)
// =================================
function downloadJson(name, obj){
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

exportBtn.addEventListener("click", () => {
  downloadJson("buykart-backup.json", { app: "BuyKart", version: 1, data: appData });
  backupMsg.textContent = "Backup saved to your downloads.";
});

// Same format as defaults.json: replace that file to make saved items permanent
exportSavedBtn.addEventListener("click", () => {
  const names = new Set([
    ...Object.keys(defaults), ...Object.keys(appData.lists), ...Object.keys(appData.saved)
  ]);
  const out = {};
  names.forEach(n => {
    const items = savedFor(n).map(s => s.text);
    if(items.length) out[n] = items;
  });
  downloadJson("defaults.json", out);
  backupMsg.textContent = "Saved. Replace defaults.json in your app files with this one.";
});

importBtn.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", async () => {
  const file = importFile.files[0];
  importFile.value = "";
  if(!file) return;
  try{
    const parsed = JSON.parse(await file.text());
    const d = parsed.data || parsed;
    if(!d || typeof d.lists !== "object") throw new Error("bad file");
    Object.entries(d.lists).forEach(([name, items]) => {
      if(!Array.isArray(items)) return;
      const key = Object.keys(appData.lists).find(k => norm(k) === norm(name)) || name;
      const cur = appData.lists[key] = appData.lists[key] || [];
      items.forEach(it => {
        if(it && typeof it.text === "string" && !cur.some(c => norm(c.text) === norm(it.text))){
          cur.push({ id: newId(), text: it.text, done: !!it.done });
        }
      });
    });
    Object.entries(d.saved || {}).forEach(([name, arr]) => {
      if(!Array.isArray(arr)) return;
      const cur = appData.saved[name] = appData.saved[name] || [];
      arr.forEach(t => {
        if(typeof t === "string" && t.trim() && !cur.some(c => norm(c) === norm(t))) cur.push(t.trim());
      });
    });
    saveData();
    render();
    backupMsg.textContent = "Backup imported and merged with your current data.";
  }catch(e){
    backupMsg.textContent = "That file is not a valid BuyKart backup.";
  }
});

// =================================
// CLEAR LIST (saved items are kept)
// =================================
clearBtn.addEventListener("click", () => {
  const list = appData.currentList;
  const items = appData.lists[list];
  const done = items.filter(i => i.done).length;
  const active = items.length - done;
  clearText.textContent =
    "This removes all " + items.length + (items.length === 1 ? " item" : " items") +
    " from \"" + list + "\" (" + active + " active, " + done + " completed). " +
    "Your saved items are kept.";
  clearDialog.showModal();
});
clearCancel.addEventListener("click", () => clearDialog.close());
clearConfirm.addEventListener("click", () => {
  appData.lists[appData.currentList] = [];
  editingId = null;
  saveData();
  clearDialog.close();
  render();
});

// =================================
// EVENTS
// =================================
addBtn.addEventListener("click", addItem);
itemInput.addEventListener("keydown", e => { if(e.key === "Enter") addItem(); });

// =================================
// STARTUP
// =================================
if("serviceWorker" in navigator){
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  });
}

// Ask the browser to protect saved data from automatic clean-up
if(navigator.storage && navigator.storage.persist){ navigator.storage.persist().catch(() => {}); }

loadTheme();
applyFontSize();
// Draw once defaults.json is read (or after 1.5 s), so the dropdown is right on first launch
Promise.race([defaultsReady, new Promise(r => setTimeout(r, 1500))]).then(render);