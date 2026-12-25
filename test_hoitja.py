import io
import re
import subprocess
import sys
import tempfile
import unicodedata
import unittest
from pathlib import Path

import hoitja

ROOT = Path(__file__).parent
README = (ROOT / "README.md").read_text(encoding="utf-8")


def execute(source, stack=(), text=""):
    """(출력, 스택, 변수)를 돌려준다."""
    out = io.StringIO()
    result, variables = hoitja.run(source, io.StringIO(text), out, list(stack))
    return out.getvalue(), result, variables


def cli(*args, text=""):
    return subprocess.run([sys.executable, str(ROOT / "hoitja.py"), *args],
                          input=text, capture_output=True, encoding="utf-8")


def readme_steps(block):
    """예제를 (코드, {주석 이름: 값}) 단계로 나눈다. 코드 없는 첫 단계는 시작 상태다."""
    steps = [([], {})]
    for line in block.splitlines():
        note = re.match(r"# (스택|입력|출력|변수 \S+): (.*)", line)
        if note:
            steps[-1][1][note[1]] = note[2]
        elif steps[-1][1]:
            steps.append(([line], {}))
        else:
            steps[-1][0].append(line)
    return [("\n".join(code), notes) for code, notes in steps]


def readme_stack(text):
    return [int(n) for n in re.match(r"\[(.*?)\]", text)[1].split()]


class ReadmeTest(unittest.TestCase):
    def test_examples(self):
        blocks = re.findall(r"```python\n(.*?)```", README, re.S)
        self.assertGreater(len(blocks), 8)
        for block in blocks:
            if block.startswith("구구단"):
                continue
            stack = []
            for code, notes in readme_steps(block):
                with self.subTest(code=code, notes=notes):
                    if not code:
                        stack = readme_stack(notes["스택"])
                        continue
                    out, stack, variables = execute(code, stack, notes.get("입력", ""))
                    self.assertEqual(out, notes.get("출력", "").replace("\\n", "\n"))
                    if "스택" in notes:
                        self.assertEqual(stack, readme_stack(notes["스택"]))
                    for name, value in notes.items():
                        if name.startswith("변수 "):
                            self.assertEqual(variables[name[3:]], int(value))

    def test_gugudan(self):
        expected = "".join(
            "".join(f"{i} {j} {i * j}\n" for j in range(1, 10)) + "\n" for i in range(1, 10))
        code = re.search(r"```python\n(구구단\n.*?)```", README, re.S)[1]
        example = (ROOT / "examples/gugudan.hoitja").read_text(encoding="utf-8")
        for source in (code, example):
            self.assertEqual(execute(source)[:2], (expected, []))

    def test_error_table(self):
        for name in hoitja.ERRORS.values():
            self.assertIn(f"\n| {name} | ", README)


