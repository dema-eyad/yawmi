const $ = s => document.querySelector(s);
const XP_PER_TASK = 10, XP_PER_LEVEL = 50;

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
const daysLeft = d => Math.round((new Date(d + "T00:00") - new Date(today() + "T00:00")) / 86400000);

let state = JSON.parse(localStorage.getItem("yawmi") || "null") || {};
state.tasks = state.tasks || [];
state.hw = state.hw || [];
state.exams = state.exams || [];
state.habits = state.habits || [];
state.xp = state.xp || 0;
state.tasks.forEach(t => { if (!t.date) t.date = today(); });
const save = () => localStorage.setItem("yawmi", JSON.stringify(state));

/* ---------- قصاصات ---------- */
function confetti(x, y) {
  const colors = ["#b5174f", "#e8386f", "#3a0613", "#f3a3bf", "#fbd3d0"];
  for (let i = 0; i < 22; i++) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = x + "px";
    c.style.top = y + "px";
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.setProperty("--dx", (Math.random() * 280 - 140) + "px");
    c.style.setProperty("--dy", (Math.random() * 280 - 140) + "px");
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 900);
  }
}

/* ---------- المستوى ---------- */
function renderLevel(levelUp = false) {
  const level = Math.floor(state.xp / XP_PER_LEVEL) + 1;
  const inLevel = state.xp % XP_PER_LEVEL;
  $("#levelNum").textContent = level;
  $("#levelBadge").textContent = level;
  $("#xpNow").textContent = inLevel;
  $("#xpFill").style.width = (inLevel / XP_PER_LEVEL) * 100 + "%";
  if (levelUp) {
    const b = $("#levelBadge");
    b.classList.remove("pop");
    void b.offsetWidth;
    b.classList.add("pop");
  }
}

/* ---------- عنصر مهمة/واجب ---------- */
function makeItem(listName, item, chips, isLate) {
  const li = document.createElement("li");
  li.className = "task" + (item.done ? " done" : "") + (isLate ? " late" : "");

  const check = document.createElement("button");
  check.className = "check";
  check.textContent = item.done ? "✓" : "";
  check.onclick = e => toggle(listName, item.id, e);

  const body = document.createElement("div");
  body.className = "task-body";
  const title = document.createElement("span");
  title.textContent = item.text;
  body.appendChild(title);
  chips.forEach(([txt, cls]) => {
    const s = document.createElement("small");
    s.className = cls;
    s.textContent = txt;
    body.appendChild(s);
  });

  const del = document.createElement("button");
  del.className = "del";
  del.textContent = "حذف";
  del.onclick = () => {
    li.classList.add("removing");
    setTimeout(() => {
      state[listName] = state[listName].filter(x => x.id !== item.id);
      save();
      renderAll();
    }, 300);
  };

  li.append(check, body, del);
  return li;
}

/* ---------- عرض المهام ---------- */
function renderTasks() {
  const list = $("#taskList");
  list.innerHTML = "";
  const t0 = today();
  const visible = state.tasks
    .filter(t => t.date === t0 || (t.date < t0 && !t.done))
    .sort((a, b) => a.done - b.done);
  visible.forEach(t => {
    const late = t.date < t0 && !t.done;
    list.appendChild(makeItem("tasks", t, late ? [["متأخرة ⏰", "late"]] : [], late));
  });
  $("#empty").style.display = visible.length ? "none" : "block";
}

/* ---------- عرض الواجبات ---------- */
function renderHw() {
  const list = $("#hwList");
  list.innerHTML = "";
  const sorted = [...state.hw].sort((a, b) => (a.done - b.done) || a.due.localeCompare(b.due));
  sorted.forEach(h => {
    const d = daysLeft(h.due);
    const chips = [];
    if (h.subject) chips.push([h.subject, "subject"]);
    if (!h.done) {
      if (d < 0) chips.push([`متأخر ${-d} ${-d === 1 ? "يوم" : "أيام"}`, "late"]);
      else if (d === 0) chips.push(["التسليم اليوم", "soon"]);
      else if (d === 1) chips.push(["بكرا ⏳", "soon"]);
      else chips.push([`باقي ${d} أيام`, ""]);
    }
    list.appendChild(makeItem("hw", h, chips, !h.done && d < 0));
  });
  $("#hwEmpty").style.display = sorted.length ? "none" : "block";
}

