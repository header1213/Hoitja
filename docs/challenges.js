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
    id: "zero", title: "0일까?",
    task: "수 하나를 입력받아 0이면 1, 아니면 0을 출력하세요.",
    hint: "저기 A 지나간다! B 숨어숨어!는 A가 0일 때만 B를 실행합니다. 답을 변수에 0으로 담아 두고, 입력이 0일 때만 1로 바꿔 보세요.",
    cases: [{ input: ["0"], output: "1" }, { input: ["5"], output: "0" }, { input: ["-1"], output: "0" }, { input: ["1"], output: "0" }],
  },
  {
    id: "equal", title: "같을까?",
    task: "두 수를 입력받아 같으면 1, 다르면 0을 출력하세요.",
    hint: "같은 두 수를 빼면 0이 됩니다.",
    cases: [{ input: ["4", "4"], output: "1" }, { input: ["4", "5"], output: "0" }, { input: ["0", "0"], output: "1" }, { input: ["-3", "3"], output: "0" }],
  },
  {
    id: "upper", title: "대문자로",
    task: "영어 소문자 하나를 입력받아 대문자로 출력하세요.",
    hint: "소문자의 번호는 대문자보다 32만큼 큽니다. a는 97, A는 65입니다.",
    cases: [{ input: ["a"], output: "A" }, { input: ["h"], output: "H" }, { input: ["z"], output: "Z" }],
  },
  {
    id: "until-zero", title: "0이 나올 때까지",
    task: "0이 나올 때까지 수를 입력받아 모두 더한 값을 출력하세요.",
    hint: "입력도 반복문 안에 넣을 수 있습니다. 입력한 수를 변수에 담으면 더할 때와 끝낼지 확인할 때 두 번 쓸 수 있습니다.",
    cases: [{ input: ["3", "4", "5", "0"], output: "12" }, { input: ["0"], output: "0" }, { input: ["-7", "2", "0"], output: "-5" }],
  },
  {
    id: "safe-countdown", title: "안전한 카운트다운",
    task: "0 이상의 수를 입력받아 그 수부터 1까지 공백으로 띄워 출력하세요. 0을 입력하면 아무것도 출력하지 않습니다.",
    hint: "반복문은 무조건 한 번은 실행됩니다. 0이 아닐 때만 실행하려면, 0이면 1이 되는 변수를 만들어 그 변수로 한 번 더 확인하세요.",
    cases: [{ input: ["3"], output: "3 2 1" }, { input: ["0"], output: "" }, { input: ["1"], output: "1" }, { input: ["7"], output: "7 6 5 4 3 2 1" }],
  },
  {
    id: "power", title: "거듭제곱",
    task: "두 수 a와 b를 차례로 입력받아 a를 b번 곱한 값을 출력하세요. b는 0 이상이고, b가 0이면 1입니다.",
    hint: "1에서 시작해 a를 b번 곱합니다. b가 0일 때는 안전한 카운트다운과 같은 방법이 필요합니다.",
    cases: [
      { input: ["2", "10"], output: "1024" },
      { input: ["5", "0"], output: "1" },
      { input: ["-3", "3"], output: "-27" },
      { input: ["2", "100"], output: "1267650600228229401496703205376" },
    ],
  },
  {
    id: "divisors", title: "약수",
    task: "1 이상의 수를 입력받아 약수를 작은 수부터 공백으로 띄워 출력하세요.",
    hint: "나머지가 0이면 약수입니다. 1부터 그 수까지 차례로 나눠 보세요.",
    cases: [
      { input: ["12"], output: "1 2 3 4 6 12" },
      { input: ["1"], output: "1" },
      { input: ["7"], output: "1 7" },
      { input: ["36"], output: "1 2 3 4 6 9 12 18 36" },
    ],
  },
  {
    id: "prime", title: "소수",
    task: "2 이상의 수를 입력받아 소수면 1, 아니면 0을 출력하세요.",
    hint: "약수가 몇 개인지 세어 보세요. 소수는 딱 두 개입니다.",
    cases: [
      { input: ["7"], output: "1" },
      { input: ["2"], output: "1" },
      { input: ["4"], output: "0" },
      { input: ["9"], output: "0" },
      { input: ["97"], output: "1" },
      { input: ["91"], output: "0" },
    ],
  },
  {
    id: "abs", title: "절댓값",
    task: "수 하나를 입력받아 절댓값을 출력하세요.",
    hint: "크기를 비교하는 기호는 없지만 나머지는 항상 0 이상입니다. x를 x×x+1로 나눈 나머지는 x가 0 이상이면 x 그대로이고, 음수면 달라집니다.",
    cases: [{ input: ["-7"], output: "7" }, { input: ["7"], output: "7" }, { input: ["0"], output: "0" }, { input: ["-1000"], output: "1000" }],
  },
  {
    id: "max", title: "더 큰 수",
    task: "두 수를 입력받아 더 큰 수를 출력하세요. 같으면 그 수를 출력합니다.",
    hint: "두 수의 차가 0 이상인지 알아내면 됩니다. 절댓값에서 쓴 방법을 떠올려 보세요.",
    cases: [
      { input: ["3", "8"], output: "8" },
      { input: ["8", "3"], output: "8" },
      { input: ["5", "5"], output: "5" },
      { input: ["-2", "-9"], output: "-2" },
      { input: ["-4", "1"], output: "1" },
    ],
  },
  {
    id: "digit-sum", title: "자릿수 합",
    task: "0 이상의 수를 입력받아 각 자리 숫자를 모두 더한 값을 출력하세요.",
    hint: "10으로 나눈 나머지는 맨 끝 자리이고, 몫은 끝자리를 뗀 수입니다.",
    cases: [{ input: ["1234"], output: "10" }, { input: ["0"], output: "0" }, { input: ["9"], output: "9" }, { input: ["90807"], output: "24" }],
  },
  {
    id: "reverse-digits", title: "숫자 뒤집기",
    task: "1 이상의 수를 입력받아 숫자를 거꾸로 뒤집은 수를 출력하세요. 120은 21이 됩니다.",
    hint: "답에 10을 곱하고 맨 끝 자리를 더하는 일을 반복하세요.",
    cases: [{ input: ["123"], output: "321" }, { input: ["120"], output: "21" }, { input: ["7"], output: "7" }, { input: ["90210"], output: "1209" }],
  },
  {
    id: "binary", title: "이진수",
    task: "1 이상의 수를 입력받아 이진수로 출력하세요. 0과 1로 씁니다.",
    hint: "2로 나눈 나머지를 스택에 쌓으면 꺼낼 때 순서가 뒤집힙니다. 몇 개를 쌓았는지 세어 두세요.",
    cases: [{ input: ["10"], output: "1010" }, { input: ["1"], output: "1" }, { input: ["8"], output: "1000" }, { input: ["1213"], output: "10010111101" }],
  },
  {
    id: "fizzbuzz", title: "피즈버즈",
    task: "1 이상의 수 n을 입력받아 1부터 n까지 한 줄에 하나씩 출력하세요. 3의 배수면 F, 5의 배수면 B, 둘 다면 FB를 숫자 대신 출력합니다.",
    hint: "F는 70번, B는 66번 문자입니다. 숫자를 출력해야 하는지를 변수에 담아 두세요.",
    cases: [
      { input: ["5"], output: "1\n2\nF\n4\nB" },
      { input: ["1"], output: "1" },
      { input: ["15"], output: "1\n2\nF\n4\nB\nF\n7\n8\nF\nB\n11\nF\n13\n14\nFB" },
      { input: ["31"], output: "1\n2\nF\n4\nB\nF\n7\n8\nF\nB\n11\nF\n13\n14\nFB\n16\n17\nF\n19\nB\nF\n22\n23\nF\nB\n26\nF\n28\n29\nFB\n31" },
    ],
  },
  {
    id: "collatz", title: "콜라츠",
    task: "1 이상의 수를 입력받아 짝수면 2로 나누고, 홀수면 3을 곱해 1을 더합니다. 1이 될 때까지 나오는 수를 처음 수부터 공백으로 띄워 모두 출력하세요.",
    hint: "계산하기 전의 수를 따로 담아 두면, 짝수인지와 1인지를 나중에도 확인할 수 있습니다.",
    cases: [
      { input: ["6"], output: "6 3 10 5 16 8 4 2 1" },
      { input: ["1"], output: "1" },
      { input: ["8"], output: "8 4 2 1" },
      { input: ["27"], output: "27 82 41 124 62 31 94 47 142 71 214 107 322 161 484 242 121 364 182 91 274 137 412 206 103 310 155 466 233 700 350 175 526 263 790 395 1186 593 1780 890 445 1336 668 334 167 502 251 754 377 1132 566 283 850 425 1276 638 319 958 479 1438 719 2158 1079 3238 1619 4858 2429 7288 3644 1822 911 2734 1367 4102 2051 6154 3077 9232 4616 2308 1154 577 1732 866 433 1300 650 325 976 488 244 122 61 184 92 46 23 70 35 106 53 160 80 40 20 10 5 16 8 4 2 1" },
    ],
  },
  {
    id: "pyramid", title: "피라미드",
    task: "1 이상의 수 n을 입력받아 *로 n층 피라미드를 출력하세요. 맨 아래층은 왼쪽 공백 없이 시작합니다.",
    hint: "i번째 층은 공백이 n-i개, 별이 2i-1개입니다. 맨 아래층은 공백이 0개라는 점을 조심하세요. *은 42번 문자입니다.",
    cases: [
      { input: ["3"], output: "  *\n ***\n*****" },
      { input: ["1"], output: "*" },
      { input: ["6"], output: "     *\n    ***\n   *****\n  *******\n *********\n***********" },
    ],
  },
  {
    id: "primes", title: "소수 모으기",
    task: "2 이상의 수를 입력받아 그 수까지의 소수를 작은 수부터 공백으로 띄워 출력하세요.",
    hint: "소수 과제의 코드를 반복문 안에 넣어 보세요. 개수를 세는 변수는 매번 0으로 되돌려야 합니다.",
    cases: [{ input: ["10"], output: "2 3 5 7" }, { input: ["2"], output: "2" }, { input: ["30"], output: "2 3 5 7 11 13 17 19 23 29" }],
  },
  {
    id: "factorize", title: "소인수분해",
    task: "2 이상의 수를 입력받아 소인수를 작은 수부터 공백으로 띄워 출력하세요. 같은 소인수는 나누어지는 만큼 반복합니다.",
    hint: "2부터 나눠 봅니다. 나누어떨어지면 출력하고 나눈 몫으로 바꾸고, 아니면 다음 수로 넘어가세요. 1이 되면 끝입니다.",
    cases: [{ input: ["12"], output: "2 2 3" }, { input: ["2"], output: "2" }, { input: ["360"], output: "2 2 2 3 3 5" }, { input: ["97"], output: "97" }],
  },
  {
    id: "game-369", title: "369 게임",
    task: "1 이상 99 이하의 수 n을 입력받아 1부터 n까지 공백으로 띄워 출력하세요. 3, 6, 9가 들어간 수는 숫자 대신 그 개수만큼 짝을 출력합니다. 33은 짝짝입니다.",
    hint: "십의 자리와 일의 자리를 따로 확인하세요. 3으로 나누어떨어져도 0이면 박수를 치지 않습니다. 짝은 51677번 문자입니다.",
    cases: [
      { input: ["10"], output: "1 2 짝 4 5 짝 7 8 짝 10" },
      { input: ["2"], output: "1 2" },
      { input: ["39"], output: "1 2 짝 4 5 짝 7 8 짝 10 11 12 짝 14 15 짝 17 18 짝 20 21 22 짝 24 25 짝 27 28 짝 짝 짝 짝 짝짝 짝 짝 짝짝 짝 짝 짝짝" },
      { input: ["99"], output: "1 2 짝 4 5 짝 7 8 짝 10 11 12 짝 14 15 짝 17 18 짝 20 21 22 짝 24 25 짝 27 28 짝 짝 짝 짝 짝짝 짝 짝 짝짝 짝 짝 짝짝 40 41 42 짝 44 45 짝 47 48 짝 50 51 52 짝 54 55 짝 57 58 짝 짝 짝 짝 짝짝 짝 짝 짝짝 짝 짝 짝짝 70 71 72 짝 74 75 짝 77 78 짝 80 81 82 짝 84 85 짝 87 88 짝 짝 짝 짝 짝짝 짝 짝 짝짝 짝 짝 짝짝" },
    ],
  },
  {
    id: "sort-three", title: "세 수 줄 세우기",
    task: "세 수를 입력받아 작은 수부터 공백으로 띄워 출력하세요.",
    hint: "이웃한 두 수를 비교해 순서가 틀렸으면 바꿉니다. 첫째와 둘째, 둘째와 셋째, 다시 첫째와 둘째를 비교하면 됩니다.",
    cases: [
      { input: ["3", "1", "2"], output: "1 2 3" },
      { input: ["1", "2", "3"], output: "1 2 3" },
      { input: ["9", "5", "-4"], output: "-4 5 9" },
      { input: ["2", "2", "1"], output: "1 2 2" },
      { input: ["0", "-1", "0"], output: "-1 0 0" },
    ],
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
