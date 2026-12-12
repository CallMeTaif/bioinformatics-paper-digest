"""One-off: add key terms to already-published papers that don't have them yet.

The full text isn't stored, so the source is the paper's abstract plus its
summary; the "must appear in the text" guardrail applies to that source.
Only papers missing key terms are touched; everything else is left as-is.

Usage:  python -m pipeline.add_key_terms            # all papers missing key terms
        python -m pipeline.add_key_terms <slug>     # one paper
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from .llm import get_keyterms
from .llm.base import SUMMARY_FIELDS

PAPERS = Path(__file__).resolve().parents[1] / "web" / "src" / "data" / "papers.json"


def source_text(r: dict) -> str:
    s = r.get("summary") or {}
    parts = [r.get("abstract") or ""] + [s.get(f, "") for f in SUMMARY_FIELDS]
    return "\n".join(p for p in parts if p)


def main() -> None:
    only = sys.argv[1] if len(sys.argv) > 1 else None
    data = json.loads(PAPERS.read_text())
    kt = get_keyterms(force_real=True)
    print(f"key terms model: {kt.name}:{kt.model}\n")
    done = 0
    for r in data:
        if r.get("status") != "published":
            continue
        if only and r.get("slug") != only:
            continue
        if not only and r.get("key_terms"):
            continue
        try:
            terms = kt.extract(title=r["title"], text=source_text(r))
        except Exception as e:  # noqa: BLE001
            print(f"  ✗ {r['title'][:60]} — {type(e).__name__}: {str(e)[:80]}")
            continue
        r["key_terms"] = terms
        done += 1
        print(f"  ✓ {len(terms)} terms — {r['title'][:60]}")
    PAPERS.write_text(json.dumps(data, indent=2, ensure_ascii=False))
    print(f"\nupdated {done} paper(s)")


if __name__ == "__main__":
    main()
