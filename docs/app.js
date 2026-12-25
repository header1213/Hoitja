{
  const { Machine, HoitjaError, ERRORS, CATCHPHRASE, OPERATORS, tokenize, normalize, readValue, literal, printer } = Hoitja;
  const $ = (id) => document.getElementById(id);
  const SAVED = "hoitja-code"; // 과제 코드는 뒤에 :과제id를 붙여 저장한다
  const CLEARED = "hoitja-cleared";
  const OUTPUT_LIMIT = 20000; // 화면에 보여줄 출력의 최대 글자 수
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 700px)");

  // 도티는 README의 그림이고, 다른 이름은 머리와 피부색만 다른 기본 얼굴을 쓴다.
  const DOTTY = ["BBBBBBBB", "BBBBBBBB", "BBBBBBBB", "BWKYYKWB", "YWKYYKWY", "RRYYYYRR", "YYYYYYYY", "YYYRRYYY"];
  const BASIC = ["HHHHHHHH", "HHHHHHHH", "HHTTTTHH", "HTTTTTTH", "TKTTTTKT", "TKTTTTKT", "TTTTTTTT", "TTTKKTTT"];
  const COLORS = { B: "#8a5a2b", W: "#ffffff", K: "#2a1a0e", Y: "#ffcf5c", R: "#d9433a" };
  const HAIR = ["#33313b", "#a8452e", "#3f6fb5", "#7b4fa3", "#3f8a5a", "#b9b4ad"];
  const SKIN = ["#ffe0bd", "#e8b48a", "#a56b46"];

  function face(name, size) {
    const sum = [...name].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 100003, 7);
    const colors = { ...COLORS, H: HAIR[sum % HAIR.length], T: SKIN[Math.floor(sum / HAIR.length) % SKIN.length] };
    const rows = name === "도티" ? DOTTY : BASIC;
    return `<svg class="dotty" viewBox="0 0 8 8" width="${size}" height="${size}" aria-hidden="true">` +
      rows.flatMap((row, y) => [...row].map((c, x) =>
        `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${colors[c]}"/>`)).join("") + "</svg>";
  }

  const COMMANDS = [
    ["허잇짜", "이진수 1"], ["호잇자", "이진수 0"],
    ["호잇짜!", "값을 꺼내 숫자로 출력"], ["입니다", "값을 꺼내 문자로 출력"],
    ["호잇짜잇호", "맨 위 값을 꺼내지 않고 출력"], ["!짜잇호", "정수나 문자 하나 입력"],
    ["뿅", "줄바꿈 출력"], ["폴짝", "공백 출력"],
    ["개웃겨서", "맨 위 값 복제"], ["도티 낳음", "값을 꺼내 변수 도티에 저장"], ["도티", "변수 도티의 값 쌓기"],
    [".", "덧셈"], ["?", "곱셈"], [";", "나눗셈 (몫)"], ["@", "나머지"], ["~", "부호 바꾸기"],
    ["오늘할것은", "반복 시작"], ["원투데이하시나", "꺼낸 값이 0이 아니면 반복"],
    ["저기", "조건 시작"], ["지나간다!", "꺼낸 값이 0이면 계속, 아니면 건너뛰기"], ["숨어숨어!", "조건 끝"],
  ];
  const STYLES = {
    오늘할것은: "loop", 원투데이하시나: "loop", 저기: "cond", "지나간다!": "cond", "숨어숨어!": "cond",
    낳음: "store", 개웃겨서: "store",
    호잇짜잇호: "io", 뿅: "io", 폴짝: "io", 입니다: "io",
  };

  let machine = null;
  let mode = "idle"; // idle, running, paused, input, done, error
  let resume = false; // 입력을 받은 뒤 이어서 달릴지
  let timer = 0;
  let current = null; // 고른 도전 과제. 없으면 자유롭게 쓰는 중
  let spans = new Map(); // 코드 위치 → 칠한 단어

  const code = $("code");
  // 저장소를 쓸 수 없는 환경에서는 저장하지 않고 그냥 넘어간다.
  const load = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, text) => { try { localStorage.setItem(key, text); } catch { /* 저장 안 함 */ } };
  const slot = () => (current ? `${SAVED}:${current.id}` : SAVED);
  const cleared = new Set((load(CLEARED) ?? "").split(",").filter((id) => CHALLENGES.some((c) => c.id === id)));
  const shorten = (value) => {
    const text = String(value);
    return text.length > 12 ? `${text.slice(0, 5)}…${text.slice(-4)}` : text;
  };

  function paint() {
    spans = new Map();
    const tokens = tokenize(code.value);
    const useful = tokens.filter(({ kind, text }) => kind !== "space" && (kind !== "other" || OPERATORS.has(text)));
    const names = new Set(useful.filter((_, i) => useful[i + 1]?.text === "낳음").map(({ text }) => text));
    const style = ({ kind, text }) => {
      if (kind === "number") return "number";
      if (kind === "bang") return STYLES[text] ?? "io";
      if (kind === "other") return OPERATORS.has(text) ? "symbol" : "ignored";
      return STYLES[text] ?? (names.has(text) ? "" : "ignored"); // 아무 데서도 낳지 않은 이름은 무시된다
    };
    $("paint").replaceChildren(...tokens.map((token) => {
      const { kind, text, pos } = token;
      if (kind === "space") return document.createTextNode(text);
      const span = document.createElement("span");
      span.textContent = text;
      span.className = style(token);
      spans.set(pos, span);
      return span;
    }), "\n");
  }

  function mark(name, pos) {
    for (const old of $("paint").querySelectorAll(".now, .bad")) old.classList.remove("now", "bad");
    const span = spans.get(pos);
    if (!span) return;
    span.classList.add(name);
    const box = $("editor"), top = span.offsetTop;
    if (top < box.scrollTop || top + span.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = top - box.clientHeight / 2;
    }
  }

  function say(text, bad = false) {
    $("bubble").hidden = !text;
    $("bubble").textContent = text;
    $("bubble").classList.toggle("bad", bad);
  }

  function drawStack() {
    const stack = machine?.stack ?? [];
    // 도티와 말풍선이 들어갈 자리를 남기고 쌓을 수 있는 블록 수
    const room = narrow.matches ? 4 : Math.max(3, Math.floor(($("scene").clientHeight - 32 - 74) / 52) - 1);
    const shown = stack.length > room ? stack.slice(1 - room) : stack;
    $("blocks").replaceChildren(...shown.map((value) => {
      const block = document.createElement("div");
      const text = String(value);
      block.textContent = text.length > 10 ? `${text.slice(0, 3)}…\n${text.slice(-4)}` : text;
      block.classList.toggle("long", text.length > 3);
      block.title = text.slice(0, 200);
      return block;
    }).reverse());
    if (shown.length < stack.length) {
      const more = document.createElement("div");
      more.className = "more";
      more.textContent = `+${stack.length - shown.length}`;
      more.title = `아래에 ${stack.length - shown.length}개 더 있음`;
      $("blocks").append(more);
    }
    $("pile").setAttribute("aria-label", `스택 ${stack.length}개, 맨 위 ${stack.length ? shorten(stack.at(-1)) : "없음"}`);
  }

  function drawBabies() {
    const all = [...(machine?.variables ?? [])];
    $("babies").replaceChildren(...all.slice(0, 9).map(([name, value]) => {
      const baby = document.createElement("figure");
      baby.innerHTML = `<span></span><span></span>${face(name, 36)}`;
      baby.children[0].textContent = name;
      baby.children[1].textContent = shorten(value);
      return baby;
    }));
    if (all.length > 9) $("babies").append(`+${all.length - 9}`);
  }

  const STATUS = {
    idle: () => "",
    running: () => `실행 중 · ${machine.steps.toLocaleString()}걸음`,
    paused: () => `멈춤 · ${machine.steps.toLocaleString()}걸음`,
    input: () => "입력을 기다리는 중",
    done: () => `끝 · ${machine.steps.toLocaleString()}걸음`,
    error: () => machine ? `오류 · ${machine.steps.toLocaleString()}걸음` : "실행 전 오류",
  };

  function draw() {
    drawStack();
    drawBabies();
    const text = machine?.output ?? "";
    const output = $("output");
    output.textContent = text.length > OUTPUT_LIMIT ? `(앞부분 생략)\n${text.slice(-OUTPUT_LIMIT)}` : text;
    output.classList.toggle("idle", mode === "idle");
    output.classList.toggle("big", text !== "" && text.length <= 60 && text.trim().split("\n").length <= 3); // 짧은 결과는 크게
    $("status").ariaLive = mode === "running" ? "off" : "polite";
    $("status").textContent = STATUS[mode]();
    $("run").textContent = mode === "running" ? "멈춤" : mode === "paused" ? "계속" : "실행";
    $("step").disabled = mode === "running" || mode === "input";
    $("run").disabled = mode === "input";
    $("back").disabled = mode === "running" || !machine?.history.length;
    $("ask").hidden = mode !== "input";
    output.scrollTop = output.scrollHeight;
  }

  function reset() {
    clearTimeout(timer);
    cancelAnimationFrame(timer);
    machine = null;
    mode = "idle";
    $("error").hidden = true;
    $("verdict").hidden = true;
    $("output").hidden = false;
    mark("now", -1);
    say("호잇짜!");
    draw();
  }

  function start() {
    reset();
    const source = normalize(code.value);
    if (source !== code.value) {
      code.value = source;
      paint();
    }
    try {
      machine = new Machine(source);
      return true;
    } catch (error) {
      fail(error);
      return false;
    }
  }

  function fail(error) {
    if (!(error instanceof HoitjaError)) throw error;
    mode = "error";
    $("error").textContent = `${ERRORS[error.kind]}: ${error.detail} (${error.where(code.value)})`;
    $("error").hidden = false;
    say(CATCHPHRASE, true);
    draw();
    mark("bad", error.pos);
  }

  // 명령 하나를 실행하고, 계속할 수 있으면 true
  function advance() {
    try {
      const status = machine.step();
      if (status === "ok") return true;
      mode = status;
    } catch (error) {
      fail(error);
    }
    return false;
  }

  // 전광판이 화면을 벗어났을 때만 장면으로 올라간다.
  function lookAtBoard() {
    const { top, bottom } = $("board").getBoundingClientRect();
    if (top >= 0 && bottom <= innerHeight) return;
    $("scene").scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
  }

  function show(before) {
    draw();
    if (mode === "error") return;
    const printed = machine.output.slice(before);
    say(mode === "input" ? "!짜잇호?" : printed.trim() ? printed.trim().slice(-40) : "");
    mark("now", mode === "done" ? -1 : machine.program[machine.pc].pos);
    if (mode === "input") {
      $("line").focus({ preventScroll: true });
      lookAtBoard();
    }
    hop();
  }

  function hop() {
    if (still.matches) return;
    const hero = $("hero");
    hero.classList.remove("hop");
    void hero.offsetWidth; // 애니메이션을 처음부터 다시
    hero.classList.add("hop");
  }

  function run() {
    mode = "running";
    const delay = Number($("speed").value);
    const before = machine.output.length;
    if (delay) {
      advance();
    } else {
      // 화면이 멈추지 않게 한 번에 12ms씩만 달린다.
      for (const end = performance.now() + 12; performance.now() < end;) {
        let going = true;
        for (let i = 0; i < 200 && going; i++) going = advance();
        if (!going) break;
      }
    }
    show(before);
    if (mode === "running") timer = delay ? setTimeout(run, delay) : requestAnimationFrame(run);
  }

  $("run").onclick = () => {
    if (mode === "running") {
      clearTimeout(timer);
      cancelAnimationFrame(timer);
      mode = "paused";
      draw();
      return;
    }
    lookAtBoard();
    if (mode !== "paused" && !start()) return;
    resume = true;
    run();
  };

  $("step").onclick = () => {
    if (mode !== "paused" && !start()) return;
    resume = false;
    mode = "paused";
    const before = machine.output.length;
    advance();
    show(before);
  };

  $("back").onclick = () => {
    machine.back();
    mode = "paused";
    $("error").hidden = true;
    say("");
    draw();
    mark("now", machine.program[machine.pc].pos);
  };

  $("reset").onclick = reset;

  addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !$("run").disabled) {
      event.preventDefault();
      $("run").click();
    }
  });

  $("ask").onsubmit = (event) => {
    event.preventDefault();
    machine.supply($("line").value);
    $("line").value = "";
    if (resume) return run();
    mode = "paused";
    const before = machine.output.length;
    advance();
    show(before);
  };

  function edited() {
    save(slot(), code.value);
    notice("");
    if (location.hash) history.replaceState(null, "", location.pathname);
    paint();
    if (mode !== "idle") reset();
  }
  code.oninput = edited;

  // 도전 과제
  function pairs(list) {
    return list.flatMap(([name, value]) => {
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = name;
      dd.textContent = value === "" ? "(없음)" : value;
      return [dt, dd];
    });
  }

  function drawLevels() {
    const make = (label, name, challenge) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.title = name;
      button.ariaLabel = `${name}${cleared.has(challenge?.id) ? " (통과)" : ""}`;
      button.ariaPressed = String(challenge === current);
      button.className = !challenge ? "free" : cleared.has(challenge.id) ? "cleared" : "";
      button.onclick = () => choose(challenge);
      return button;
    };
    $("levels").replaceChildren(make("자유롭게", "자유롭게 쓰기", null),
      ...CHALLENGES.map((c, i) => make(i + 1, `${i + 1}. ${c.title}`, c)));
    $("progress").textContent = `${cleared.size} / ${CHALLENGES.length}`;
    $("mission").hidden = !current;
    if (!current) return;
    const { title, task, cases: [first] } = current;
    $("mission").querySelector("h3").textContent = `${CHALLENGES.indexOf(current) + 1}. ${title}`;
    $("task").textContent = task;
    $("sample").replaceChildren(...pairs([
      ...(first.input.length ? [["입력 예시", first.input.join("\n")]] : []), ["출력 예시", first.output],
    ]));
    $("tip").textContent = current.hint;
  }

  // 과제마다 코드를 따로 저장하므로 옮겨 다녀도 쓰던 코드가 남는다.
  function choose(challenge) {
    current = challenge;
    const saved = load(slot());
    code.value = saved ?? (challenge ? "" : EXAMPLES[0].code);
    $("tip").hidden = true;
    notice("");
    drawLevels();
    paint();
    reset();
    $("levels").querySelector("[aria-pressed=true]").scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  $("hint").onclick = () => { $("tip").hidden = !$("tip").hidden; };

  $("grade").onclick = () => {
    reset();
    const result = grade(Hoitja, current, normalize(code.value));
    const title = document.createElement("strong");
    const parts = [title];
    if (result.ok) {
      cleared.add(current.id);
      save(CLEARED, [...cleared].join(","));
      drawLevels();
      const next = CHALLENGES[CHALLENGES.indexOf(current) + 1];
      title.textContent = cleared.size === CHALLENGES.length ? "모든 과제 통과!" : "통과!";
      const text = document.createElement("p");
      text.textContent = `${result.total}가지 경우를 모두 맞혔습니다.`;
      parts.push(text);
      if (next) {
        const button = document.createElement("button");
        button.className = "primary";
        button.textContent = `다음: ${next.title}`;
        button.onclick = () => {
          choose(next);
          $("mission").scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
        };
        parts.push(button);
      }
      say("호잇짜!!");
      hop();
    } else {
      title.textContent = result.error ? `${ERRORS[result.error.kind]} (${result.error.where(normalize(code.value))})` : "아직 아니에요";
      const list = document.createElement("dl");
      list.append(...pairs([
        ...(result.input.length ? [["입력", result.input.join("\n")]] : []),
        ["정답", result.expected], ["내 출력", result.actual.slice(0, 500)],
      ]));
      const text = document.createElement("p");
      text.textContent = result.error?.detail ?? result.reason;
      if (text.textContent) parts.push(text);
      parts.push(list);
      say(result.error ? CATCHPHRASE : "한 번 더!", Boolean(result.error));
      if (result.error) mark("bad", result.error.pos);
    }
    $("verdict").replaceChildren(...parts);
    $("verdict").classList.toggle("bad", !result.ok);
    $("verdict").hidden = false;
    $("verdict").scrollTop = 0;
    $("output").hidden = true;
    $("status").textContent = `${result.passed} / ${result.total} 통과`;
    lookAtBoard();
  };

  function insertLines(text) {
    const before = code.value.slice(0, code.selectionStart);
    insert((before && !before.endsWith("\n") ? "\n" : "") + text);
  }

  function insert(text) {
    const { selectionStart: from, selectionEnd: to, value } = code;
    const joins = /[\p{L}\p{N}_!]/u;
    const bits = /(허잇짜|호잇자)$/.test(value.slice(0, from)) && /^(허잇짜|호잇자)$/.test(text);
    if (!bits && joins.test(value[from - 1] ?? "") && joins.test(text[0])) text = ` ${text}`;
    if (joins.test(value[to] ?? "") && joins.test(text.at(-1))) text += " ";
    // execCommand는 실행 취소 기록을 남긴다. 터치 기기에서는 키보드가 뜨지 않게 포커스를 주지 않는다.
    if (!matchMedia("(pointer: coarse)").matches) {
      code.focus();
      if (document.execCommand("insertText", false, text)) return;
    }
    code.setRangeText(text, from, to, "end");
    edited();
  }

  $("commands").replaceChildren(...COMMANDS.map(([word, meaning]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = "<b></b><span></span>";
    button.children[0].textContent = word;
    button.children[1].textContent = meaning;
    button.onclick = () => insert(word);
    return button;
  }));

  function convert() {
    const value = readValue($("value").value);
    const fits = value !== null && $("value").value.length <= 40;
    $("literal").textContent = fits ? literal(value) : "정수나 문자 하나를 써주세요.";
    $("number").querySelector("button").disabled = !fits;
    return fits ? literal(value) : null;
  }
  $("value").oninput = convert;
  $("number").onsubmit = (event) => {
    event.preventDefault();
    const text = convert();
    if (text) insert(text);
  };

  $("text").oninput = () => {
    const text = $("text").value;
    $("printer").textContent = text ? printer(text) : "";
    $("sentence").querySelector("button").disabled = !text;
  };
  $("sentence").onsubmit = (event) => {
    event.preventDefault();
    if ($("text").value) insertLines(printer($("text").value));
  };

  // 공유 링크: 코드를 압축해 주소의 # 뒤에 넣는다. 서버에는 아무것도 보내지 않는다.
  const SHARE = "#code=";
  const SHARE_LIMIT = 200000; // 압축을 푼 코드의 최대 바이트 수

  async function pack(text) {
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
      .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }

  async function unpack(text) {
    const bytes = Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    const parts = [];
    let size = 0;
    for (let chunk; !(chunk = await reader.read()).done;) {
      size += chunk.value.length;
      if (size > SHARE_LIMIT) throw new Error("공유된 코드가 너무 깁니다");
      parts.push(chunk.value);
    }
    return new Blob(parts).text();
  }

  function notice(text) {
    $("shared").textContent = text;
    $("shared").hidden = !text;
  }

  $("share").onclick = async () => {
    const link = document.querySelector("link[rel=canonical]").href + SHARE + await pack(code.value);
    try {
      await navigator.clipboard.writeText(link);
      notice("링크를 복사했습니다.");
    } catch {
      notice(link); // 복사가 막힌 브라우저에서는 직접 복사하도록 보여준다.
    }
  };

  async function openShared() {
    if (!location.hash.startsWith(SHARE)) return;
    try {
      const text = await unpack(location.hash.slice(SHARE.length));
      current = null;
      code.value = text;
      drawLevels();
      paint();
      reset();
      notice("공유받은 코드를 열었습니다. 고치기 전까지 쓰던 코드는 그대로 저장돼 있습니다.");
    } catch {
      notice("링크의 코드를 읽을 수 없습니다.");
    }
  }
  addEventListener("hashchange", openShared);

  $("example").replaceChildren(new Option("고르기", ""), ...EXAMPLES.map(({ name }, i) => new Option(name, i)));
  $("example").onchange = ({ target }) => {
    if (target.value === "") return;
    current = null; // 풀던 과제의 코드를 덮어쓰지 않는다
    code.value = EXAMPLES[target.value].code;
    target.value = "";
    drawLevels();
    reset();
    edited();
    $("editor").scrollTop = 0;
  };
  addEventListener("resize", drawStack);

  $("bubble").insertAdjacentHTML("afterend", face("도티", 64));
  const saved = load(SAVED);
  code.value = saved?.trim() ? saved : EXAMPLES[0].code;
  paint();
  convert();
  $("text").oninput();
  drawLevels();
  reset();
  openShared();
}
