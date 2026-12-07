const home = document.getElementById("home");
const view = document.getElementById("view");
const content = document.getElementById("toolContent");
const title = document.getElementById("viewTitle");
const count = document.getElementById("count");

const names = {
  calc: "เครื่องคิดเลข",
  convert: "แปลงหน่วย",
  age: "คำนวณอายุ",
  timer: "จับเวลา"
};

let timerInterval = null;
let timerElapsed = 0;
let timerStartedAt = 0;

document.querySelectorAll("[data-tool]").forEach((button) => {
  button.addEventListener("click", () => openTool(button.dataset.tool));
});

document.getElementById("back").addEventListener("click", closeTool);

document.getElementById("search").addEventListener("input", (event) => {
  const query = event.target.value.trim().toLocaleLowerCase("th");
  let matches = 0;

  document.querySelectorAll(".tool").forEach((button) => {
    const isMatch = button.innerText.toLocaleLowerCase("th").includes(query);
    button.hidden = !isMatch;
    if (isMatch) matches += 1;
  });

  count.textContent = query ? `พบ ${matches} เครื่องมือ` : "4 เครื่องมือพร้อมใช้";

  const oldEmptyState = home.querySelector(".empty");
  if (oldEmptyState) oldEmptyState.remove();

  if (query && matches === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty";
    emptyState.textContent = "ไม่พบเครื่องมือที่ค้นหา";
    home.appendChild(emptyState);
  }
});

function openTool(key) {
  if (!names[key]) return;
  stopTimerInterval();
  home.hidden = true;
  view.hidden = false;
  title.textContent = names[key];

  const tools = {
    calc: calculator,
    convert: converter,
    age: ageCalculator,
    timer: stopwatch
  };
  tools[key]();
}

function closeTool() {
  stopTimerInterval();
  view.hidden = true;
  home.hidden = false;
  content.replaceChildren();
}

function calculator() {
  content.innerHTML = `
    <input class="calc-display" id="display" value="0" readonly aria-label="หน้าจอเครื่องคิดเลข">
    <div class="calc">
      <button data-value="7">7</button><button data-value="8">8</button><button data-value="9">9</button><button class="op" data-value="/">÷</button>
      <button data-value="4">4</button><button data-value="5">5</button><button data-value="6">6</button><button class="op" data-value="*">×</button>
      <button data-value="1">1</button><button data-value="2">2</button><button data-value="3">3</button><button class="op" data-value="-">−</button>
      <button data-value="0">0</button><button data-value=".">.</button><button data-value="clear">C</button><button class="op" data-value="+">+</button>
      <button class="equal" data-value="equals">=</button>
    </div>
  `;

  const display = document.getElementById("display");
  let expression = "";

  content.querySelectorAll("[data-value]").forEach((button) => {
    button.addEventListener("click", () => {
      const value = button.dataset.value;

      if (value === "clear") {
        expression = "";
        display.value = "0";
        return;
      }

      if (value === "equals") {
        try {
          const answer = evaluateExpression(expression);
          if (!Number.isFinite(answer)) throw new Error("Invalid result");
          expression = String(Number(answer.toFixed(8)));
          display.value = expression;
        } catch {
          expression = "";
          display.value = "คำนวณไม่ได้";
        }
        return;
      }

      if (display.value === "คำนวณไม่ได้") expression = "";
      expression += value;
      display.value = expression;
    });
  });
}

function evaluateExpression(source) {
  if (!source || !/^[0-9+\-*/. ()]+$/.test(source)) {
    throw new Error("Invalid expression");
  }

  const tokens = source.match(/\d+(?:\.\d*)?|\.\d+|[()+\-*/]/g) || [];
  if (tokens.join("") !== source.replace(/\s/g, "")) {
    throw new Error("Invalid tokens");
  }

  let index = 0;

  function parseExpression() {
    let value = parseTerm();
    while (tokens[index] === "+" || tokens[index] === "-") {
      const operator = tokens[index++];
      const next = parseTerm();
      value = operator === "+" ? value + next : value - next;
    }
    return value;
  }

  function parseTerm() {
    let value = parseFactor();
    while (tokens[index] === "*" || tokens[index] === "/") {
      const operator = tokens[index++];
      const next = parseFactor();
      if (operator === "/" && next === 0) throw new Error("Division by zero");
      value = operator === "*" ? value * next : value / next;
    }
    return value;
  }

  function parseFactor() {
    const token = tokens[index];

    if (token === "+" || token === "-") {
      index += 1;
      const value = parseFactor();
      return token === "-" ? -value : value;
    }

    if (token === "(") {
      index += 1;
      const value = parseExpression();
      if (tokens[index] !== ")") throw new Error("Missing closing parenthesis");
      index += 1;
      return value;
    }

    if (token && /^\d+(?:\.\d*)?$|^\.\d+$/.test(token)) {
      index += 1;
      return Number(token);
    }

    throw new Error("Invalid number");
  }

  const result = parseExpression();
  if (index !== tokens.length) throw new Error("Unexpected token");
  return result;
}

