// 도전 과제. cases의 첫 번째가 화면에 예시로 나온다. 입력은 !짜잇호를 만날 때마다 하나씩 들어간다.
// id는 푼 기록과 작성한 코드를 저장하는 이름이므로 바꾸지 않는다.
const CHALLENGES = [
  {
    id: "five", title: "첫 호잇짜",
    task: "숫자 5를 출력하세요.",
    hint: "5는 이진수로 101입니다. 허잇짜가 1, 호잇자가 0이고, 호잇짜!로 출력합니다.",
    cases: [{ input: [], output: "5" }],
  },
  {
    id: "plus-one", title: "하나 더",
    task: "수 하나를 입력받아 1을 더해 출력하세요.",
    hint: "!짜잇호로 입력받고, 1을 쌓은 다음 .으로 더합니다.",
    cases: [{ input: ["7"], output: "8" }, { input: ["0"], output: "1" }, { input: ["-1"], output: "0" }, { input: ["99"], output: "100" }],
  },
  {
    id: "square", title: "제곱",
    task: "수 하나를 입력받아 제곱을 출력하세요.",
    hint: "곱하려면 같은 값이 두 개 필요합니다. 개웃겨서가 맨 위 값을 복제합니다.",
    cases: [{ input: ["5"], output: "25" }, { input: ["0"], output: "0" }, { input: ["-12"], output: "144" }],
  },
  {
    id: "minus", title: "빼기",
    task: "두 수를 입력받아 첫 번째 수에서 두 번째 수를 뺀 값을 출력하세요.",
    hint: "빼기 기호는 없습니다. ~로 부호를 바꾼 다음 더해 보세요.",
    cases: [{ input: ["7", "3"], output: "4" }, { input: ["3", "7"], output: "-4" }, { input: ["5", "-5"], output: "10" }],
  },
  {
    id: "reverse", title: "거꾸로",
    task: "두 수를 입력받아 나중에 입력한 수부터 출력하세요. 두 수 사이는 공백으로 띄웁니다.",
    hint: "스택에서는 나중에 쌓은 값이 먼저 나옵니다. 공백은 폴짝입니다.",
    cases: [{ input: ["1", "2"], output: "2 1" }, { input: ["30", "-4"], output: "-4 30" }],
  },
  {
    id: "next-letter", title: "다음 문자",
    task: "문자 하나를 입력받아 바로 다음 문자를 출력하세요.",
    hint: "문자를 입력하면 스택에는 문자 번호가 쌓입니다. 번호를 문자로 출력하는 명령은 입니다입니다.",
    cases: [{ input: ["A"], output: "B" }, { input: ["y"], output: "z" }, { input: ["가"], output: "각" }],
  },
  {
    id: "odd", title: "홀짝",
    task: "수 하나를 입력받아 홀수면 1, 짝수면 0을 출력하세요.",
    hint: "2로 나눈 나머지를 생각해 보세요. 나머지 기호는 @이고, 결과는 항상 0 이상입니다.",
    cases: [{ input: ["7"], output: "1" }, { input: ["10"], output: "0" }, { input: ["0"], output: "0" }, { input: ["-3"], output: "1" }],
  },
  {
    id: "sum-product", title: "합과 곱",
    task: "두 수를 입력받아 합과 곱을 공백으로 띄워 출력하세요.",
    hint: "두 수를 두 번씩 써야 합니다. 도티 낳음으로 저장하면 도티로 몇 번이든 꺼낼 수 있습니다.",
    cases: [{ input: ["3", "4"], output: "7 12" }, { input: ["0", "9"], output: "9 0" }, { input: ["-2", "5"], output: "3 -10" }],
  },
  {
    id: "countdown", title: "카운트다운",
    task: "1 이상의 수를 입력받아 그 수부터 1까지 공백으로 띄워 출력하세요.",
    hint: "오늘할것은과 원투데이하시나 사이가 반복됩니다. 원투데이하시나는 값을 꺼내 버리니 개웃겨서로 하나 더 만들어 두세요.",
    cases: [{ input: ["3"], output: "3 2 1" }, { input: ["1"], output: "1" }, { input: ["10"], output: "10 9 8 7 6 5 4 3 2 1" }],
  },
  {
    id: "sum-to", title: "모두 더하기",
    task: "1 이상의 수를 입력받아 1부터 그 수까지 모두 더한 값을 출력하세요.",
    hint: "합은 스택에 두고, 셀 수는 변수에 담아 반복해 보세요. 반복 없이 푸는 공식도 있습니다.",
    cases: [{ input: ["10"], output: "55" }, { input: ["1"], output: "1" }, { input: ["100"], output: "5050" }],
  },
  {
    id: "nonzero", title: "조건문 없이",
    task: "0 이상의 수를 입력받아 0이면 0, 아니면 1을 출력하세요.",
    hint: "입력한 수를 x라고 할 때, 2x를 x+1로 나눈 몫이 얼마인지 몇 개만 계산해 보세요.",
    cases: [{ input: ["5"], output: "1" }, { input: ["0"], output: "0" }, { input: ["1"], output: "1" }, { input: ["1000"], output: "1" }],
  },
  {
    id: "prime", title: "소수",
    task: "2 이상의 수를 입력받아 소수면 1, 아니면 0을 출력하세요.",
    hint: "나누어떨어지는 수가 몇 개인지 세어 보세요. 소수는 딱 두 개입니다. 11번에서 쓴 방법이 두 번 필요합니다.",
    cases: [{ input: ["7"], output: "1" }, { input: ["2"], output: "1" }, { input: ["4"], output: "0" }, { input: ["9"], output: "0" }, { input: ["97"], output: "1" }, { input: ["91"], output: "0" }],
  },
];

// 줄 끝과 맨 끝의 공백, 줄바꿈은 채점하지 않는다.
const tidy = (text) => text.replace(/[^\S\n]+$/gm, "").trimEnd();

// 모든 경우를 실행해 본다. 틀리면 처음 틀린 경우를 돌려준다.
function grade({ Machine, HoitjaError }, challenge, source, limit = 200000) {
  const total = challenge.cases.length;
  for (const [passed, { input, output }] of challenge.cases.entries()) {
    const result = { ok: false, passed, total, input, expected: output, actual: "", reason: "" };
    const left = [...input];
    let machine = null;
    try {
      machine = new Machine(source);
      for (let status = "ok"; status !== "done";) {
        if (machine.steps >= limit) { result.reason = "너무 오래 걸립니다. 반복이 끝나는지 확인해 보세요."; break; }
        status = machine.step();
        if (status !== "input") continue;
        if (!left.length) { result.reason = "입력을 과제보다 많이 받고 있습니다."; break; }
        machine.supply(left.shift());
      }
    } catch (error) {
      if (!(error instanceof HoitjaError)) throw error;
      result.error = error;
    }
    result.actual = machine?.output ?? "";
    if (result.error || result.reason || tidy(result.actual) !== tidy(output)) return result;
  }
  return { ok: true, passed: total, total };
}

if (typeof module !== "undefined") module.exports = { CHALLENGES, grade };
