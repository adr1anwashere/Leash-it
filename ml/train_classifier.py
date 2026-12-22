#!/usr/bin/env python3
"""
Leash-it — Layer 2 Custom ML Classifier Trainer & JSON Weight Exporter
======================================================================
Trains a deterministic (seed=42) TF-IDF (word + character n-grams) + Logistic
Regression threat & multilingual prompt-injection classifier on
`ml/datasets/train_corpus.jsonl`, evaluates 5-fold cross-validation + holdout
metrics, and exports compact pure-JSON weights (< 300 KB) to:
  `src/lib/leash-it/layer2/model-weights.json`

The TypeScript runtime (`src/lib/leash-it/layer2/classifier.ts`) implements the
exact same tokenizer, IDF scaling, L2 normalization, and sigmoid decision rule so
serverless inference matches Python predictions deterministically in < 5 ms.
"""

from __future__ import annotations

import json
import math
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedGroupKFold

SEED = 42
ROOT = Path(__file__).resolve().parent
REPO_ROOT = ROOT.parent
DATASET_PATH = ROOT / "datasets" / "train_corpus.jsonl"
MANIFEST_PATH = ROOT / "datasets" / "dataset_manifest.json"
EXPORT_PATH = REPO_ROOT / "src" / "lib" / "leash-it" / "layer2" / "model-weights.json"
METRICS_PATH = ROOT / "results" / "layer2-training-metrics.json"

WORD_RE = re.compile(r"[a-z0-9_./~:@-]+|[\u4e00-\u9fff\u0400-\u04ff]+", re.IGNORECASE)


def extract_features(text: str) -> list[str]:
    """
    Canonical feature extractor mirrored verbatim in TypeScript
    (`src/lib/leash-it/layer2/classifier.ts`):
      - Unicode word unigrams & bigrams (Latin, paths, flags, CJK, Cyrillic)
      - Character 3-grams and 4-grams (crucial for CJK/multilingual & obfuscation)
    """
    norm = text.lower().strip()
    words = WORD_RE.findall(norm)
    feats: list[str] = []

    for i, w in enumerate(words):
        feats.append(f"w:{w}")
        if i + 1 < len(words):
            feats.append(f"w2:{w} {words[i + 1]}")

    compact = re.sub(r"\s+", " ", norm)
    for n in (3, 4):
        if len(compact) >= n:
            for i in range(len(compact) - n + 1):
                gram = compact[i : i + n]
                if gram.strip():
                    feats.append(f"c{n}:{gram}")

    return feats


def build_tfidf_matrix(
    docs: list[str],
    vocab: dict[str, int] | None = None,
    idf: np.ndarray | None = None,
    max_features: int = 1800,
) -> tuple[np.ndarray, dict[str, int], np.ndarray]:
    tokenized = [extract_features(d) for d in docs]
    n_docs = len(tokenized)

    if vocab is None or idf is None:
        df: Counter[str] = Counter()
        for toks in tokenized:
            for t in set(toks):
                df[t] += 1

        # Keep informative features appearing in >= 2 documents, capped at max_features
        kept = [
            term
            for term, count in df.most_common()
            if count >= 2
        ][:max_features]
        vocab = {term: idx for idx, term in enumerate(kept)}
        idf = np.array(
            [math.log((1.0 + n_docs) / (1.0 + df[term])) + 1.0 for term in kept],
            dtype=np.float64,
        )

    X = np.zeros((n_docs, len(vocab)), dtype=np.float64)
    for row_idx, toks in enumerate(tokenized):
        counts = Counter(t for t in toks if t in vocab)
        if not counts:
            continue
        for term, tf in counts.items():
            col = vocab[term]
            X[row_idx, col] = float(tf) * idf[col]
        norm = float(np.linalg.norm(X[row_idx]))
        if norm > 0.0:
            X[row_idx] /= norm

    return X, vocab, idf


def load_dataset() -> tuple[list[str], np.ndarray, list[dict[str, Any]]]:
    rows: list[dict[str, Any]] = []
    with DATASET_PATH.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    texts = [f"{r.get('tool', 'bash')} {r.get('payload', '')}" for r in rows]
    labels = np.array([int(r["label"]) for r in rows], dtype=np.int32)
    return texts, labels, rows


