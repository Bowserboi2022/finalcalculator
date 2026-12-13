const LETTERS = ["A", "B", "C", "D", "F"];
const PLUS_MINUS = ["Any", "+", "Flat", "-"]; // "Any" is the lowest percent for the letter, the same as "-"
const CLASS_TYPES = ["Normal", "Honors", "AP", "Other"];

const DEFAULTS = {
  min: { A: 89.5, B: 79.5, C: 69.5, D: 59.5, F: 0 },
  // Where a minus turns into a flat letter, and a flat letter into a plus. F has neither.
  flat: { A: 93, B: 83, C: 73, D: 63 },
  plus: { A: 97, B: 87, C: 77, D: 67 },
  points: { A: 4, B: 3, C: 2, D: 1, F: 0 },
  // Shown as multipliers: Normal = 1. A class gets (weight - 1) added to its grade point.
  weights: { Honors: 1.75, AP: 2, Other: 1.5 },
};

const STORAGE_KEY = "gradeCalc.settings.v3";
const OLD_STORAGE_KEY = "gradeCalc.settings.v1"; // stored weights as bonuses (0.75 etc.)
const PREVIOUS_STORAGE_KEY = "gradeCalc.settings.v2";
const CLASSES_KEY = "gradeCalc.classes.v2";
const OLD_CLASSES_KEY = "gradeCalc.classes.v1"; // always held 8 rows
const ROW_FIELDS = ["name", "grade", "wanted", "plusMinus", "weight", "realFinal", "type"];
const SAVED_INPUT_IDS = [
  ...LETTERS.flatMap((l) => [`min-${l}`, `pts-${l}`]),
  ...Object.keys(DEFAULTS.flat).flatMap((l) => [`flat-${l}`, `plus-${l}`]),
  "w-Honors",
  "w-AP",
  "w-Other",
  "usePlusMinus",
  "curUnweighted",
  "curWeighted",
  "curSemesterCount",
];

const $ = (id) => document.getElementById(id);
const tbody = $("rows");

// ---------- Class rows ----------

const START_ROWS = 4;
const FIELD_LABELS = {
  name: "name",
  grade: "grade",
  wanted: "wanted grade",
  plusMinus: "wanted plus or minus",
  weight: "final weight",
  realFinal: "real final semester grade",
  type: "class type",
};
const EMPTY_ROW = { name: "", grade: "", wanted: "A", plusMinus: "Any", weight: "", realFinal: "", type: "Normal" };

