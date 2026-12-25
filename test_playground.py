"""웹 플레이그라운드(docs/)의 인터프리터가 hoitja.py와 똑같이 동작하는지 비교한다. Node.js가 필요하다."""
import io
import json
import random
import re
import shutil
import subprocess
import unittest
from pathlib import Path

import hoitja

ROOT = Path(__file__).parent
DRIVER = r"""
const Hoitja = require("./docs/hoitja.js");
const cases = JSON.parse(require("fs").readFileSync(0, "utf8"));
console.log(JSON.stringify(cases.map(({ source, lines }) => {
  let machine;
  try {
    machine = new Hoitja.Machine(source);
    for (let status = "ok"; status !== "done";) {
      status = machine.step();
      if (status === "input") {
        if (!lines.length) return ["input", null, machine.output];
        machine.supply(lines.shift());
      }
    }
    return ["ok", machine.stack.map(String), machine.output];
  } catch (error) {
    if (!(error instanceof Hoitja.HoitjaError)) throw error;
    const at = error.where(Hoitja.normalize(source));
    return [error.kind, `${error.detail} (${at})`, machine?.output ?? ""];
  }
})));
"""
WORDS = ("허잇짜 호잇자 허잇짜호잇자 허잇짜허잇짜허잇짜 . ? ; @ ~ 개웃겨서 호잇짜! 호잇짜잇호 !짜잇호 뿅 폴짝 "
         "입니다 도티 잠뜰").split() + ["도티 낳음", "잠뜰 낳음"]
ODD = ["낳음", "오늘할것은", "원투데이하시나", "저기", "지나간다!", "숨어숨어!", "지나간다", "!", "+", "3도티",
       "뿅뿅이", "호잇짜", "# 설명", "🟨", "\n"]
LINES = ["3", "-7", "A", "가", " ", "잠뜰", "", " +5 ", "🟨", "1.5"]


GRADER = """
const Hoitja = require("./docs/hoitja.js");
const { CHALLENGES, grade } = require("./docs/challenges.js");
"""


def with_numbers(source):
    """읽기 쉽게 십진수로 쓴 답안을 허잇짜와 호잇자로 바꾼다."""
    return re.sub(r"[0-9]+", lambda m: bin(int(m[0]))[2:].replace("1", "허잇짜").replace("0", "호잇자"), source)