function renderAll() { renderTasks(); renderHw(); renderExams(); renderHabits(); }

/* ---------- إنجاز ---------- */
function toggle(listName, id, e) {
  const item = state[listName].find(x => x.id === id);
  const oldLevel = Math.floor(state.xp / XP_PER_LEVEL);
  item.done = !item.done;
  if (item.done) {
    state.xp += XP_PER_TASK;
    confetti(e.clientX, e.clientY);
  } else {
    state.xp = Math.max(0, state.xp - XP_PER_TASK);
  }
  save();
  renderAll();
  renderLevel(Math.floor(state.xp / XP_PER_LEVEL) > oldLevel);
}

/* ---------- إضافة ---------- */
function addTask() {
  const input = $("#taskInput");
  const text = input.value.trim();
  if (!text) return;
  state.tasks.unshift({ id: Date.now(), text, done: false, date: today() });
  input.value = "";
  save();
  renderAll();
}

function addHw() {
  const text = $("#hwText").value.trim();
  const subject = $("#hwSubject").value.trim();
  const due = $("#hwDue").value;
  if (!text || !due) return;
  state.hw.unshift({ id: Date.now(), subject, text, due, done: false });
  $("#hwText").value = "";
  save();
  renderAll();
}

$("#addBtn").onclick = addTask;
$("#taskInput").addEventListener("keydown", e => { if (e.key === "Enter") addTask(); });
$("#hwAdd").onclick = addHw;

/* ---------- تبويبات ---------- */
document.querySelectorAll(".tab").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    btn.classList.add("active");
    $("#view-" + btn.dataset.view).classList.add("active");
  };
});

/* موعد افتراضي للواجب: بكرا */
const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
$("#hwDue").value = tomorrow.toLocaleDateString("en-CA");

renderAll();
renderLevel();
/* ---------- الاختبارات ---------- */
function xpChange(delta, e) {
  const oldLevel = Math.floor(state.xp / XP_PER_LEVEL);
  state.xp = Math.max(0, state.xp + delta);
  if (delta > 0 && e) confetti(e.clientX, e.clientY);
  renderLevel(Math.floor(state.xp / XP_PER_LEVEL) > oldLevel);
}

function renderExams() {
  const list = $("#exList");
  list.innerHTML = "";
  const sorted = [...state.exams].sort((a, b) => a.date.localeCompare(b.date));

  sorted.forEach(ex => {
    const d = daysLeft(ex.date);
    const left = ex.lessons - ex.done;
    const pct = Math.round((ex.done / ex.lessons) * 100);

    let big, small;
    if (d < 0) { big = "✓"; small = "انتهى"; }
    else if (d === 0) { big = "اليوم"; small = "الاختبار!"; }
    else if (d === 1) { big = "بكرا"; small = "الاختبار"; }
    else { big = d; small = "أيام"; }

    let plan;
    if (d < 0) plan = "الله يوفقك";
    else if (left <= 0) plan = "خلصت المنهج كله";
    else {
      const perDay = Math.ceil(left / Math.max(d, 1));
      plan = `اليوم: ${perDay} ${perDay === 1 ? "درس" : "دروس"}`;
    }

    const li = document.createElement("li");
    li.className = "exam" + (d >= 0 && d <= 2 ? " urgent" : "") + (d < 0 ? " past" : "");
    li.innerHTML = `
      <div class="ex-top">
        <h3 class="ex-name"></h3>
        <div class="ex-count"><b>${big}</b><small>${small}</small></div>
      </div>
      <div class="ex-plan">${plan}</div>
      <div class="ex-bar"><div class="ex-fill" style="width:${pct}%"></div></div>
      <div class="ex-prog">${ex.done} من ${ex.lessons} دروس (${pct}%)</div>
      <div class="ex-btns">
        <button class="ex-plus">+ خلصت درس</button>
        <button class="ex-minus">−</button>
        <button class="ex-del">حذف</button>
      </div>`;
    li.querySelector(".ex-name").textContent = ex.subject;

    li.querySelector(".ex-plus").onclick = e => {
      if (ex.done >= ex.lessons) return;
      ex.done++;
      save(); renderExams(); xpChange(5, e);
    };
    li.querySelector(".ex-minus").onclick = () => {
      if (ex.done <= 0) return;
      ex.done--;
      save(); renderExams(); xpChange(-5);
    };
    li.querySelector(".ex-del").onclick = () => {
      li.classList.add("removing");
      setTimeout(() => {
        state.exams = state.exams.filter(x => x.id !== ex.id);
        save(); renderExams();
      }, 300);
    };
    list.appendChild(li);
  });

  $("#exEmpty").style.display = sorted.length ? "none" : "block";
}