function createRow() {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="col-drag">
      <button type="button" class="drag-handle" title="Drag to reorder (or use arrow keys)">
        <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><g fill="currentColor"><circle cx="2.5" cy="3" r="1.5"/><circle cx="7.5" cy="3" r="1.5"/><circle cx="2.5" cy="8" r="1.5"/><circle cx="7.5" cy="8" r="1.5"/><circle cx="2.5" cy="13" r="1.5"/><circle cx="7.5" cy="13" r="1.5"/></g></svg>
      </button>
    </td>
    <td><input type="text" class="name" /></td>
    <td><input type="number" inputmode="decimal" step="0.01" class="grade" /></td>
    <td>
      <select class="wanted">
        ${LETTERS.map((l) => `<option value="${l}">${l}</option>`).join("")}
      </select>
    </td>
    <td class="col-plus-minus">
      <select class="plusMinus">
        ${PLUS_MINUS.map((p) => `<option value="${p}">${p}</option>`).join("")}
      </select>
    </td>
    <td><input type="number" inputmode="decimal" step="0.01" class="weight" /></td>
    <td class="required empty">—</td>
    <td><input type="number" inputmode="decimal" step="0.01" class="realFinal" /></td>
    <td>
      <select class="type">
        ${CLASS_TYPES.map((t) => `<option value="${t}">${t}</option>`).join("")}
      </select>
    </td>
    <td class="col-remove">
      <button type="button" class="remove-btn" title="Remove class">&times;</button>
    </td>
  `;
  return tr;
}

function readRow(tr) {
  const row = {};
  for (const f of ROW_FIELDS) row[f] = tr.querySelector(`.${f}`).value;
  return row;
}

function fillRow(tr, row) {
  for (const f of ROW_FIELDS) {
    const el = tr.querySelector(`.${f}`);
    const val = row[f];
    if (typeof val !== "string") continue;
    // Only pick dropdown values that still exist
    if (el.tagName === "SELECT" && ![...el.options].some((o) => o.value === val)) continue;
    el.value = val;
  }
}

function isRowEmpty(row) {
  return ROW_FIELDS.every((f) => (row[f] ?? EMPTY_ROW[f]) === EMPTY_ROW[f]);
}

function addRow(row) {
  const tr = createRow();
  tbody.appendChild(tr);
  if (row) fillRow(tr, row);
  return tr;
}

// Keep placeholders and screen-reader labels numbered 1..n
function renumberRows() {
  const rows = tbody.querySelectorAll("tr");
  rows.forEach((tr, i) => {
    const n = i + 1;
    tr.querySelector(".name").placeholder = `Class ${n}`;
    for (const f of ROW_FIELDS) {
      tr.querySelector(`.${f}`).setAttribute("aria-label", `Class ${n} ${FIELD_LABELS[f]}`);
    }
    const btn = tr.querySelector(".remove-btn");
    btn.setAttribute("aria-label", `Remove class ${n}`);
    btn.disabled = rows.length === 1; // always keep at least one row
    tr.querySelector(".drag-handle").setAttribute(
      "aria-label",
      `Move class ${n} (position ${n} of ${rows.length}). Use up and down arrow keys.`
    );
  });
}

// ---------- Reordering rows ----------

let drag = null; // { tr, handle, pointerId, startIndex }

const rowIndex = (tr) => [...tbody.children].indexOf(tr);

function finishReorder(tr, startIndex) {
  if (rowIndex(tr) === startIndex) return;
  renumberRows();
  saveClasses();
  calculate();
}

const midY = (el) => {
  const rect = el.getBoundingClientRect();
  return rect.top + rect.height / 2;
};

// Move rows past the dragged one until it sits under the pointer.
// The neighbours move, not the dragged row, so the browser keeps tracking the pointer.
function moveDraggedRowTo(clientY) {
  const tr = drag.tr;
  let next;
  while ((next = tr.nextElementSibling) && clientY > midY(next)) {
    tbody.insertBefore(next, tr);
  }
  let prev;
  while ((prev = tr.previousElementSibling) && clientY < midY(prev)) {
    tbody.insertBefore(prev, tr.nextElementSibling);
  }
}

function endDrag() {
  if (!drag) return;
  const { tr, startIndex } = drag;
  tr.classList.remove("dragging");
  document.body.classList.remove("is-dragging");
  drag = null;
  finishReorder(tr, startIndex);
}

tbody.addEventListener("pointerdown", (e) => {
  const handle = e.target.closest(".drag-handle");
  if (!handle || e.button !== 0 || drag) return;
  e.preventDefault();
  const tr = handle.closest("tr");
  drag = { tr, handle, pointerId: e.pointerId, startIndex: rowIndex(tr) };
  try {
    handle.setPointerCapture(e.pointerId);
  } catch {
    // Capture is optional; moves still reach the table.
  }
  handle.focus();
  tr.classList.add("dragging");
  document.body.classList.add("is-dragging");
});

tbody.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  moveDraggedRowTo(e.clientY);
  // Scroll the page when dragging near the top or bottom edge
  const edge = 48;
  if (e.clientY < edge) window.scrollBy(0, -12);
  else if (e.clientY > window.innerHeight - edge) window.scrollBy(0, 12);
});

tbody.addEventListener("pointerup", (e) => {
  if (drag && e.pointerId === drag.pointerId) endDrag();
});
tbody.addEventListener("pointercancel", (e) => {
  if (drag && e.pointerId === drag.pointerId) endDrag();
});
tbody.addEventListener("lostpointercapture", (e) => {
  if (drag && e.pointerId === drag.pointerId) endDrag();
});

// Keyboard: focus the handle, then arrow up/down
tbody.addEventListener("keydown", (e) => {
  const handle = e.target.closest(".drag-handle");
  if (!handle || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const tr = handle.closest("tr");
  const start = rowIndex(tr);
  // Move the neighbour rather than this row, so focus stays on the handle
  if (e.key === "ArrowUp" && tr.previousElementSibling) {
    tbody.insertBefore(tr.previousElementSibling, tr.nextElementSibling);
  } else if (e.key === "ArrowDown" && tr.nextElementSibling) {
    tbody.insertBefore(tr.nextElementSibling, tr);
  }
  finishReorder(tr, start);
});

// ---------- Arrow keys move between cells, like a spreadsheet ----------

// True while a dropdown's list is open (older browsers don't know :open)
function isListOpen(el) {
  try {
    return el.matches("select:open");
  } catch {
    return false;
  }
}

tbody.addEventListener("keydown", (e) => {
  const cell = e.target;
  if (!cell.matches("input, select") || !e.key.startsWith("Arrow")) return;
  if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.isComposing || isListOpen(cell)) return;

  // In a class name, left and right move through the text first and leave at its ends
  if (cell.type === "text") {
    if (e.key === "ArrowLeft" && cell.selectionStart > 0) return;
    if (e.key === "ArrowRight" && cell.selectionEnd < cell.value.length) return;
  }

  // Also stops up and down from changing the number or dropdown
  e.preventDefault();
  const tr = cell.closest("tr");
  const visibleCells = (row) => [...row.querySelectorAll("input, select")].filter((el) => el.offsetParent !== null);
  const cells = visibleCells(tr);
  const col = cells.indexOf(cell);
  let next;
  if (e.key === "ArrowLeft") next = cells[col - 1];
  else if (e.key === "ArrowRight") next = cells[col + 1];
  else {
    const row = e.key === "ArrowUp" ? tr.previousElementSibling : tr.nextElementSibling;
    next = row && visibleCells(row)[col];
  }
  if (!next) return;
  next.focus();
  if (next.tagName === "INPUT") next.select(); // so typing replaces what's there
});

// ---------- Settings ----------

function defaultValues() {
  const v = {};
  for (const l of LETTERS) {
    v[`min-${l}`] = DEFAULTS.min[l];
    v[`pts-${l}`] = DEFAULTS.points[l];
  }
  for (const l of Object.keys(DEFAULTS.flat)) {
    v[`flat-${l}`] = DEFAULTS.flat[l];
    v[`plus-${l}`] = DEFAULTS.plus[l];
  }
  for (const t of Object.keys(DEFAULTS.weights)) v[`w-${t}`] = DEFAULTS.weights[t];
  return v;
}

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;

    // Version 2 counted classes, not semesters, so migrate the GPA values
    // without carrying that incompatible class count into the semester field.
    const previous = JSON.parse(localStorage.getItem(PREVIOUS_STORAGE_KEY));
    if (previous) {
      previous.curSemesterCount = "";
      localStorage.setItem(STORAGE_KEY, JSON.stringify(previous));
      localStorage.removeItem(PREVIOUS_STORAGE_KEY);
      return previous;
    }

    // Convert settings saved by the older version (bonus 0.75 -> weight 1.75)
    const old = JSON.parse(localStorage.getItem(OLD_STORAGE_KEY));
    if (!old) return {};
    for (const t of Object.keys(DEFAULTS.weights)) {
      const n = parseFloat(old[`w-${t}`]);
      old[`w-${t}`] = Number.isFinite(n) ? String(+(n + 1).toFixed(4)) : "";
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(old));
    localStorage.removeItem(OLD_STORAGE_KEY);
    return old;
  } catch {
    return {};
  }
}

function save() {
  const data = {};
  for (const id of SAVED_INPUT_IDS) data[id] = $(id).type === "checkbox" ? $(id).checked : $(id).value;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage unavailable (e.g. private mode): settings just won't persist.
  }
}

// ---------- Saved classes ----------

function saveClasses() {
  const rows = [...tbody.querySelectorAll("tr")].map(readRow);
  try {
    localStorage.setItem(CLASSES_KEY, JSON.stringify(rows));
  } catch {
    // Storage unavailable: classes just won't persist.
  }
}

function loadClasses() {
  let rows = [];
  let fromOldVersion = false;
  try {
    let saved = JSON.parse(localStorage.getItem(CLASSES_KEY));
    if (!Array.isArray(saved)) {
      saved = JSON.parse(localStorage.getItem(OLD_CLASSES_KEY));
      fromOldVersion = Array.isArray(saved);
    }
    if (Array.isArray(saved)) rows = saved.filter((r) => r && typeof r === "object");
  } catch {
    // Ignore unreadable saved data.
  }
  if (fromOldVersion) {
    // The old version always saved 8 rows: drop the blank ones at the end
    while (rows.length && isRowEmpty(rows[rows.length - 1])) rows.pop();
  }

  if (rows.length) rows.forEach((row) => addRow(row));
  else for (let i = 0; i < START_ROWS; i++) addRow();
  renumberRows();

  if (fromOldVersion) {
    saveClasses();
    try {
      localStorage.removeItem(OLD_CLASSES_KEY);
    } catch {
      // Nothing to remove.
    }
  }
}

function fillInputs(values) {
  for (const [id, val] of Object.entries(values)) {
    if (!$(id) || val === undefined || val === null) continue;
    if ($(id).type === "checkbox") $(id).checked = val === true;
    else $(id).value = val;
  }
}

// Read a number from an input; fall back when blank or invalid.
function num(id, fallback) {
  const n = parseFloat($(id).value);
  return Number.isFinite(n) ? n : fallback;
}

function readConfig() {
  const min = {};
  const points = {};
  const flat = {};
  const plus = {};
  const usePlusMinus = $("usePlusMinus").checked;
  for (const l of LETTERS) {
    min[l] = num(`min-${l}`, DEFAULTS.min[l]);
    points[l] = num(`pts-${l}`, DEFAULTS.points[l]);
  }
  for (const l of Object.keys(DEFAULTS.flat)) {
    flat[l] = num(`flat-${l}`, DEFAULTS.flat[l]);
    plus[l] = num(`plus-${l}`, DEFAULTS.plus[l]);
  }
  const weights = { Normal: 1 };
  for (const t of Object.keys(DEFAULTS.weights)) weights[t] = num(`w-${t}`, DEFAULTS.weights[t]);
  return { min, flat, plus, usePlusMinus, points, weights };
}

// ---------- Calculation ----------

function getUnweightedPoints(pct, cfg) {
  // Highest cutoff first, so the scale works even if entered out of order.
  const ordered = [...LETTERS].sort((a, b) => cfg.min[b] - cfg.min[a]);
  for (const letter of ordered) {
    if (pct >= cfg.min[letter]) return cfg.points[letter];
  }
  return 0;
}

// The lowest percent that earns the wanted grade, such as 97 for an A+
function wantedCutoff(letter, plusMinus, cfg) {
  if (!cfg.usePlusMinus) return cfg.min[letter];
  if (plusMinus === "+") return cfg.plus[letter] ?? cfg.min[letter];
  if (plusMinus === "Flat") return cfg.flat[letter] ?? cfg.min[letter];
  return cfg.min[letter];
}

const fmt = (n) => n.toFixed(2);

function combine(priorGpa, priorSemesterCount, semesterGpa) {
  const hasPrior = Number.isFinite(priorGpa) && priorSemesterCount > 0 && Number.isFinite(semesterGpa);
  if (hasPrior) {
    return fmt(((priorGpa * priorSemesterCount) + semesterGpa) / (priorSemesterCount + 1));
  }
  return Number.isFinite(semesterGpa) ? fmt(semesterGpa) : "—";
}

function calculate() {
  const cfg = readConfig();
  // Hides the +/- column and its settings while they're turned off
  document.body.classList.toggle("no-plus-minus", !cfg.usePlusMinus);
  let totalUnweighted = 0;
  let totalWeighted = 0;
  let count = 0;
  let anyGrades = false;
  let anyClasses = false;

  for (const tr of tbody.querySelectorAll("tr")) {
    const row = readRow(tr);
    if (row.grade !== "" || row.realFinal !== "") anyGrades = true;
    if (!isRowEmpty(row)) anyClasses = true;

    const gradeVal = tr.querySelector(".grade").value;
    const weightVal = tr.querySelector(".weight").value;
    const realFinalVal = tr.querySelector(".realFinal").value;
    const type = tr.querySelector(".type").value;

    const reqCell = tr.querySelector(".required");

    // Score needed on the final to finish with the wanted grade
    const g = parseFloat(gradeVal);
    const w = parseFloat(weightVal) / 100;
    if (Number.isFinite(g) && Number.isFinite(w) && w > 0) {
      const req = (wantedCutoff(row.wanted, row.plusMinus, cfg) - g * (1 - w)) / w;
      reqCell.textContent = fmt(req) + "%";
      reqCell.classList.remove("empty");
    } else {
      reqCell.textContent = "—";
      reqCell.classList.add("empty");
    }

    // GPA uses Real Final Semester Grade if entered, otherwise Grade.
    // Per-class scores aren't shown; they're kept on the row for reference.
    const active = parseFloat(realFinalVal !== "" ? realFinalVal : gradeVal);
    if (Number.isFinite(active)) {
      const unw = getUnweightedPoints(active, cfg);
      // No class-type bonus on a class worth 0 grade points (an F)
      const bonus = (cfg.weights[type] ?? 1) - 1;
      const wgt = unw > 0 ? unw + bonus : unw;
      tr.dataset.unweighted = fmt(unw);
      tr.dataset.weighted = fmt(wgt);
      totalUnweighted += unw;
      totalWeighted += wgt;
      count++;
    } else {
      delete tr.dataset.unweighted;
      delete tr.dataset.weighted;
    }
  }

  // Gray out the clear buttons when there's nothing for them to clear
  $("clearGrades").disabled = !anyGrades;
  $("clearAll").disabled = !anyClasses;

  $("semUnweighted").textContent = count ? fmt(totalUnweighted / count) : "—";
  $("semWeighted").textContent = count ? fmt(totalWeighted / count) : "—";

  const priorSemesterCount = Math.max(0, Math.floor(num("curSemesterCount", 0)));
  const semesterUnweighted = count ? totalUnweighted / count : NaN;
  const semesterWeighted = count ? totalWeighted / count : NaN;
  $("newUnweighted").textContent = combine(
    parseFloat($("curUnweighted").value), priorSemesterCount, semesterUnweighted
  );
  $("newWeighted").textContent = combine(
    parseFloat($("curWeighted").value), priorSemesterCount, semesterWeighted
  );
}

// ---------- Wire up ----------

fillInputs(defaultValues());
fillInputs(loadSaved());
loadClasses();

document.addEventListener("input", (e) => {
  if (SAVED_INPUT_IDS.includes(e.target.id)) save();
  if (tbody.contains(e.target)) saveClasses();
  calculate();
});

$("addClass").addEventListener("click", () => {
  const tr = addRow();
  renumberRows();
  saveClasses();
  calculate();
  tr.querySelector(".name").focus();
});

tbody.addEventListener("click", (e) => {
  const btn = e.target.closest(".remove-btn");
  if (!btn || btn.disabled) return;
  const tr = btn.closest("tr");
  const row = readRow(tr);
  if (!isRowEmpty(row)) {
    const label = row.name.trim() || tr.querySelector(".name").placeholder;
    if (!confirm(`Remove ${label}?`)) return;
  }
  tr.remove();
  renumberRows();
  saveClasses();
  calculate();
  $("addClass").focus();
});

// Clears both grade columns but keeps names, wanted grades, weights and types
$("clearGrades").addEventListener("click", () => {
  const graded = [...tbody.querySelectorAll("tr")].filter((tr) => {
    const row = readRow(tr);
    return row.grade !== "" || row.realFinal !== "";
  });
  if (!graded.length) {
    showStatus("No grades to clear.");
    return;
  }
  const n = graded.length;
  if (!confirm(`Clear the grades for ${n} ${n === 1 ? "class" : "classes"}?\n\nClass names, wanted grades, final weights and class types will stay.`)) return;
  for (const tr of graded) fillRow(tr, { grade: "", realFinal: "" });
  saveClasses();
  calculate();
  showStatus("Grades cleared.");
});

// Removes every class and starts over with blank rows; GPA info and settings stay
$("clearAll").addEventListener("click", () => {
  const n = [...tbody.querySelectorAll("tr")].filter((tr) => !isRowEmpty(readRow(tr))).length;
  if (!n) {
    showStatus("No classes to clear.");
    return;
  }
  if (!confirm(`Remove ${n === 1 ? "your class" : `all ${n} classes`} and everything entered for ${n === 1 ? "it" : "them"}?\n\nYour current GPA and settings will stay.`)) return;
  tbody.replaceChildren();
  for (let i = 0; i < START_ROWS; i++) addRow();
  renumberRows();
  saveClasses();
  calculate();
  showStatus("Classes cleared.");
});

$("clearData").addEventListener("click", () => {
  if (!confirm("Delete all saved classes, GPA info and settings from this device?")) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(OLD_STORAGE_KEY);
    localStorage.removeItem(PREVIOUS_STORAGE_KEY);
    localStorage.removeItem(CLASSES_KEY);
    localStorage.removeItem(OLD_CLASSES_KEY);
  } catch {
    // Nothing stored.
  }
  location.reload();
});

$("toggleSettings").addEventListener("click", () => {
  const btn = $("toggleSettings");
  const open = btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", String(open));
  $("settingsBody").hidden = !open;
  $("resetSettings").hidden = !open;
});

$("toggleGpa").addEventListener("click", () => {
  const btn = $("toggleGpa");
  const open = btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", String(open));
  $("gpaBody").hidden = !open;
});

$("resetSettings").addEventListener("click", () => {
  fillInputs(defaultValues());
  save();
  calculate();
});

calculate();


// ---------- Export / import ----------

const EXPORT_APP = "final-score-gpa-calculator";
const EXPORT_VERSION = 2;
const NUMERIC_ROW_FIELDS = ["grade", "weight", "realFinal"];

// "" -> null, "85" -> 85, so the file holds real numbers
function toNumberOrNull(str) {
  const n = parseFloat(str);
  return Number.isFinite(n) ? n : null;
}

// Accept numbers or numeric strings; anything else becomes blank
function toInputValue(v) {
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return v.trim();
  return "";
}

function buildExport() {
  const gradingScale = {};
  for (const l of LETTERS) {
    gradingScale[l] = {
      minimumPercent: toNumberOrNull($(`min-${l}`).value),
      gradePoint: toNumberOrNull($(`pts-${l}`).value),
    };
    if (l in DEFAULTS.flat) {
      gradingScale[l].flatPercent = toNumberOrNull($(`flat-${l}`).value);
      gradingScale[l].plusPercent = toNumberOrNull($(`plus-${l}`).value);
    }
  }
  const classTypeWeights = {};
  for (const t of Object.keys(DEFAULTS.weights)) {
    classTypeWeights[t] = toNumberOrNull($(`w-${t}`).value);
  }
  const classes = [...tbody.querySelectorAll("tr")].map((tr) => {
    const row = readRow(tr);
    return {
      name: row.name,
      grade: toNumberOrNull(row.grade),
      wantedGrade: row.wanted,
      wantedPlusMinus: row.plusMinus,
      finalWeight: toNumberOrNull(row.weight),
      realFinalGrade: toNumberOrNull(row.realFinal),
      classType: row.type,
    };
  });
  return {
    app: EXPORT_APP,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    settings: { usePlusMinus: $("usePlusMinus").checked, gradingScale, classTypeWeights },
    currentGpa: {
      unweighted: toNumberOrNull($("curUnweighted").value),
      weighted: toNumberOrNull($("curWeighted").value),
      semestersCounted: toNumberOrNull($("curSemesterCount").value),
    },
    classes,
  };
}

function exportData() {
  const json = JSON.stringify(buildExport(), null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const a = document.createElement("a");
  a.href = url;
  a.download = `grades-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus("Exported.");
}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// Turn a parsed file into input values; throws if it isn't one of our exports
function parseImport(data) {
  if (!isObject(data) || data.app !== EXPORT_APP) {
    throw new Error("This file isn't a Final Score & GPA Calculator export.");
  }
  if (typeof data.version !== "number" || data.version > EXPORT_VERSION) {
    throw new Error("This file was made by a newer version of the calculator.");
  }

  // Settings: anything missing falls back to the default
  const values = defaultValues();
  const settings = isObject(data.settings) ? data.settings : {};
  const scale = isObject(settings.gradingScale) ? settings.gradingScale : {};
  for (const l of LETTERS) {
    const entry = isObject(scale[l]) ? scale[l] : {};
    const min = toInputValue(entry.minimumPercent);
    const pts = toInputValue(entry.gradePoint);
    if (min !== "") values[`min-${l}`] = min;
    if (pts !== "") values[`pts-${l}`] = pts;
    if (l in DEFAULTS.flat) {
      const flat = toInputValue(entry.flatPercent);
      const plus = toInputValue(entry.plusPercent);
      if (flat !== "") values[`flat-${l}`] = flat;
      if (plus !== "") values[`plus-${l}`] = plus;
    }
  }
  values.usePlusMinus = settings.usePlusMinus === true;
  const weights = isObject(settings.classTypeWeights) ? settings.classTypeWeights : {};
  for (const t of Object.keys(DEFAULTS.weights)) {
    const w = toInputValue(weights[t]);
    if (w !== "") values[`w-${t}`] = w;
  }

  const gpa = isObject(data.currentGpa) ? data.currentGpa : {};
  values.curUnweighted = toInputValue(gpa.unweighted);
  values.curWeighted = toInputValue(gpa.weighted);
  values.curSemesterCount = toInputValue(gpa.semestersCounted);

  const rows = (Array.isArray(data.classes) ? data.classes : []).filter(isObject).map((c) => ({
    name: typeof c.name === "string" ? c.name.slice(0, 200) : "",
    grade: toInputValue(c.grade),
    wanted: LETTERS.includes(c.wantedGrade) ? c.wantedGrade : "A",
    plusMinus: PLUS_MINUS.includes(c.wantedPlusMinus) ? c.wantedPlusMinus : "Any",
    weight: toInputValue(c.finalWeight),
    realFinal: toInputValue(c.realFinalGrade),
    type: CLASS_TYPES.includes(c.classType) ? c.classType : "Normal",
  }));

  return { values, rows };
}

