"""Key-term output validation: the guardrail that keeps only real, in-text terms."""
from pipeline.llm.keyterms import clean_terms

SRC = "We profiled cells with scRNA-seq and called variants against GRCh38 using DeepVariant."


def test_keeps_terms_that_appear_in_text():
    raw = {"key_terms": [
        {"term": "scRNA-seq", "definition": "Sequencing RNA from individual cells."},
        {"term": "DeepVariant", "definition": "A deep-learning variant caller."},
    ]}
    out = clean_terms(raw, SRC)
    assert [t["term"] for t in out] == ["scRNA-seq", "DeepVariant"]


def test_drops_terms_not_in_text_and_duplicates():
    raw = {"key_terms": [
        {"term": "CRISPR", "definition": "Not in the text, so must be dropped."},
        {"term": "GRCh38", "definition": "The current human reference genome."},
        {"term": "grch38", "definition": "Duplicate, case-insensitive."},
    ]}
    assert [t["term"] for t in clean_terms(raw, SRC)] == ["GRCh38"]


def test_rejects_malformed_and_caps_count_and_length():
    raw = {"key_terms": [
        "not a dict", {"term": "", "definition": "x"}, {"term": "scRNA-seq", "definition": ""},
        {"term": "variants", "definition": "word " * 100},
    ]}
    out = clean_terms(raw, SRC)
    assert len(out) == 1 and len(out[0]["definition"]) <= 220
    many = {"key_terms": [{"term": w, "definition": "d"} for w in SRC.replace(".", "").split()]}
    assert len(clean_terms(many, SRC)) == 5


def test_handles_garbage():
    assert clean_terms(None, SRC) == []
    assert clean_terms("oops", SRC) == []
    assert clean_terms({"key_terms": "oops"}, SRC) == []
