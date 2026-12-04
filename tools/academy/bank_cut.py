# © 2026 AO17 командасы. All Rights Reserved.
"""«Build a Bank» эталондарын кезеңге қарай кесу: bank_ref/*.cpp|java ішіндегі //#if N, //#if N-M ... //#end блоктары."""
import re

COND = re.compile(r"^\s*//#if (\d)(?:-(\d))?\s*$")
END = re.compile(r"^\s*//#end\s*$")


def cut(src, stage):
    out, stack = [], []
    for ln in src.split("\n"):
        m = COND.match(ln)
        if m:
            lo, hi = int(m.group(1)), int(m.group(2) or 9)
            stack.append(lo <= stage <= hi)
            continue
        if END.match(ln):
            if not stack:
                raise ValueError("//#end без //#if")
            stack.pop()
            continue
        if all(stack):
            out.append(ln)
    if stack:
        raise ValueError("жабылмаған //#if")
    text = "\n".join(out)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"\{\n\n", "{\n", text)
    return text.strip("\n") + "\n"