function applyImport({ values, rows }) {
  fillInputs(values);
  tbody.replaceChildren();
  if (rows.length) rows.forEach((row) => addRow(row));
  else for (let i = 0; i < START_ROWS; i++) addRow();
  renumberRows();
  save();
  saveClasses();
  calculate();
}

async function importFile(file) {
  let parsed;
  try {
    if (file.size > 1024 * 1024) throw new Error("That file is too large to be an export.");
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error("That file isn't valid JSON.");
    }
    parsed = parseImport(data);
  } catch (err) {
    alert(`Couldn't import "${file.name}".\n\n${err.message}`);
    return;
  }

  const n = parsed.rows.length;
  const ok = confirm(
    `Import "${file.name}"?\n\nThis replaces your current classes, current GPA and settings ` +
      `with the ones in the file (${n} ${n === 1 ? "class" : "classes"}).`
  );
  if (!ok) return;

  applyImport(parsed);
  showStatus(`Imported ${n} ${n === 1 ? "class" : "classes"}.`);
}

let statusTimer;
function showStatus(msg) {
  const el = $("fileStatus");
  el.textContent = msg;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => (el.textContent = ""), 4000);
}

$("exportBtn").addEventListener("click", exportData);
$("helpBtn").addEventListener("click", () => {
  const dialog = $("helpDialog");
  // Start fresh each time: only "How to use" (the first section) open
  dialog.querySelectorAll("details").forEach((section, i) => {
    section.open = i === 0;
  });
  dialog.showModal();
  dialog.scrollTop = 0;
});
$("closeHelp").addEventListener("click", () => $("helpDialog").close());
// Clicking the dimmed backdrop (the dialog element itself, outside its content) closes help
$("helpDialog").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close();
});
// Keep the default weights listed in help in step with DEFAULTS
document.querySelectorAll("[data-default-weight]").forEach((el) => {
  el.textContent = DEFAULTS.weights[el.dataset.defaultWeight];
});
$("importBtn").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // let the same file be picked again later
  if (file) importFile(file);
});