# 도전 과제의 모범 답안. 순서는 docs/challenges.js와 같다.
SOLUTIONS = {name: with_numbers(source) for name, source in {
    "five": "5 호잇짜!",
    "plus-one": "!짜잇호 1. 호잇짜!",
    "square": "!짜잇호 개웃겨서? 호잇짜!",
    "minus": "!짜잇호 !짜잇호~. 호잇짜!",
    "reverse": "!짜잇호 !짜잇호 호잇짜! 폴짝 호잇짜!",
    "next-letter": "!짜잇호 1. 입니다",
    "odd": "!짜잇호 2@ 호잇짜!",
    "sum-product": "!짜잇호 도티 낳음 !짜잇호 잠뜰 낳음 도티 잠뜰. 호잇짜! 폴짝 도티 잠뜰? 호잇짜!",
    "countdown": "!짜잇호 오늘할것은 호잇짜잇호 폴짝 1~. 개웃겨서 원투데이하시나",
    "sum-to": "!짜잇호 수 낳음 0 오늘할것은 수. 수 1~. 수 낳음 수 원투데이하시나 호잇짜!",
    "zero": "0 답 낳음 저기 !짜잇호 지나간다! 1 답 낳음 숨어숨어! 답 호잇짜!",
    "equal": "0 답 낳음 저기 !짜잇호 !짜잇호~. 지나간다! 1 답 낳음 숨어숨어! 답 호잇짜!",
    "upper": "!짜잇호 32~. 입니다",
    "until-zero": "0 합 낳음 오늘할것은 !짜잇호 수 낳음 합 수. 합 낳음 수 원투데이하시나 합 호잇짜!",
    "safe-countdown": """
        !짜잇호 수 낳음 0 영 낳음 저기 수 지나간다! 1 영 낳음 숨어숨어! 저기 영 지나간다! 오늘할것은 수 호잇짜! 폴짝 수 1~. 수 낳음 수
        원투데이하시나 숨어숨어!
        """,
    "power": """
        !짜잇호 밑 낳음 !짜잇호 수 낳음 1 답 낳음 0 영 낳음 저기 수 지나간다! 1 영 낳음 숨어숨어! 저기 영 지나간다! 오늘할것은 답 밑? 답 낳음
        수 1~. 수 낳음 수 원투데이하시나 숨어숨어! 답 호잇짜!
        """,
    "divisors": "!짜잇호 수 낳음 0 약수 낳음 오늘할것은 약수 1. 약수 낳음 저기 수 약수@ 지나간다! 약수 호잇짜! 폴짝 숨어숨어! 수 약수~. 원투데이하시나",
    "prime": """
        !짜잇호 수 낳음 0 약수 낳음 0 개수 낳음 오늘할것은 약수 1. 약수 낳음 저기 수 약수@ 지나간다! 개수 1. 개수 낳음 숨어숨어! 수 약수~.
        원투데이하시나 0 답 낳음 저기 개수 2~. 지나간다! 1 답 낳음 숨어숨어! 답 호잇짜!
        """,
    "abs": "!짜잇호 수 낳음 수~ 답 낳음 저기 수 수 수? 1.@ 수~. 지나간다! 수 답 낳음 숨어숨어! 답 호잇짜!",
    "max": "!짜잇호 도티 낳음 !짜잇호 답 낳음 도티 답~. 차 낳음 저기 차 차 차? 1.@ 차~. 지나간다! 도티 답 낳음 숨어숨어! 답 호잇짜!",
    "digit-sum": "!짜잇호 수 낳음 0 합 낳음 오늘할것은 합 수 10@. 합 낳음 수 10; 수 낳음 수 원투데이하시나 합 호잇짜!",
    "reverse-digits": "!짜잇호 수 낳음 0 답 낳음 오늘할것은 답 10? 수 10@. 답 낳음 수 10; 수 낳음 수 원투데이하시나 답 호잇짜!",
    "binary": """
        !짜잇호 수 낳음 0 개수 낳음 오늘할것은 수 2@ 수 2; 수 낳음 개수 1. 개수 낳음 수 원투데이하시나 오늘할것은 호잇짜! 개수 1~. 개수 낳음
        개수 원투데이하시나
        """,
    "fizzbuzz": """
        !짜잇호 끝 낳음 0 수 낳음 오늘할것은 수 1. 수 낳음 0 숫자 낳음 저기 수 3@ 지나간다! 70 입니다 1 숫자 낳음 숨어숨어! 저기 수 5@
        지나간다! 66 입니다 1 숫자 낳음 숨어숨어! 저기 숫자 지나간다! 수 호잇짜! 숨어숨어! 뿅 끝 수~. 원투데이하시나
        """,
    "collatz": """
        !짜잇호 수 낳음 오늘할것은 수 호잇짜! 폴짝 수 전 낳음 전 2; 수 낳음 저기 전 2@ 1~. 지나간다! 전 3? 1. 수 낳음 숨어숨어! 전
        1~. 원투데이하시나
        """,
    "pyramid": """
        !짜잇호 끝 낳음 0 줄 낳음 오늘할것은 줄 1. 줄 낳음 끝 줄~. 칸 낳음 0 영 낳음 저기 칸 지나간다! 1 영 낳음 숨어숨어! 저기 영
        지나간다! 오늘할것은 폴짝 칸 1~. 칸 낳음 칸 원투데이하시나 숨어숨어! 줄 2? 1~. 별 낳음 오늘할것은 42 입니다 별 1~. 별 낳음 별
        원투데이하시나 뿅 끝 줄~. 원투데이하시나
        """,
    "primes": """
        !짜잇호 끝 낳음 1 수 낳음 오늘할것은 수 1. 수 낳음 0 약수 낳음 0 개수 낳음 오늘할것은 약수 1. 약수 낳음 저기 수 약수@ 지나간다! 개수
        1. 개수 낳음 숨어숨어! 수 약수~. 원투데이하시나 저기 개수 2~. 지나간다! 수 호잇짜! 폴짝 숨어숨어! 끝 수~. 원투데이하시나
        """,
    "factorize": """
        !짜잇호 수 낳음 2 약수 낳음 오늘할것은 저기 수 약수@ 지나간다! 약수 호잇짜! 폴짝 수 약수; 수 낳음 약수 1~. 약수 낳음 숨어숨어! 약수
        1. 약수 낳음 수 1~. 원투데이하시나
        """,
    "game-369": """
        !짜잇호 끝 낳음 0 수 낳음 오늘할것은 수 1. 수 낳음 1 보통 낳음 수 10; 자리 낳음 저기 자리 3@ 지나간다! 0 영 낳음 저기 자리
        지나간다! 1 영 낳음 숨어숨어! 저기 영 지나간다! 51677 입니다 0 보통 낳음 숨어숨어! 숨어숨어! 수 10@ 자리 낳음 저기 자리 3@
        지나간다! 0 영 낳음 저기 자리 지나간다! 1 영 낳음 숨어숨어! 저기 영 지나간다! 51677 입니다 0 보통 낳음 숨어숨어! 숨어숨어! 저기 보통
        1~. 지나간다! 수 호잇짜! 숨어숨어! 폴짝 끝 수~. 원투데이하시나
        """,
    "sort-three": """
        !짜잇호 가 낳음 !짜잇호 나 낳음 !짜잇호 다 낳음 나 가~. 차 낳음 나 작 낳음 가 큰 낳음 저기 차 차 차? 1.@ 차~. 지나간다! 가 작
        낳음 나 큰 낳음 숨어숨어! 작 가 낳음 큰 나 낳음 다 나~. 차 낳음 다 작 낳음 나 큰 낳음 저기 차 차 차? 1.@ 차~. 지나간다! 나 작
        낳음 다 큰 낳음 숨어숨어! 작 나 낳음 큰 다 낳음 나 가~. 차 낳음 나 작 낳음 가 큰 낳음 저기 차 차 차? 1.@ 차~. 지나간다! 가 작
        낳음 나 큰 낳음 숨어숨어! 작 가 낳음 큰 나 낳음 가 호잇짜! 폴짝 나 호잇짜! 폴짝 다 호잇짜!
        """,
}.items()}