function converter() {
  content.innerHTML = `
    <div class="field">
      <label for="amount">จำนวน</label>
      <input id="amount" type="number" inputmode="decimal" placeholder="เช่น 150">
    </div>
    <div class="field">
      <label for="from">จากหน่วย</label>
      <select id="from">
        <option value="cm">เซนติเมตร (cm)</option>
        <option value="m">เมตร (m)</option>
        <option value="km">กิโลเมตร (km)</option>
      </select>
    </div>
    <div class="field">
      <label for="to">เป็นหน่วย</label>
      <select id="to">
        <option value="m">เมตร (m)</option>
        <option value="cm">เซนติเมตร (cm)</option>
        <option value="km">กิโลเมตร (km)</option>
      </select>
    </div>
    <div class="actions">
      <button class="primary" id="convertButton">แปลงหน่วย</button>
      <button class="secondary" id="clearButton">ล้างค่า</button>
    </div>
    <div class="result" id="output" aria-live="polite"></div>
  `;

  const amount = document.getElementById("amount");
  const output = document.getElementById("output");

  document.getElementById("convertButton").addEventListener("click", () => {
    if (amount.value.trim() === "") {
      output.textContent = "กรุณากรอกจำนวนก่อน";
      return;
    }

    const number = Number(amount.value);
    const from = document.getElementById("from").value;
    const to = document.getElementById("to").value;
    const meters = { cm: number / 100, m: number, km: number * 1000 };
    const unitsInMeters = { cm: 0.01, m: 1, km: 1000 };

    if (!Number.isFinite(number)) {
      output.textContent = "กรุณากรอกตัวเลขที่ถูกต้อง";
      return;
    }

    const converted = meters[from] / unitsInMeters[to];
    output.textContent = `${number.toLocaleString("th-TH")} ${from} = ${Number(converted.toPrecision(10)).toLocaleString("th-TH")} ${to}`;
  });

  document.getElementById("clearButton").addEventListener("click", () => {
    amount.value = "";
    output.textContent = "";
  });
}

function ageCalculator() {
  content.innerHTML = `
    <div class="field">
      <label for="birth">วันเกิดของคุณ</label>
      <input id="birth" type="date">
    </div>
    <div class="actions">
      <button class="primary" id="calculateAge">คำนวณอายุ</button>
      <button class="secondary" id="clearAge">ล้างค่า</button>
    </div>
    <div class="result" id="ageOutput" aria-live="polite"></div>
  `;

  const birth = document.getElementById("birth");
  const output = document.getElementById("ageOutput");
  const today = new Date();
  const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");
  birth.max = localToday;

  document.getElementById("calculateAge").addEventListener("click", () => {
    if (!birth.value) {
      output.textContent = "กรุณาเลือกวันเกิดก่อน";
      return;
    }

    const [year, month, day] = birth.value.split("-").map(Number);
    const now = new Date();
    const born = new Date(year, month - 1, day);

    if (born > now) {
      output.textContent = "วันเกิดต้องไม่อยู่ในอนาคต";
      return;
    }

    let years = now.getFullYear() - year;
    let months = now.getMonth() - (month - 1);
    let days = now.getDate() - day;

    if (days < 0) {
      months -= 1;
      days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    output.textContent = `อายุ ${years} ปี ${months} เดือน ${days} วัน`;
  });

  document.getElementById("clearAge").addEventListener("click", () => {
    birth.value = "";
    output.textContent = "";
  });
}

function renderStopwatch() {
  const clock = document.getElementById("clock");
  if (!clock) return;

  const elapsed = timerElapsed + (timerInterval ? Date.now() - timerStartedAt : 0);
  const minutes = Math.floor(elapsed / 60000);
  const seconds = Math.floor(elapsed / 1000) % 60;
  const tenths = Math.floor(elapsed / 100) % 10;

  clock.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

function stopTimerInterval() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function stopwatch() {
  content.innerHTML = `
    <div class="result" id="clock" style="font-size:36px;text-align:center;font-variant-numeric:tabular-nums">00:00.0</div>
    <div class="actions">
      <button class="primary" id="toggleTimer">เริ่ม</button>
      <button class="secondary" id="resetTimer">รีเซ็ต</button>
    </div>
  `;

  const toggle = document.getElementById("toggleTimer");

  toggle.addEventListener("click", () => {
    if (timerInterval !== null) {
      timerElapsed += Date.now() - timerStartedAt;
      stopTimerInterval();
      toggle.textContent = "เริ่มต่อ";
      renderStopwatch();
      return;
    }

    timerStartedAt = Date.now();
    timerInterval = setInterval(renderStopwatch, 80);
    toggle.textContent = "หยุด";
  });

  document.getElementById("resetTimer").addEventListener("click", () => {
    stopTimerInterval();
    timerElapsed = 0;
    toggle.textContent = "เริ่ม";
    renderStopwatch();
  });

  renderStopwatch();
}