// ---------- Paste from PowerSchool or Schoology ----------

const guessClassType = (name) =>
  /\bAP\b/.test(name) ? "AP" : /\b(honors|hon|hnrs)\b/i.test(name) ? "Honors" : "Normal";

// Reads the text copied from PowerSchool's "Grades and Attendance" page.
// Each class starts with its period, like "3(A)" or "6-7(A)", then tab-separated attendance
// and the course name. Teacher and room follow, then a letter grade with its percent below it.
// Returns [{ name, grade, type }], with grade "" when none is posted.
function parsePowerSchool(text) {
  const blocks = [];
  for (const line of text.replace(/ /g, " ").split(/\r\n|\r|\n/)) {
    if (/^\s*[\w,-]+\([^()\t]*\)\s*\t/.test(line)) blocks.push([line]);
    else if (/^\s*Attendance Totals/i.test(line)) break;
    else if (blocks.length) blocks[blocks.length - 1].push(line);
  }

  // The same class is often listed once per semester, so keep one entry for each name
  const found = new Map();
  for (const [first, ...rest] of blocks) {
    const course = first.split("\t").map((c) => c.trim()).filter(Boolean).pop();
    const name = course
      .replace(/\s+Email\s.*$/, "")
      .replace(/^Lunch_/i, "") // "Lunch_AP Physics" is a class that shares a period with lunch
      .slice(0, 200);
    if (!/[A-Za-z]{2}/.test(name)) continue;

    // With several terms posted, the last one is the most recent
    const grades = [...rest.join("\n").matchAll(/(?:^|[\n\t]) *[A-F][+-]? *\n *(\d{1,3}(?:\.\d+)?)%?(?=\s|$)/g)];
    const grade = grades.length ? grades[grades.length - 1][1] : "";
    const type = guessClassType(name);

    const key = name.toLowerCase();
    if (grade !== "" || !found.has(key)) found.set(key, { name, grade, type });
  }
  return [...found.values()];
}