def python_result(case):
    out = io.StringIO()
    stdin = io.StringIO("".join(line + "\n" for line in case["lines"]))
    try:
        stack, _ = hoitja.run(case["source"], stdin, out)
        return ["ok", [str(n) for n in stack], out.getvalue()]
    except hoitja.HoitjaError as error:
        if error.detail == "더 이상 입력이 없습니다":
            return ["input", None, out.getvalue()]
        where = error.format(case["source"]).split("\n")[1].split(": ", 1)[1]
        return [error.kind, where, out.getvalue()]


def random_program(rng, depth=0):
    parts = []
    for _ in range(rng.randint(1, 12)):
        roll = rng.random()
        if roll < 0.03:
            parts.append(rng.choice(ODD))
        elif roll < 0.12 and depth < 2:
            count, body = f"카운터{depth}", random_program(rng, depth + 1)
            parts.append(f"허잇짜호잇자 {count} 낳음 오늘할것은 {body} "
                         f"{count} 허잇짜~. {count} 낳음 {count} 원투데이하시나")
        elif roll < 0.22 and depth < 3:
            test, body = rng.choice(["", "호잇자", "도티", "개웃겨서"]), random_program(rng, depth + 1)
            parts.append(f"저기 {test} 지나간다! {body} 숨어숨어!")
        else:
            parts.append(rng.choice(WORDS))
    return rng.choice([" ", " ", "\n", "  "]).join(parts)