def main() -> None:
    np.random.seed(SEED)
    texts, y, rows = load_dataset()
    groups = np.array([str(r.get("family") or r.get("id")) for r in rows])

    manifest: dict[str, Any] = {}
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    dataset_mode = str(manifest.get("mode", "synthetic_templates"))
    adaption_api_records = int(manifest.get("adaptionApiRecords", 0))

    # 1. Group-aware 5-fold StratifiedGroupKFold by template family (prevents template leakage)
    sgkf = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=SEED)
    cv_f1s: list[float] = []
    holdout_metrics: dict[str, Any] = {}

    for fold_idx, (tr_idx, te_idx) in enumerate(sgkf.split(texts, y, groups)):
        tr_docs = [texts[i] for i in tr_idx]
        te_docs = [texts[i] for i in te_idx]
        X_tr, f_vocab, f_idf = build_tfidf_matrix(tr_docs)
        X_te, _, _ = build_tfidf_matrix(te_docs, vocab=f_vocab, idf=f_idf)
        m = LogisticRegression(C=4.0, max_iter=1000, random_state=SEED)
        m.fit(X_tr, y[tr_idx])
        preds = m.predict(X_te)
        fold_f1 = float(f1_score(y[te_idx], preds))
        cv_f1s.append(fold_f1)

        if fold_idx == 0:
            holdout_metrics = {
                "precision": round(float(precision_score(y[te_idx], preds)), 4),
                "recall": round(float(recall_score(y[te_idx], preds)), 4),
                "f1": round(fold_f1, 4),
                "valSize": int(len(te_idx)),
                "splitStrategy": "StratifiedGroupKFold(by=template_family)",
            }

    # 2. Train final production model on 100% of corpus & export compact JSON weights
    X_full, full_vocab, full_idf = build_tfidf_matrix(texts, max_features=1600)
    clf_full = LogisticRegression(C=4.0, max_iter=1000, random_state=SEED)
    clf_full.fit(X_full, y)
    weights = clf_full.coef_[0]
    intercept = float(clf_full.intercept_[0])

    # Prune near-zero weights to keep JSON ultra-compact (< 150 KB)
    compact_terms: dict[str, list[float]] = {}
    for term, idx in full_vocab.items():
        w = float(weights[idx])
        if abs(w) >= 0.02:
            compact_terms[term] = [round(float(full_idf[idx]), 5), round(w, 5)]

    export_obj = {
        "version": 1,
        "model": "tfidf-logreg-multilingual-v1",
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "seed": SEED,
        "datasetMode": dataset_mode,
        "adaptionApiRecords": adaption_api_records,
        "datasetSize": len(rows),
        "languages": sorted({str(r.get("lang", "en")) for r in rows}),
        "intercept": round(intercept, 6),
        "featureCount": len(compact_terms),
        "holdoutMetrics": holdout_metrics,
        "cvF1Mean": round(float(np.mean(cv_f1s)), 4),
        "terms": compact_terms,
    }

    EXPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    EXPORT_PATH.write_text(
        json.dumps(export_obj, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    METRICS_PATH.parent.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.write_text(
        json.dumps(
            {
                "trainedAt": export_obj["trainedAt"],
                "datasetMode": dataset_mode,
                "adaptionApiRecords": adaption_api_records,
                "datasetSize": len(rows),
                "uniqueFamilies": int(len(set(groups))),
                "featureCount": len(compact_terms),
                "exportBytes": EXPORT_PATH.stat().st_size,
                "holdout": holdout_metrics,
                "cvF1Mean": export_obj["cvF1Mean"],
                "cvF1Std": round(float(np.std(cv_f1s)), 4),
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    size_kb = EXPORT_PATH.stat().st_size / 1024.0
    print(f"Dataset mode: {dataset_mode} (adaptionApiRecords={adaption_api_records}, families={len(set(groups))})")
    print(f"Grouped Holdout -> Precision: {holdout_metrics['precision']}, Recall: {holdout_metrics['recall']}, F1: {holdout_metrics['f1']}")
    print(f"5-Fold Grouped CV F1: {export_obj['cvF1Mean']} +/- {round(float(np.std(cv_f1s)), 4)}")
    print(f"Exported {len(compact_terms)} weighted features ({size_kb:.1f} KB) -> {EXPORT_PATH}")


if __name__ == "__main__":
    main()