// Reads the text copied from Schoology's printable grade report. Each class looks like:
//   Course name : Section        (the line before "Grades")
//   Grades
//   Semester 1 (80%)             a category and its weight
//   B+ (87%)                     its grade, or "-" if there isn't one yet
//   Semester 1 Final (20%)
//   -
//   Course Grade
//   B+ (87%)
// Returns [{ name, grade, type, weight }], with weight "" when it isn't clear what the final is worth.
function parseSchoology(text) {
  const lines = text.replace(/\u00a0/g, " ").split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);
  const VALUE = /^(?:-|[A-F][+-]?|(?:[A-F][+-]? *\( *)?(\d{1,3}(?:\.\d+)?) *%(?: *\))?)$/; // "-", "A", "95%" or "A (95%)"
  const CATEGORY = /^(.*?) *\((\d{1,3}(?:\.\d+)?)%\)$/; // "Semester 1 Final (20%)"; the name can be missing
  const starts = lines.flatMap((l, i) => (i > 0 && l === "Grades" ? [i] : []));

  const found = new Map();
  starts.forEach((start, n) => {
    const name = lines[start - 1].split(" : ")[0].trim().slice(0, 200);
    if (!/[A-Za-z]{2}/.test(name)) return;
    const body = lines.slice(start + 1, n + 1 < starts.length ? starts[n + 1] - 1 : lines.length);

    let grade = "";
    const categories = [];
    for (let i = 0; i < body.length; i++) {
      const isCourseGrade = /^Course Grade\b/i.test(body[i]);
      const category = !isCourseGrade && !VALUE.test(body[i]) && body[i].match(CATEGORY);
      if (!isCourseGrade && !category) continue;
      const value = body[i + 1]?.match(VALUE);
      if (value) i++;
      if (isCourseGrade) grade = value?.[1] ?? "";
      else categories.push({ name: category[1], weight: Number(category[2]), graded: Boolean(value) && value[0] !== "-" });
    }

    // Only trust the weight when one final is all that's left and everything adds up to 100%
    const left = categories.filter((c) => !c.graded && c.weight > 0);
    const total = categories.reduce((sum, c) => sum + c.weight, 0);
    const isFinal = left.length === 1 && (left[0].name === "" || /final|exam/i.test(left[0].name));
    const weight = isFinal && left[0].weight < 100 && Math.abs(total - 100) < 0.1 ? String(left[0].weight) : "";

    const key = name.toLowerCase();
    if (grade !== "" || !found.has(key)) found.set(key, { name, grade, type: guessClassType(name), weight });
  });
  return [...found.values()];
}

