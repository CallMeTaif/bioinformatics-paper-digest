"""Key terms: 3–5 technical terms a non-specialist needs to follow a summary,
each with a short plain-language definition. Shown as a "Key terms" box on the
paper page.

Deliberately separate from the 7-section summary: the definitions explain general
meaning rather than report the paper's findings, so they are not part of what the
faithfulness verifier checks — and a failure here never blocks publishing.
Guardrail: a term is kept only if it actually appears in the paper's text.
"""
from __future__ import annotations

import re
from typing import Optional, Protocol

from ._retry import with_retries

MAX_TERMS = 5
MAX_DEF_CHARS = 220

KEYTERMS_PROMPT = """You help non-specialist readers follow a summary of a research paper.

From the paper text below, choose the {lo}–{hi} technical terms (methods, molecules,
techniques, or field-specific concepts) a reader most needs explained to understand it.
Rules:
- Each term must appear word-for-word in the text below. Prefer the form used there
  (expand an acronym only if the expansion also appears).
- Skip everyday words and generic science words (e.g. "data", "analysis", "model").
- Give each a plain-language definition of what the term generally means in this
  field — at most 25 words. Do NOT state this paper's findings or numbers.

Return JSON: {{"key_terms": [{{"term": "...", "definition": "..."}}]}}

TITLE: {title}

TEXT:
{text}
"""


def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip().lower()


def clean_terms(raw: object, source_text: str, *, max_terms: int = MAX_TERMS) -> list[dict]:
    """Validate model output: keep well-formed, de-duplicated terms that occur in
    the source text, with trimmed definitions. Anything malformed is dropped."""
    if isinstance(raw, dict):
        raw = raw.get("key_terms", [])
    if not isinstance(raw, list):
        return []
    haystack = _norm(source_text)
    out, seen = [], set()
    for item in raw:
        if not isinstance(item, dict):
            continue
        term = str(item.get("term", "")).strip().strip(".:;,")
        definition = re.sub(r"\s+", " ", str(item.get("definition", ""))).strip()
        key = _norm(term)
        if not term or not definition or key in seen or len(term) > 80:
            continue
        if key not in haystack:          # guardrail: must appear in the paper
            continue
        if len(definition) > MAX_DEF_CHARS:
            definition = definition[: MAX_DEF_CHARS - 1].rsplit(" ", 1)[0] + "…"
        seen.add(key)
        out.append({"term": term, "definition": definition})
        if len(out) >= max_terms:
            break
    return out


class KeyTermExtractor(Protocol):
    name: str
    model: str

    def extract(self, *, title: str, text: str) -> list[dict]:
        ...


class MockKeyTerms:
    """Offline / DRY_RUN stand-in: produces no terms."""
    name, model = "mock", "mock"

    def extract(self, *, title: str, text: str) -> list[dict]:
        return []


class GeminiKeyTerms:
    def __init__(self, *, api_key: str, model: str):
        if not api_key:
            raise ValueError("GEMINI_API_KEY is required for key terms")
        from google import genai  # type: ignore
        from google.genai import types  # type: ignore

        # Pin v1beta — newer SDKs default to v1, where current models/aliases 404.
        self._client = genai.Client(api_key=api_key, http_options=types.HttpOptions(api_version="v1beta"))
        self.name = "google"
        self.model = model

    def extract(self, *, title: str, text: str) -> list[dict]:
        from google.genai import types  # type: ignore
        from .gemini import _parse_json_object

        body = text[:60_000]
        prompt = KEYTERMS_PROMPT.format(lo=3, hi=MAX_TERMS, title=title, text=body)
        schema = types.Schema(
            type=types.Type.OBJECT,
            properties={"key_terms": types.Schema(
                type=types.Type.ARRAY,
                items=types.Schema(
                    type=types.Type.OBJECT,
                    properties={"term": types.Schema(type=types.Type.STRING),
                                "definition": types.Schema(type=types.Type.STRING)},
                    required=["term", "definition"],
                ),
            )},
            required=["key_terms"],
        )
        resp = with_retries(
            lambda: self._client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=schema,
                    temperature=0.2,
                    http_options=types.HttpOptions(timeout=120_000, api_version="v1beta"),
                ),
            ),
            what="keyterms",
        )
        data: Optional[object] = getattr(resp, "parsed", None)
        if not isinstance(data, dict):
            data = _parse_json_object(resp.text or "")
        return clean_terms(data, f"{title}\n{text}")
