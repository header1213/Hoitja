// Hoitja 인터프리터의 브라우저판. 규칙은 hoitja.py와 같고, test_playground.py가 둘을 비교한다.
const Hoitja = (() => {
  const CATCHPHRASE = "왜 나를 낳아..?";
  const ERRORS = {
    symbol: "문법 오류", name: "낳음 오류", loop: "반복문 오류", undefined: "변수 오류",
    stack: "빈 스택 오류", zero: "0 나눗셈 오류", input: "입력 오류", char: "문자 오류",
    limit: "한도 오류", // 웹에서만: 브라우저가 멈추지 않도록 크기를 제한한다.
  };
  const ONE = "허잇짜", ZERO = "호잇자";
  const START = "오늘할것은", END = "원투데이하시나", STORE = "낳음", DUP = "개웃겨서";
  const PRINT = "호잇짜!", READ = "!짜잇호", PEEK = "호잇짜잇호";
  const NEWLINE = "뿅", SPACE = "폴짝", CHAR = "입니다";
  const KEYWORDS = new Set([START, END, STORE, DUP, PEEK, NEWLINE, SPACE, CHAR]);
  const OPERATORS = new Set([".", "?", ";", "@", "~"]);
  const MAX_STACK = 100000, MAX_HISTORY = 10000, MAX_VALUE = 1n << 40000n;

  const W = "[\\p{L}\\p{N}_]";
  const TOKEN = new RegExp(
    `(?<space>\\s+)|(?<comment>#[^\\n]*)|(?<bang>${PRINT}|${READ}(?!${W}))` +
    `|(?<number>(?:${ONE}|${ZERO})+(?!${W}))|(?<word>${W}+)|(?<symbol>.)`, "gsu");
  const NAME = /^[\p{XID_Start}_]\p{XID_Continue}*$/u;

  class HoitjaError extends Error {
    constructor(kind, detail, pos) {
      super(detail);
      Object.assign(this, { kind, detail, pos });
    }
    where(source) {
      const before = source.slice(0, this.pos).split("\n");
      return `${before.length}:${[...before.at(-1)].length + 1}`;
    }
  }

  const normalize = (text) => text.normalize("NFC");

  function tokenize(source) {
    return [...source.matchAll(TOKEN)].map((m) => {
      const kind = Object.keys(m.groups).find((k) => m.groups[k] !== undefined);
      return { kind, text: m[0], pos: m.index };
    });
  }

  function parse(source) {
    const program = [], loops = [];
    for (const { kind, text, pos } of tokenize(source)) {
      const add = (op, arg) => program.push({ op, arg, pos });
      const fail = (error, detail) => { throw new HoitjaError(error, detail, pos); };
      if (kind === "space" || kind === "comment") continue;
      if (kind === "number") {
        add("push", BigInt("0b" + text.replaceAll(ONE, "1").replaceAll(ZERO, "0")));
      } else if (kind === "bang" || OPERATORS.has(text)) {
        add(text);
      } else if (kind === "symbol") {
        fail("symbol", `여기에 쓸 수 없는 기호입니다: '${text}'`);
      } else if (text === START) {
        loops.push({ index: program.length, pos });
        add(text);
      } else if (text === END) {
        if (!loops.length) fail("loop", `짝이 되는 '${START}'이 없습니다`);
        add(text, loops.pop().index);
      } else if (text === STORE) {
        if (program.at(-1)?.op !== "load") fail("name", `'${STORE}' 바로 앞에 변수 이름이 필요합니다`);
        program.at(-1).op = STORE;
      } else if (KEYWORDS.has(text)) {
        add(text);
      } else if (!NAME.test(text)) {
        fail("symbol", `변수 이름으로 쓸 수 없습니다: '${text}'`);
      } else {
        add("load", text);
      }
    }
    if (loops.length) throw new HoitjaError("loop", `짝이 되는 '${END}'가 없습니다`, loops.at(-1).pos);
    return program;
  }

  const isChar = (n) => n >= 0n && n <= 0x10ffffn && !(n >= 0xd800n && n <= 0xdfffn);

  // 정수는 정수로, 그 밖의 문자 하나는 문자 번호로 읽는다. 둘 다 아니면 null.
  function readValue(line) {
    let text = normalize(line.replace(/[\r\n]+$/, ""));
    const number = text.trim().match(/^([+-]?)([0-9]+)$/);
    if (number) return number[1] === "-" ? -BigInt(number[2]) : BigInt(number[2]);
    if ([...text].length !== 1) text = text.trim();
    const code = [...text].length === 1 ? BigInt(text.codePointAt(0)) : -1n;
    return isChar(code) ? code : null;
  }

  // 값을 만드는 코드. 10 → 허잇짜호잇자허잇짜호잇자
  function literal(value) {
    const bits = (value < 0n ? -value : value).toString(2);
    return bits.replaceAll("1", ONE).replaceAll("0", ZERO) + (value < 0n ? "~" : "");
  }

  // 문장을 출력하는 코드. 글자마다 한 줄씩 쓴다.
  function printer(text) {
    return [...normalize(text)].map((c) =>
      c === " " ? "폴짝" : `${literal(BigInt(c.codePointAt(0)))} ${CHAR}  # ${c}`).join("\n") + "\n";
  }

  class Machine {
    constructor(source) {
      this.source = normalize(source);
      this.program = parse(this.source);
      this.stack = [];
      this.variables = new Map();
      this.output = "";
      this.pc = 0;
      this.steps = 0;
      this.line = null; // supply()로 받은 입력
      this.history = []; // back()에 쓸 기록
    }

    supply(line) { this.line = line; }

    get done() { return this.pc >= this.program.length; }

    // 명령 하나를 실행한다. 입력이 필요하면 아무것도 하지 않고 "input"을 돌려준다.
    // 오류가 나면 그 명령을 실행하기 직전 상태로 남는다.
    step() {
      if (this.done) return "done";
      const { op, arg } = this.program[this.pc];
      if (op === READ && this.line === null) return "input";
      // 명령 하나는 맨 위 두 값과 변수 하나만 바꾸므로 그만큼만 기록한다.
      const { stack, variables, pc, output } = this;
      const kept = Math.max(0, stack.length - 2);
      this.history.push({
        pc, output: output.length, kept, top: stack.slice(kept),
        name: op === STORE ? arg : null, old: variables.get(arg),
      });
      if (this.history.length > 2 * MAX_HISTORY) this.history.splice(0, MAX_HISTORY);
      this.steps++;
      try {
        this.execute();
      } catch (error) {
        this.back();
        throw error;
      }
      return this.done ? "done" : "ok";
    }

    // 마지막 명령을 되돌린다. 기록이 없으면 false.
    back() {
      const last = this.history.pop();
      if (!last) return false;
      this.stack.length = last.kept;
      this.stack.push(...last.top);
      if (last.name !== null) {
        if (last.old === undefined) this.variables.delete(last.name);
        else this.variables.set(last.name, last.old);
      }
      this.output = this.output.slice(0, last.output);
      this.pc = last.pc;
      this.steps--;
      return true;
    }

    execute() {
      const { op, arg, pos } = this.program[this.pc];
      const { stack, variables } = this;
      const fail = (kind, detail) => { throw new HoitjaError(kind, detail, pos); };
      const need = (n) => {
        if (stack.length < n) fail("stack", `스택에 값이 ${n}개 필요한데 ${stack.length}개뿐입니다`);
      };
      const push = (value) => {
        if (stack.length >= MAX_STACK) fail("limit", `스택에는 값을 ${MAX_STACK}개까지만 쌓을 수 있습니다`);
        if (value > MAX_VALUE || value < -MAX_VALUE) fail("limit", "값이 너무 큽니다");
        stack.push(value);
      };

      let next = this.pc + 1;
      if (op === "push") {
        push(arg);
      } else if (op === "load") {
        if (!variables.has(arg)) fail("undefined", `지정되지 않은 변수입니다: '${arg}'`);
        push(variables.get(arg));
      } else if (op === STORE) {
        need(1);
        variables.set(arg, stack.pop());
      } else if (op === "~") {
        need(1);
        push(-stack.pop());
      } else if (OPERATORS.has(op)) {
        need(2);
        if ((op === ";" || op === "@") && stack.at(-1) === 0n) fail("zero", "0으로 나눌 수 없습니다");
        const b = stack.pop(), a = stack.pop();
        if (op === ".") push(a + b);
        else if (op === "?") push(a * b);
        else {
          let rest = a % b; // 나머지는 항상 0 이상
          if (rest < 0n) rest += b < 0n ? -b : b;
          push(op === "@" ? rest : (a - rest) / b);
        }
      } else if (op === PRINT) {
        need(1);
        this.output += stack.pop();
      } else if (op === PEEK) {
        need(1);
        this.output += stack.at(-1);
      } else if (op === NEWLINE) {
        this.output += "\n";
      } else if (op === SPACE) {
        this.output += " ";
      } else if (op === CHAR) {
        need(1);
        if (!isChar(stack.at(-1))) fail("char", `문자로 바꿀 수 없는 값입니다: ${stack.at(-1)}`);
        this.output += String.fromCodePoint(Number(stack.pop()));
      } else if (op === DUP) {
        need(1);
        push(stack.at(-1));
      } else if (op === READ) {
        const line = this.line, value = readValue(line);
        this.line = null;
        if (value === null) fail("input", `정수나 문자 하나가 아닙니다: '${line.trim()}'`);
        push(value);
      } else if (op === END) {
        need(1);
        if (stack.pop() !== 0n) next = arg;
      }
      this.pc = next;
    }
  }

  return { CATCHPHRASE, ERRORS, HoitjaError, Machine, normalize, tokenize, readValue, literal, printer };
})();

if (typeof module !== "undefined") module.exports = Hoitja;