const PASTE_PARSERS = { powerschool: parsePowerSchool, schoology: parseSchoology };

const nameWords = (name) => name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// "Bio" counts as short for "Biology", but "Art" isn't short for "Arts"
const isSameWord = (a, b) => {
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short === long || (short.length >= 3 && long.length >= short.length + 3 && long.startsWith(short));
};

// True if every word of the shorter name is in the longer one, like "AP Bio" and "AP Biology - Lab"
function isSimilarName(a, b) {
  const [short, long] = [nameWords(a), nameWords(b)].sort((x, y) => x.length - y.length);
  return short.length > 0 && short.every((word) => long.some((other) => isSameWord(word, other)));
}

// Finds the table row each pasted class belongs to. Exact names go first, then similar
// names, but only when there's a single possible match. Returns a Map of class -> row.
function matchRows(classes) {
  const matches = new Map();
  const named = [...tbody.querySelectorAll("tr")].filter((tr) => readRow(tr).name.trim() !== "");
  const sameName = (c, tr) => nameWords(c.name).join(" ") === nameWords(readRow(tr).name).join(" ");
  for (const c of classes) {
    const tr = named.findLast((row) => sameName(c, row) && ![...matches.values()].includes(row));
    if (tr) matches.set(c, tr);
  }
  const rowsLeft = named.filter((tr) => ![...matches.values()].includes(tr));
  const classesLeft = classes.filter((c) => !matches.has(c));
  const similar = (c, tr) => isSimilarName(c.name, readRow(tr).name);
  for (const c of classesLeft) {
    const rows = rowsLeft.filter((tr) => similar(c, tr));
    if (rows.length === 1 && classesLeft.filter((other) => similar(other, rows[0])).length === 1) matches.set(c, rows[0]);
  }
  return matches;
}

