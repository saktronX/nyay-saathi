"""Train a small, abstaining classifier for notice drafting inputs."""

import csv
import unicodedata
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline

DATASET = Path(__file__).resolve().parents[1] / "data" / "dispute_examples.tsv"
OTHER = "other"
LANGUAGES = ("english", "hinglish", "hindi")


@dataclass(frozen=True)
class Example:
    scenario: str
    text: str
    category: str
    language: str


@dataclass(frozen=True)
class Prediction:
    category: str | None
    score: float
    needs_clarification: bool


def normalize(text: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def load_examples() -> dict[str, list[Example]]:
    splits: dict[str, list[Example]] = {"train": [], "validation": [], "test": []}
    scenarios: set[str] = set()
    texts: dict[str, str] = {}
    with DATASET.open(encoding="utf-8", newline="") as data:
        for row in csv.DictReader(data, delimiter="\t"):
            split, category, scenario = row["split"], row["category"], row["scenario"]
            if scenario in scenarios:
                raise ValueError(f"Repeated scenario: {scenario}")
            scenarios.add(scenario)
            for language in LANGUAGES:
                text = row[language]
                normalized = normalize(text)
                if not normalized or (normalized in texts and texts[normalized] != split):
                    raise ValueError(f"Missing or cross-split duplicate example: {scenario}, {language}")
                texts[normalized] = split
                splits[split].append(Example(scenario, text, category, language))
    return splits


def make_pipeline() -> Pipeline:
    features = FeatureUnion([
        (
            "words",
            TfidfVectorizer(
                token_pattern=r"[^\W\d_]\S*",
                ngram_range=(1, 2),
                preprocessor=normalize,
            ),
        ),
        ("characters", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), preprocessor=normalize)),
    ])
    return Pipeline([
        ("features", features),
        ("classify", LogisticRegression(C=8.0, class_weight="balanced", max_iter=1000)),
    ])


def select_threshold(winners: np.ndarray, scores: np.ndarray, expected: np.ndarray) -> float:
    """Find the broadest validation coverage with zero accepted mistakes."""
    for threshold in sorted({0.55, *(float(score) for score in scores if score >= 0.55)}):
        accepted = (winners != OTHER) & (scores >= threshold)
        if accepted.any() and np.all(winners[accepted] == expected[accepted]):
            return threshold
    return 1.0


@dataclass
class DisputeClassifier:
    pipeline: Pipeline
    threshold: float

    @classmethod
    def train(cls, training: list[Example], validation: list[Example]) -> "DisputeClassifier":
        pipeline = make_pipeline()
        pipeline.fit([example.text for example in training], [example.category for example in training])
        probabilities = pipeline.predict_proba([example.text for example in validation])
        winners = pipeline.classes_[probabilities.argmax(axis=1)]
        threshold = select_threshold(winners, probabilities.max(axis=1), np.array([item.category for item in validation]))
        return cls(pipeline, threshold)

    def predict_many(self, texts: list[str]) -> list[Prediction]:
        if not texts:
            return []
        probabilities = self.pipeline.predict_proba(texts)
        predictions = []
        for row in probabilities:
            winner_index = row.argmax()
            category = str(self.pipeline.classes_[winner_index])
            score = float(row[winner_index])
            needs_clarification = category == OTHER or score < self.threshold
            predictions.append(Prediction(None if needs_clarification else category, score, needs_clarification))
        return predictions

    def predict(self, text: str) -> Prediction:
        return self.predict_many([text])[0]