function addExam() {
  const subject = $("#exSubject").value.trim();
  const lessons = parseInt($("#exLessons").value, 10);
  const date = $("#exDate").value;
  if (!subject || !lessons || lessons < 1 || !date) return;
  state.exams.push({ id: Date.now(), subject, lessons, done: 0, date });
  $("#exSubject").value = "";
  $("#exLessons").value = "";
  save();
  renderExams();
}
$("#exAdd").onclick = addExam;
/* ---------- العادات ---------- */
function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toLocaleDateString("en-CA");
}

function renderHabits() {
  const list = $("#habitList");
  list.innerHTML = "";
  const t0 = today(), y0 = yesterday();

  state.habits.forEach(h => {
    const doneToday = h.last === t0;
    const streak = (h.last === t0 || h.last === y0) ? h.streak : 0;
    const isPlan = h.total > 0;
    const finished = isPlan && h.pos >= h.total;
    const pct = isPlan ? Math.round((h.pos / h.total) * 100) : 0;

    let info = "";
    if (isPlan) {
      if (finished) info = "ختمت الخطة كاملة";
      else {
        const daysToFinish = Math.ceil((h.total - h.pos) / h.per);
        info = `وصلت: ${h.pos} من ${h.total} · باقي ${daysToFinish} ${daysToFinish === 1 ? "يوم" : "أيام"}`;
      }
    } else {
      info = doneToday ? "أنجزتها اليوم" : "لسا ما أنجزتها اليوم";
    }

    const li = document.createElement("li");
    li.className = "exam" + (finished ? " finished" : "");
    li.innerHTML = `
      <div class="ex-top">
        <h3 class="ex-name"></h3>
        <div class="streak ${streak ? "" : "cold"}"><b>${streak}</b><small>يوم</small></div>
      </div>
      ${isPlan ? `<div class="ex-bar"><div class="ex-fill" style="width:${pct}%"></div></div>` : ""}
      <div class="ex-prog">${info}</div>
      <div class="ex-btns"></div>`;
    li.querySelector(".ex-name").textContent = h.name;

    const btns = li.querySelector(".ex-btns");

    if (!finished || doneToday) {
      const main = document.createElement("button");
      if (doneToday) {
        main.className = "hb-undo";
        main.textContent = "تمت (تراجع)";
        main.onclick = () => undoHabit(h);
      } else {
        main.className = "hb-do";
        main.textContent = isPlan ? `خلصت اليوم (+${h.per})` : "تمت اليوم";
        main.onclick = e => doHabit(h, e);
      }
      btns.appendChild(main);
    }

    const del = document.createElement("button");
    del.className = "ex-del";
    del.textContent = "حذف";
    del.onclick = () => {
      li.classList.add("removing");
      setTimeout(() => {
        state.habits = state.habits.filter(x => x.id !== h.id);
        save(); renderHabits();
      }, 300);
    };
    btns.appendChild(del);

    list.appendChild(li);
  });

  $("#hbEmpty").style.display = state.habits.length ? "none" : "block";
}

function doHabit(h, e) {
  if (h.last === today()) return;
  h.prev = { pos: h.pos, streak: h.streak, last: h.last };
  h.streak = h.last === yesterday() ? h.streak + 1 : 1;
  h.last = today();
  if (h.total > 0) h.pos = Math.min(h.total, h.pos + h.per);
  save();
  renderHabits();
  xpChange(10, e);
  if ((h.total > 0 && h.pos >= h.total) || h.streak % 7 === 0) {
    setTimeout(() => confetti(e.clientX, e.clientY), 250);
    setTimeout(() => confetti(window.innerWidth / 2, window.innerHeight / 3), 450);
  }
}

function undoHabit(h) {
  if (!h.prev) return;
  h.pos = h.prev.pos;
  h.streak = h.prev.streak;
  h.last = h.prev.last;
  h.prev = null;
  save();
  renderHabits();
  xpChange(-10);
}