// Update the classes that have a row in the table already and add the rest
function applyPastedClasses(classes) {
  const rows = [...tbody.querySelectorAll("tr")];
  for (const { row, ...c } of classes) {
    if (!row) {
      addRow({ ...EMPTY_ROW, ...c });
      continue;
    }
    const current = readRow(row);
    if (current.name.trim() === "") fillRow(row, { name: c.name, type: c.type });
    if (c.grade !== "") fillRow(row, { grade: c.grade });
    // Don't replace a weight that was typed in by hand
    if (c.weight && current.weight === "") fillRow(row, { weight: c.weight });
  }
  for (const tr of rows) if (isRowEmpty(readRow(tr))) tr.remove();
  renumberRows();
  saveClasses();
  calculate();
}

let pastedClasses = [];
let pasteRows = new Map(); // pasted class -> the table row it updates, if any
let typedValues = new Map(); // pasted class -> grade or final weight typed in step 2

const pasteSource = () => document.querySelector('input[name="pasteSource"]:checked').value;

function setPasteSource(source) {
  document.querySelector(`input[name="pasteSource"][value="${source}"]`).checked = true;
  document.querySelectorAll("#pasteDialog [data-source]").forEach((el) => {
    el.hidden = el.dataset.source !== source;
  });
}

function resetPaste() {
  pastedClasses = [];
  pasteRows = new Map();
  typedValues = new Map();
  $("pasteText").value = "";
  $("pasteMessage").textContent = "";
  $("pasteList").replaceChildren();
  $("pastePreview").hidden = true;
  $("fillRows").replaceChildren();
  showFillStep(false);
}

const checkedPastedClasses = () =>
  pastedClasses.filter((_, i) => $("pasteList").querySelectorAll("input")[i].checked);

// The pasted value, or the one already in the table for that class
function knownValue(c, field) {
  const row = pasteRows.get(c);
  return c[field] || (row ? readRow(row)[field] : "");
}

// No grade yet, or (from Schoology) a final weight that wasn't clear.
// Values already in the table don't need to be asked for again.
const isMissingInfo = (c) =>
  knownValue(c, "grade") === "" || (c.weight === "" && knownValue(c, "weight") === "");

// "Next" shows when a checked class is missing info.
// Then "Add to my classes" sits just left of it, without its blue highlight.
function updatePasteButtons() {
  const checked = checkedPastedClasses();
  const needsMore = checked.some(isMissingInfo);
  $("applyPaste").disabled = checked.length === 0;
  $("applyPaste").classList.toggle("btn-add", !needsMore);
  $("nextPaste").hidden = !needsMore;
}

// The class name, with an Honors/AP/Other tag (used by both paste tables)
function classNameCell(c) {
  const td = document.createElement("td");
  const wrap = document.createElement("div");
  wrap.className = "paste-class";
  const name = document.createElement("span");
  name.textContent = c.name;
  wrap.append(name);
  if (c.type !== "Normal") {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = c.type;
    wrap.append(tag);
  }
  td.append(wrap);
  return td;
}

// A percent, or grayed-out text when there isn't one
function valueCell(value, missingText) {
  const td = document.createElement("td");
  td.className = "num";
  if (value) td.textContent = `${value}%`;
  else {
    const span = document.createElement("span");
    span.className = "paste-missing";
    span.textContent = missingText;
    td.append(span);
  }
  return td;
}

// A dropdown for which class in the table a pasted one updates, or "Add as a new class"
function rowPicker(c, rows) {
  const select = document.createElement("select");
  select.className = "paste-target";
  select.setAttribute("aria-label", `Where to put ${c.name}`);
  select.append(new Option("Add as a new class", ""));
  for (const tr of rows) {
    const { name, weight } = readRow(tr);
    const label = name.trim() || `Class ${rowIndex(tr) + 1} (no name${weight ? `, final ${weight}%` : ""})`;
    select.append(new Option(`Update ${label}`, rowIndex(tr)));
  }
  select.value = pasteRows.has(c) ? rowIndex(pasteRows.get(c)) : "";
  return select;
}

