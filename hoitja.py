#!/usr/bin/env python3
"""Hoitja 인터프리터.

사용법:
    python3 hoitja.py 파일.hoitja
    python3 hoitja.py -c '허잇짜호잇자 호잇짜!'
"""
import argparse
import os
import re
import sys
import unicodedata

CATCHPHRASE = "왜 나를 낳아..?"
ERRORS = {
    "symbol": "문법 오류",
    "name": "낳음 오류",
    "loop": "반복문 오류",
    "undefined": "변수 오류",
    "stack": "빈 스택 오류",
    "zero": "0 나눗셈 오류",
    "input": "입력 오류",
    "char": "문자 오류",
}

ONE, ZERO = "허잇짜", "호잇자"
LOOP_START, LOOP_END = "오늘할것은", "원투데이하시나"
PRINT, READ, PEEK = "호잇짜!", "!짜잇호", "호잇짜잇호"
DUP, STORE = "개웃겨서", "낳음"
NEWLINE, SPACE, CHAR = "뿅", "폴짝", "입니다"

KEYWORDS = {LOOP_START, LOOP_END, PEEK, DUP, STORE, NEWLINE, SPACE, CHAR}
OPERATORS = set(".?;@~")

# 단어는 공백과 기호로만 나뉜다. !가 붙는 두 명령어는 단어 전체가 일치해야 한다.
TOKEN = re.compile(
    rf"(?P<skip>\s+|#[^\n]*)"
    rf"|(?P<bang>(?<!\w){PRINT}|{READ}(?!\w))"
    rf"|(?P<number>(?:{ONE}|{ZERO})+(?!\w))"
    rf"|(?P<word>\w+)"
    rf"|(?P<symbol>.)",
    re.DOTALL,
)


class HoitjaError(Exception):
    def __init__(self, kind, detail, pos):
        super().__init__(detail)
        self.kind, self.detail, self.pos = kind, detail, pos

    def format(self, source, filename=None):
        source = normalize(source)
        start = source.rfind("\n", 0, self.pos) + 1
        line = source[start:].split("\n", 1)[0].rstrip("\r")
        row, col = source.count("\n", 0, self.pos) + 1, self.pos - start
        # 한글은 터미널에서 두 칸을 차지하므로 ^ 위치를 너비로 맞춘다.
        pad = "".join(
            "\t" if c == "\t"
            else "  " if unicodedata.east_asian_width(c) in "WF"
            else " "
            for c in line[:col]
        )
        where = f"{row}:{col + 1}"
        if filename:
            where = f"{filename}:{where}"
        return "\n".join([
            f"도티: {CATCHPHRASE}",
            f"{ERRORS[self.kind]}: {self.detail} ({where})",
            f"    {line}",
            f"    {pad}^",
        ])


def normalize(source):
    # macOS 등에서 자모가 분리된 한글도 같은 글자로 취급한다.
    return unicodedata.normalize("NFC", source)


def parse(source):
    """소스 코드를 (명령, 값, 위치) 목록으로 바꾼다. 문법 오류는 실행 전에 모두 잡는다."""
    source = normalize(source)
    program, loops = [], []
    for match in TOKEN.finditer(source):
        kind, text, pos = match.lastgroup, match.group(), match.start()
        if kind == "skip":
            continue
        if kind == "number":
            bits = text.replace(ONE, "1").replace(ZERO, "0")
            program.append(("push", int(bits, 2), pos))
        elif kind == "bang" or text in OPERATORS:
            program.append((text, None, pos))
        elif kind == "symbol":
            raise HoitjaError("symbol", f"여기에 쓸 수 없는 기호입니다: '{text}'", pos)
        elif text == LOOP_START:
            loops.append((len(program), pos))
            program.append((text, None, pos))
        elif text == LOOP_END:
            if not loops:
                raise HoitjaError("loop", f"짝이 되는 '{LOOP_START}'이 없습니다", pos)
            program.append((text, loops.pop()[0], pos))
        elif text == STORE:
            if not program or program[-1][0] != "load":
                raise HoitjaError("name", f"'{STORE}' 바로 앞에 변수 이름이 필요합니다", pos)
            _, name, name_pos = program.pop()
            program.append((STORE, name, name_pos))
        elif text in KEYWORDS:
            program.append((text, None, pos))
        elif not text.isidentifier():
            raise HoitjaError("symbol", f"변수 이름으로 쓸 수 없습니다: '{text}'", pos)
        else:
            program.append(("load", text, pos))
    if loops:
        raise HoitjaError("loop", f"짝이 되는 '{LOOP_END}'가 없습니다", loops[-1][1])
    return program