function addHabit() {
  const name = $("#hbName").value.trim();
  if (!name) return;
  const total = parseInt($("#hbTotal").value, 10) || 0;
  const per = parseInt($("#hbPer").value, 10) || 1;
  state.habits.push({ id: Date.now(), name, total, per, pos: 0, streak: 0, last: null, prev: null });
  $("#hbName").value = "";
  $("#hbTotal").value = "";
  $("#hbPer").value = "";
  save();
  renderHabits();
}
$("#hbAdd").onclick = addHabit;
/* ---------- مراجعة آخر اليوم ---------- */
function section(title, items, warn) {
  const wrap = document.createElement("div");
  wrap.className = "rv-sec";
  const h = document.createElement("h4");
  h.textContent = title;
  const ul = document.createElement("ul");
  ul.className = "rv-list";
  items.forEach(txt => {
    const li = document.createElement("li");
    if (warn) li.className = "warn";
    li.textContent = txt;
    ul.appendChild(li);
  });
  wrap.append(h, ul);
  return wrap;
}

function openReview() {
  const t0 = today();

  // نسبة الإنجاز: مهام اليوم + العادات
  const tasks = state.tasks.filter(t => t.date === t0 || (t.date < t0 && !t.done));
  const habits = state.habits.filter(h => !(h.total > 0 && h.pos >= h.total && h.last !== t0));
  const total = tasks.length + habits.length;
  const done = tasks.filter(t => t.done).length + habits.filter(h => h.last === t0).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  // الحلقة
  const fg = $("#ringFg");
  fg.classList.toggle("full", total > 0 && pct === 100);
  fg.style.strokeDashoffset = 327;
  $("#ringText").textContent = pct + "%";

  // الرسالة
  let msg;
  if (!total) msg = "ما في مهام اليوم، استمتع بيومك";
  else if (pct === 100) msg = "يوم منجز بالكامل";
  else if (pct >= 60) msg = "شغل ممتاز، قريب تخلص";
  else if (pct > 0) msg = "بداية حلوة، بكرا أحسن";
  else msg = "ولا يهمك، بكرا يوم جديد وبنبدأ صح";
  $("#reviewMsg").textContent = msg;

  // اللي ما خلصته
  const body = $("#reviewBody");
  body.innerHTML = "";
  const pending = [
    ...tasks.filter(t => !t.done).map(t => t.text),
    ...habits.filter(h => h.last !== t0).map(h => h.name),
    ...state.hw.filter(h => !h.done && daysLeft(h.due) <= 0)
      .map(h => `${h.subject ? h.subject + ": " : ""}${h.text}`)
  ];
  if (pending.length) body.appendChild(section("مهام مؤجلة لليوم التالي", pending, true));
  else if (total) {
    const ok = document.createElement("div");
    ok.className = "rv-ok";
    ok.textContent = "ما ضل عليك شي اليوم";
    body.appendChild(ok);
  }

  // بكرا
  const tomorrowList = [
    ...state.hw.filter(h => !h.done && daysLeft(h.due) === 1)
      .map(h => `تسليم بكرا: ${h.subject ? h.subject + " - " : ""}${h.text}`),
    ...state.exams.filter(ex => {
      const d = daysLeft(ex.date);
      return d >= 0 && d <= 3 && ex.done < ex.lessons;
    }).map(ex => {
      const d = daysLeft(ex.date);
      const perDay = Math.ceil((ex.lessons - ex.done) / Math.max(d, 1));
      return `${ex.subject}: ${perDay} دروس مطلوبة (الاختبار ${d === 0 ? "اليوم" : "بعد " + d + " أيام"})`;
    })
  ];
  if (tomorrowList.length) body.appendChild(section("انتبه لبكرا", tomorrowList, false));

  // زر الإنهاء
  $("#reviewDone").textContent = state.reviewDate === t0 ? "إغلاق" : "خلصت المراجعة (+5)";

  $("#modal").classList.add("open");
  setTimeout(() => {
    fg.style.strokeDashoffset = 327 * (1 - pct / 100);
    if (total && pct === 100) confetti(window.innerWidth / 2, window.innerHeight / 3);
  }, 350);
}

function closeReview() { $("#modal").classList.remove("open"); }

$("#reviewBtn").onclick = openReview;
$("#closeReview").onclick = closeReview;
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeReview(); });
$("#reviewDone").onclick = e => {
  if (state.reviewDate !== today()) {
    state.reviewDate = today();
    save();
    xpChange(5, e);
  }
  closeReview();
};