class RuleTest(unittest.TestCase):
    def test_words_split_on_whitespace_and_symbols(self):
        self.assertEqual(execute("뿅뿅이 낳음 뿅뿅이", [7]), ("", [7], {"뿅뿅이": 7}))
        self.assertEqual(execute("허잇짜도티 낳음", [7])[2], {"허잇짜도티": 7})
        self.assertEqual(execute("허잇짜~허잇짜")[1], [-1, 1])
        self.assertEqual(execute("허잇짜\n허잇짜")[1], [1, 1])

    def test_bang_commands(self):
        self.assertEqual(execute("호잇짜!!짜잇호", [7], "3\n")[:2], ("7", [3]))
        for source in ("도티호잇짜!", "!짜잇호도티", "호잇짜 !", "! 짜잇호", "도티지나간다!"):
            self.assertEqual(execute(source, [1])[:2], ("", [1]), source)

    def test_character_output(self):
        for char in "A\n가🟨":
            self.assertEqual(execute("입니다", [ord(char)])[:2], (char, []))
        for value in (-1, 0xD800, 0x110000):
            self.assert_error("char", "입니다", [value])

    def test_input_is_always_an_integer(self):
        for text, value in (("A", 65), ("가", 0xAC00), (unicodedata.normalize("NFD", "가"), 0xAC00),
                            (" ", 32), ("-", 45), (" a ", 97), ("7", 7), (" -12 ", -12)):
            with self.subTest(text=text):
                self.assertEqual(execute("!짜잇호", (), text + "\n")[1], [value])

    def test_unknown_text_is_ignored(self):
        for source in ("도티", "호잇짜", "허잇자", "+ - , ! # 🟨", "# 이것은, 설명 (입력)!"):
            self.assertEqual(execute(source, [3, 4])[:2], ("", [3, 4]), source)
        self.assertEqual(execute("# 호잇짜! 호잇짜!", [3, 4])[0], "43")
        # 모르는 기호는 없는 것과 같고, 이름은 지정된 뒤부터 값을 쌓는다.
        self.assertEqual(execute("도티 도티, 낳음 도티", [7]), ("", [7], {"도티": 7}))
        self.assertEqual(execute("3도티 낳음", [7])[2], {"3도티": 7})

    def test_condition(self):
        source = "저기 {} 지나간다! 허잇짜 숨어숨어! 허잇짜호잇자"
        self.assertEqual(execute(source.format("호잇자"))[1], [1, 2])
        for value in ("허잇짜", "허잇짜~"):
            self.assertEqual(execute(source.format(value))[1], [2])
        self.assertEqual(execute("저기 지나간다!! 뿅 숨어숨어!!", [0])[0], "\n")
        nested = "저기 도티 지나간다! 저기 잠뜰 지나간다! 허잇짜 숨어숨어! 허잇짜호잇자 숨어숨어!"
        for a, b, expected in ((0, 0, [1, 2]), (0, 5, [2]), (5, 0, []), (5, 5, [])):
            self.assertEqual(execute("잠뜰 낳음 도티 낳음 " + nested, [a, b])[1], expected)
        # 반복문 안의 조건문, 조건문 안의 반복문
        loop = "오늘할것은 저기 개웃겨서 허잇짜~. 지나간다! 뿅 숨어숨어! 허잇짜~. 개웃겨서 원투데이하시나"
        self.assertEqual(execute(loop, [3])[:2], ("\n", [0]))
        self.assertEqual(execute(f"저기 지나간다! {loop} 숨어숨어!", [3, 1])[:2], ("", [3]))

    def test_decomposed_hangul(self):
        source = unicodedata.normalize("NFD", "허잇짜 도티 낳음 도티 호잇짜!")
        self.assertEqual(execute(source)[0], "1")

    def test_division(self):
        for a in range(-9, 10):
            for b in (-4, -3, -1, 1, 3, 4):
                q, r = execute(";", [a, b])[1][0], execute("@", [a, b])[1][0]
                self.assertEqual(a, b * q + r)
                self.assertTrue(0 <= r < abs(b))

    def test_big_division_is_exact(self):
        self.assertEqual(execute(";", [10 ** 40 + 1, 10])[1], [10 ** 39])

    def test_nested_loops_and_sequential_loops(self):
        loop = "오늘할것은 뿅 허잇짜~. 개웃겨서 원투데이하시나 "
        self.assertEqual(execute(loop + "허잇짜허잇짜. " + loop, [2])[0], "\n" * 5)

    def test_gcd(self):
        source = (ROOT / "examples/gcd.hoitja").read_text(encoding="utf-8")
        for a, b, expected in ((12, 18, 6), (18, 12, 6), (7, 5, 1), (9, 9, 9)):
            self.assertEqual(execute(source, (), f"{a}\n{b}\n")[0], f"{expected}\n")

    def test_examples(self):
        def example(name, text=""):
            return execute((ROOT / f"examples/{name}.hoitja").read_text(encoding="utf-8"), (), text)[:2]

        numbers = [1, 1]
        while len(numbers) < 20:
            numbers.append(sum(numbers[-2:]))
        self.assertEqual(example("fibonacci"), (" ".join(map(str, numbers)) + " \n", []))
        self.assertEqual(example("factorial", "1\n"), ("1\n", []))
        self.assertEqual(example("factorial", "10\n"), ("3628800\n", []))
        self.assertEqual(example("stairs", "3\n"), ("🟨\n🟨🟨\n🟨🟨🟨\n", []))

    def assert_error(self, kind, source, stack=(), text=""):
        with self.subTest(source=source), self.assertRaises(hoitja.HoitjaError) as caught:
            execute(source, stack, text)
        self.assertEqual(caught.exception.kind, kind)
        return caught.exception

    def test_errors(self):
        for source in ("호잇짜!", "호잇짜잇호", "입니다", "개웃겨서", "도티 낳음", "~",
                       "오늘할것은 원투데이하시나",
                       "저기 지나간다! 숨어숨어!"):
            self.assert_error("stack", source)
        for source in ".?;@":
            self.assert_error("stack", source, [1])
        for source in ";@":
            self.assert_error("zero", source, [1, 0])
        for source in ("낳음", "허잇짜 낳음", "뿅 낳음", "입니다 낳음", "도티~낳음", "도티 낳음 낳음", "저기 낳음", "도티 저기 낳음"):
            self.assert_error("name", source, [1, 2])
        for source in ("오늘할것은", "원투데이하시나", "원투데이하시나 오늘할것은",
                       "저기", "지나간다!", "숨어숨어!", "저기 지나간다!", "저기 숨어숨어!",
                       "오늘할것은 저기 원투데이하시나 지나간다! 숨어숨어!",
                       "저기 오늘할것은 지나간다! 원투데이하시나 숨어숨어!",
                       "저기 지나간다! 오늘할것은 숨어숨어! 원투데이하시나"):
            self.assert_error("pair", source, [0])
        for text in ("", "\n", "도티\n", "1.5\n", "1 2\n"):
            self.assert_error("input", "!짜잇호", (), text)

    def test_syntax_errors_come_before_output(self):
        result = cli("-c", "허잇짜 호잇짜! 오늘할것은")
        self.assertEqual((result.returncode, result.stdout), (1, ""))