@unittest.skipUnless(shutil.which("node"), "Node.js가 없어 건너뜀")
class PlaygroundTest(unittest.TestCase):
    def node(self, script, data=None):
        result = subprocess.run(["node", "-e", script], cwd=ROOT, input=json.dumps(data),
                                capture_output=True, encoding="utf-8")
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def test_same_as_python(self):
        rng = random.Random(1213)
        cases = [{"source": path.read_text(encoding="utf-8"), "lines": ["12", "18"]}
                 for path in sorted((ROOT / "examples").glob("*.hoitja"))]
        for _ in range(3000):
            seed = "허잇짜 허잇짜호잇자허잇짜 " if rng.random() < 0.7 else ""
            cases.append({"source": seed + random_program(rng),
                          "lines": [rng.choice(LINES) for _ in range(rng.randint(0, 6))]})
        kinds = set()
        for case, actual in zip(cases, self.node(DRIVER, cases)):
            expected = python_result(case)
            kinds.add(expected[0])
            self.assertEqual(actual, expected, case)
        self.assertEqual(kinds, {"ok", *hoitja.ERRORS})

    def test_step_back(self):
        """끝까지(또는 오류까지) 간 뒤 한 걸음씩 되돌리면 지나온 상태가 그대로 나온다."""
        rng = random.Random(1213)
        cases = [{"source": "허잇짜 허잇짜호잇자 " + random_program(rng), "lines": LINES[:4]} for _ in range(500)]
        mismatches = self.node(r"""
            const Hoitja = require("./docs/hoitja.js");
            const state = (m) => [m.pc, m.steps, m.output, m.stack.map(String), [...m.variables].map(String)].join("|");
            const bad = [];
            for (const { source, lines } of JSON.parse(require("fs").readFileSync(0, "utf8"))) {
              let machine;
              try { machine = new Hoitja.Machine(source); } catch { continue; }
              const seen = [state(machine)];
              try {
                for (let status = "ok"; status !== "done";) {
                  status = machine.step();
                  if (status !== "input") seen.push(state(machine));
                  else if (lines.length) machine.supply(lines.shift());
                  else break;
                }
              } catch (error) { if (!(error instanceof Hoitja.HoitjaError)) throw error; }
              do { if (seen.pop() !== state(machine)) { bad.push(source); break; } } while (machine.back());
              if (seen.length) bad.push(source);
            }
            console.log(JSON.stringify(bad));
        """, cases)
        self.assertEqual(mismatches, [])

    def test_printer(self):
        for text in ("안녕 도티", "# 🟨!", "7"):
            code = self.node('const H = require("./docs/hoitja.js");'
                             f"console.log(JSON.stringify(H.printer({json.dumps(text)})))")
            out = io.StringIO()
            hoitja.run(code, io.StringIO(), out)
            self.assertEqual(out.getvalue(), text)

    def test_challenges(self):
        """모범 답안이 통과하고, 답안을 조금씩 망가뜨리면 떨어지는지 확인한다."""
        for challenge in self.node(GRADER + "console.log(JSON.stringify(CHALLENGES))"):
            for case in challenge["cases"]:
                out = io.StringIO()
                stdin = io.StringIO("".join(line + "\n" for line in case["input"]))
                hoitja.run(SOLUTIONS[challenge["id"]], stdin, out)
                self.assertEqual(out.getvalue().rstrip(), case["output"], challenge["id"])
        results = self.node(GRADER + r"""
            const solutions = JSON.parse(require("fs").readFileSync(0, "utf8"));
            const run = (c, source) => grade(Hoitja, c, source);
            console.log(JSON.stringify(CHALLENGES.map((c) => ({
              id: c.id,
              right: run(c, solutions[c.id]).ok,
              empty: run(c, "").ok,
              fixed: c.cases[0].input.length > 0 && run(c, Hoitja.printer(c.cases[0].output)).ok,
              more: run(c, solutions[c.id] + " !짜잇호").reason,
              loop: run(c, "오늘할것은 허잇짜 원투데이하시나").reason,
              error: run(c, "호잇짜!").error?.kind,
            }))));
        """, SOLUTIONS)
        self.assertEqual([r["id"] for r in results], list(SOLUTIONS))
        for r in results:
            self.assertEqual((r["right"], r["empty"], r["fixed"], r["error"]), (True, False, False, "stack"), r)
            self.assertTrue(r["more"] and r["loop"], r)

    def test_examples_match_files(self):
        examples = self.node('console.log(JSON.stringify(require("./docs/examples.js")))')
        files = {path.name: path.read_text(encoding="utf-8")
                 for path in (ROOT / "examples").glob("*.hoitja")}
        self.assertEqual({e["file"]: e["code"] for e in examples}, files)

    def test_literal(self):
        values = [0, 1, 10, -7, 0xAC00]
        codes = self.node('const H = require("./docs/hoitja.js");'
                          f'console.log(JSON.stringify({values}.map((n) => H.literal(BigInt(n)))))')
        self.assertEqual([hoitja.run(code)[0] for code in codes], [[n] for n in values])


if __name__ == "__main__":
    unittest.main()