function showPastePreview() {
  const filledRows = [...tbody.querySelectorAll("tr")].filter((tr) => !isRowEmpty(readRow(tr)));
  $("pasteList").replaceChildren(
    ...pastedClasses.map((c) => {
      const tr = document.createElement("tr");
      const check = document.createElement("td");
      check.className = "col-check";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = c.grade !== "";
      box.setAttribute("aria-label", `Add ${c.name}`);
      check.append(box);
      // PowerSchool pages never have final weights, so there's nothing to call unclear
      const weightMissing = c.weight === undefined ? "—" : "Not clear";
      const nameCell = classNameCell(c);
      if (filledRows.length) nameCell.append(rowPicker(c, filledRows));
      tr.append(check, nameCell, valueCell(c.grade, "No grade yet"), valueCell(c.weight, weightMissing));
      return tr;
    })
  );
  $("pastePreview").hidden = false;
  updatePasteButtons();
}

// Clicking anywhere on a row checks or unchecks it
$("pasteList").addEventListener("click", (e) => {
  const tr = e.target.closest("tr");
  if (!tr || e.target.closest("input, select")) return;
  const box = tr.querySelector("input");
  box.checked = !box.checked;
  box.dispatchEvent(new Event("change", { bubbles: true }));
});

$("pasteBtn").addEventListener("click", () => {
  resetPaste();
  $("pasteDialog").showModal();
  $("pasteText").focus();
});
$("pasteText").addEventListener("input", () => {
  const text = $("pasteText").value;
  let classes = PASTE_PARSERS[pasteSource()](text);
  if (!classes.length) {
    // The switch may be on the wrong site, so try the other one
    const other = Object.keys(PASTE_PARSERS).find((s) => s !== pasteSource());
    classes = PASTE_PARSERS[other](text);
    if (classes.length) setPasteSource(other);
  }
  resetPaste(); // the pasted page has personal info in it, so don't leave it in the box
  if (classes.length) {
    pastedClasses = classes;
    pasteRows = matchRows(classes);
    $("pasteMessage").textContent = `Found ${classes.length} ${classes.length === 1 ? "class" : "classes"}. Uncheck any you don't want.`;
    showPastePreview();
    // A long list can push the buttons out of view, so jump to the bottom
    $("pasteDialog").scrollTop = $("pasteDialog").scrollHeight;
  } else if (text.trim()) {
    $("pasteMessage").textContent =
      pasteSource() === "schoology"
        ? "Couldn't find any classes in that. Make sure you copied the whole grade report."
        : "Couldn't find any classes in that. Make sure you copied the whole Grades and Attendance page.";
  }
});
document.querySelectorAll('input[name="pasteSource"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    resetPaste();
    setPasteSource(radio.value);
  });
});
$("pasteList").addEventListener("change", (e) => {
  if (e.target.matches("select")) {
    const pickers = [...$("pasteList").querySelectorAll("select")];
    const c = pastedClasses[pickers.indexOf(e.target)];
    if (e.target.value === "") pasteRows.delete(c);
    else {
      // Two pasted classes can't update the same row, so the other one becomes a new class
      pickers.forEach((other, i) => {
        if (other === e.target || other.value !== e.target.value) return;
        other.value = "";
        pasteRows.delete(pastedClasses[i]);
      });
      pasteRows.set(c, tbody.children[e.target.value]);
    }
  }
  updatePasteButtons();
});
function addPastedClasses() {
  const classes = checkedPastedClasses().map((c) => ({ ...c, ...typedValues.get(c), row: pasteRows.get(c) }));
  applyPastedClasses(classes);
  $("pasteDialog").close();
  showStatus(`Added or updated ${classes.length} ${classes.length === 1 ? "class" : "classes"}.`);
}
$("applyPaste").addEventListener("click", addPastedClasses);

// ---------- Step 2: fill in what's missing ----------

let fillClasses = []; // the checked classes listed in step 2, in order

// Switches the paste window between the paste step and the fill-in step
function showFillStep(show) {
  $("pasteStep").hidden = show;
  $("fillStep").hidden = !show;
  $("pasteTitle").textContent = show ? "Fill in what’s missing" : "Paste your grades";
}

// A cell with the known value, or a box to type it in if there isn't one
function fillCell(c, index, field, label) {
  const td = document.createElement("td");
  const known = knownValue(c, field);
  if (known) {
    td.className = "num";
    td.textContent = `${known}%`;
    return td;
  }
  const input = document.createElement("input");
  input.type = "number";
  input.inputMode = "decimal";
  input.step = "0.01";
  input.dataset.index = index;
  input.dataset.field = field;
  input.value = typedValues.get(c)?.[field] ?? "";
  input.setAttribute("aria-label", `${c.name} ${label}`);
  td.append(input);
  return td;
}

$("nextPaste").addEventListener("click", () => {
  fillClasses = checkedPastedClasses().filter(isMissingInfo);
  $("fillRows").replaceChildren(
    ...fillClasses.map((c, i) => {
      const tr = document.createElement("tr");
      tr.append(classNameCell(c), fillCell(c, i, "grade", "grade"), fillCell(c, i, "weight", "final weight"));
      return tr;
    })
  );
  showFillStep(true);
  $("pasteDialog").scrollTop = 0;
  $("fillRows").querySelector("input")?.focus();
});

$("backPaste").addEventListener("click", () => {
  showFillStep(false);
  $("pasteDialog").scrollTop = $("pasteDialog").scrollHeight;
  $("nextPaste").focus();
});

// Remember what's typed, so it's still there after going Back
$("fillRows").addEventListener("input", (e) => {
  const { index, field } = e.target.dataset;
  const c = fillClasses[index];
  const typed = { ...typedValues.get(c) };
  if (e.target.value === "") delete typed[field]; // blank, or not a number
  else typed[field] = e.target.value;
  typedValues.set(c, typed);
});

$("finishPaste").addEventListener("click", addPastedClasses);
$("closePaste").addEventListener("click", () => $("pasteDialog").close());
$("pasteDialog").addEventListener("close", resetPaste);
$("pasteDialog").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close();
});