class CliTest(unittest.TestCase):
    def test_success(self):
        self.assertEqual(cli("-c", "!짜잇호 호잇짜!뿅", text="-12\n").stdout, "-12\n")
        result = cli(str(ROOT / "examples/gcd.hoitja"), text="12\n18\n")
        self.assertEqual((result.returncode, result.stdout, result.stderr), (0, "6\n", ""))

    def test_error_report(self):
        result = cli("-c", "허잇짜 호잇짜!\n뿅 호잇짜!")
        self.assertEqual((result.returncode, result.stdout), (1, "1\n"))
        example = re.search(r"```\n(도티: .*?)```", README, re.S)[1]
        self.assertEqual(result.stderr, "\n" + example)

    def test_error_report_names_the_file(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "오류.hoitja"
            path.write_text("뿅\n호잇짜!", encoding="utf-8")
            self.assertIn(f"0개뿐입니다 ({path}:2:1)\n", cli(str(path)).stderr)

    def test_hello(self):
        self.assertEqual(cli(str(ROOT / "examples/hello.hoitja")).stdout, "Hello, World!\n")

    def test_invalid_utf8_input(self):
        result = subprocess.run([sys.executable, str(ROOT / "hoitja.py"), "-c", "!짜잇호"],
                                input=b"\xff\n", capture_output=True)
        self.assertEqual(result.returncode, 1)
        self.assertIn("입력 오류", result.stderr.decode("utf-8"))

    def test_huge_numbers(self):
        # 2를 14번 제곱하면 4933자리
        result = cli("-c", "허잇짜호잇자 " + "개웃겨서? " * 14 + "호잇짜!")
        self.assertEqual((result.returncode, len(result.stdout)), (0, 4933))

    def test_missing_file(self):
        self.assertEqual(cli("없는파일.hoitja").returncode, 2)


if __name__ == "__main__":
    unittest.main()