def divide(a, b):
    """a = b * 몫 + 나머지, 0 <= 나머지 < |b| 를 만족하는 (몫, 나머지)."""
    remainder = a % abs(b)
    return (a - remainder) // b, remainder


def read_value(line):
    """입력 한 줄을 정수로 바꾼다. 정수가 아닌 문자 하나는 문자 번호로, 그 외에는 None."""
    text = normalize(line.rstrip("\r\n"))
    if re.fullmatch(r"[+-]?[0-9]+", text.strip()):
        return int(text)
    if len(text) != 1:  # 공백 한 칸은 그 자체로 문자다.
        text = text.strip()
    return ord(text) if len(text) == 1 and is_char(ord(text)) else None


def is_char(number):
    return 0 <= number <= 0x10FFFF and not 0xD800 <= number <= 0xDFFF


def run(source, stdin=None, stdout=None, stack=None):
    """코드를 실행하고 (스택, 변수)를 돌려준다."""
    stdin = sys.stdin if stdin is None else stdin
    stdout = sys.stdout if stdout is None else stdout
    stack = [] if stack is None else stack
    variables = {}
    program = parse(source)

    def need(count):
        if len(stack) < count:
            raise HoitjaError(
                "stack", f"스택에 값이 {count}개 필요한데 {len(stack)}개뿐입니다", pos)

    pc = 0
    while pc < len(program):
        op, arg, pos = program[pc]
        pc += 1
        if op == "push":
            stack.append(arg)
        elif op == "load":
            if arg not in variables:
                raise HoitjaError("undefined", f"지정되지 않은 변수입니다: '{arg}'", pos)
            stack.append(variables[arg])
        elif op == STORE:
            need(1)
            variables[arg] = stack.pop()
        elif op == "~":
            need(1)
            stack[-1] = -stack[-1]
        elif op in OPERATORS:
            need(2)
            if op in ";@" and stack[-1] == 0:
                raise HoitjaError("zero", "0으로 나눌 수 없습니다", pos)
            b, a = stack.pop(), stack.pop()
            if op == ".":
                stack.append(a + b)
            elif op == "?":
                stack.append(a * b)
            else:
                stack.append(divide(a, b)[op == "@"])
        elif op == PRINT:
            need(1)
            stdout.write(str(stack.pop()))
        elif op == PEEK:
            need(1)
            stdout.write(str(stack[-1]))
        elif op == NEWLINE:
            stdout.write("\n")
        elif op == SPACE:
            stdout.write(" ")
        elif op == CHAR:
            need(1)
            if not is_char(stack[-1]):
                raise HoitjaError("char", f"문자로 바꿀 수 없는 값입니다: {stack[-1]}", pos)
            stdout.write(chr(stack.pop()))
        elif op == DUP:
            need(1)
            stack.append(stack[-1])
        elif op == READ:
            stdout.flush()
            try:
                line = stdin.readline()
            except UnicodeDecodeError:
                raise HoitjaError("input", "UTF-8로 읽을 수 없는 입력입니다", pos) from None
            if not line:
                raise HoitjaError("input", "더 이상 입력이 없습니다", pos)
            value = read_value(line)
            if value is None:
                raise HoitjaError(
                    "input", f"정수나 문자 하나가 아닙니다: '{line.strip()}'", pos)
            stack.append(value)
        elif op == LOOP_END:
            need(1)
            if stack.pop() != 0:
                pc = arg
    return stack, variables


def main(argv=None):
    parser = argparse.ArgumentParser(description="Hoitja 인터프리터")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("file", nargs="?", help="실행할 Hoitja 파일")
    group.add_argument("-c", dest="code", help="바로 실행할 코드")
    args = parser.parse_args(argv)

    # 파이썬 3.11+의 정수 문자열 길이 제한(4300자리)을 푼다.
    if hasattr(sys, "set_int_max_str_digits"):
        sys.set_int_max_str_digits(0)
    # 윈도우에서 파이프로 연결해도 한글과 이모지가 깨지지 않게 한다.
    for stream in (sys.stdin, sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")

    source, filename = args.code, None
    if source is None:
        filename = args.file
        try:
            with open(filename, encoding="utf-8-sig") as file:
                source = file.read()
        except (OSError, UnicodeDecodeError) as error:
            print(f"파일을 읽을 수 없습니다: {filename} ({error})", file=sys.stderr)
            return 2
    try:
        run(source)
        sys.stdout.flush()
    except HoitjaError as error:
        sys.stdout.flush()
        print("\n" + error.format(source, filename), file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130
    except BrokenPipeError:
        # `| head`처럼 받는 쪽이 먼저 끝난 경우. 종료할 때 다시 쓰지 않도록 막는다.
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
