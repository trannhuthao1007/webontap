let subjects = [];
let currentSubject = null;
let currentGrade = null;
let currentSet = null;
let questions = [];
let current = 0;
let score = 0;
let answered = false;
let timerId = null;
let startTime = 0;
let timeLimit = 0; // tính bằng giây, 0 = không giới hạn

const $ = (id) => document.getElementById(id);
const SCREENS = ["screen-home", "screen-grades", "screen-sets", "screen-quiz", "screen-result"];

function show(screen) {
  SCREENS.forEach((s) => ($(s).hidden = s !== screen));
}

// Xáo trộn mảng (Fisher-Yates)
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Tạo danh sách nút từ một mảng
function renderButtons(containerId, items, onClick) {
  const box = $(containerId);
  box.innerHTML = "";
  items.forEach((item) => {
    const b = document.createElement("button");
    b.textContent = item.name;
    b.onclick = () => onClick(item);
    box.appendChild(b);
  });
}

/* ---------- Màn 1: chọn môn ---------- */
async function loadSubjects() {
  try {
    const res = await fetch("data/subjects.json");
    subjects = await res.json();
  } catch (e) {
    $("subject-list").textContent = "Không tải được danh sách môn học.";
    return;
  }
  renderButtons("subject-list", subjects, openSubject);
}

/* ---------- Màn 2: chọn lớp ---------- */
function openSubject(subject) {
  currentSubject = subject;
  $("grade-title").textContent = `${subject.name} - Chọn lớp`;
  renderButtons("grade-list", subject.grades, openGrade);
  show("screen-grades");
}

/* ---------- Màn 3: chọn bộ đề ---------- */
function openGrade(grade) {
  currentGrade = grade;
  $("set-title").textContent = `${currentSubject.name} › ${grade.name} - Chọn bộ đề`;
  renderButtons("set-list", grade.sets, startQuiz);
  show("screen-sets");
}

/* ---------- Đồng hồ ---------- */
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

function elapsedSeconds() {
  return Math.floor((Date.now() - startTime) / 1000);
}

function updateTimer() {
  const used = elapsedSeconds();
  if (timeLimit > 0) {
    const left = timeLimit - used;
    if (left <= 0) {
      $("timer").textContent = "⏱ Còn lại: 00:00";
      finishQuiz(true);
      return;
    }
    $("timer").textContent = "⏱ Còn lại: " + formatTime(left);
    $("timer").classList.toggle("warning", left <= 60);
  } else {
    $("timer").textContent = "⏱ Thời gian: " + formatTime(used);
  }
}

function startTimer() {
  stopTimer();
  startTime = Date.now();
  $("timer").classList.remove("warning");
  updateTimer();
  timerId = setInterval(updateTimer, 1000);
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function finishQuiz(timeUp) {
  stopTimer();
  const used = timeLimit > 0 ? Math.min(elapsedSeconds(), timeLimit) : elapsedSeconds();
  const prefix = timeUp ? "Hết giờ! " : "";
  $("score").textContent = `${prefix}Bạn đúng ${score}/${questions.length} câu.`;
  $("time-used").textContent = "Thời gian làm bài: " + formatTime(used);
  show("screen-result");
}

/* ---------- Màn 4: làm bài ---------- */
async function startQuiz(set) {
  try {
    const res = await fetch(set.file);
    questions = shuffle(await res.json());
  } catch (e) {
    alert("Không tải được bộ câu hỏi. Hãy kiểm tra lại đường dẫn file.");
    return;
  }
  currentSet = set;
  current = 0;
  score = 0;
  timeLimit = (set.minutes || 0) * 60;
  $("breadcrumb").textContent = `${currentSubject.name} › ${currentGrade.name} › ${set.name}`;
  show("screen-quiz");
  startTimer();
  showQuestion();
}

function showQuestion() {
  answered = false;
  const q = questions[current];
  $("progress").textContent = `Câu ${current + 1}/${questions.length}`;
  $("question").textContent = q.question;
  $("explain").textContent = "";
  $("btn-next").hidden = true;
  $("options").innerHTML = "";
  q.options.forEach((text, i) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => choose(i, b);
    $("options").appendChild(b);
  });
}

function choose(i, btn) {
  if (answered) return;
  answered = true;
  const q = questions[current];
  const buttons = $("options").children;
  if (i === q.answer) {
    score++;
    btn.classList.add("correct");
  } else {
    btn.classList.add("wrong");
    buttons[q.answer].classList.add("correct");
  }
  $("explain").textContent = q.explain || "";
  $("btn-next").hidden = false;
}

/* ---------- Các nút điều hướng ---------- */
$("btn-next").onclick = () => {
  current++;
  if (current < questions.length) {
    showQuestion();
  } else {
    finishQuiz(false);
  }
};

$("btn-back-home").onclick = () => show("screen-home");
$("btn-back-grades").onclick = () => openSubject(currentSubject);
$("btn-quit").onclick = () => {
  stopTimer();
  openGrade(currentGrade);
};
$("btn-retry").onclick = () => startQuiz(currentSet);
$("btn-home").onclick = () => show("screen-home");

loadSubjects();