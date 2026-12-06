"""Evaluate on scenarios withheld from training and confidence tuning."""

import argparse
import json
from dataclasses import asdict

from backend.ml.dispute_classifier import LANGUAGES, OTHER, DisputeClassifier, Example, load_examples


def report(name: str, examples: list[Example], classifier: DisputeClassifier) -> None:
    predictions = classifier.predict_many([example.text for example in examples])
    pairs = list(zip(examples, predictions))
    accepted = [(example, result) for example, result in pairs if not result.needs_clarification]
    correct = sum(example.category == result.category for example, result in accepted)
    supported = sum(example.category != OTHER for example in examples)
    unsupported = len(examples) - supported
    deferred = sum(example.category == OTHER and result.needs_clarification for example, result in pairs)
    precision = f"{correct / len(accepted):.1%}" if accepted else "n/a"
    print(f"{name}: {len(accepted)}/{len(examples)} accepted, accepted precision {precision}, "
          f"{correct}/{supported} supported classified correctly, {deferred}/{unsupported} other deferred")
    for example, result in accepted:
        if example.category != result.category:
            print(f"  Incorrect acceptance: {example.scenario} ({example.language}) → {result.category}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--question", help="Classify an example instead of printing evaluation metrics")
    args = parser.parse_args()
    splits = load_examples()
    classifier = DisputeClassifier.train(splits["train"], splits["validation"])
    if args.question is not None:
        print(json.dumps(asdict(classifier.predict(args.question)), ensure_ascii=False))
        return

    print(", ".join(f"{split}: {len(examples)} examples / {len(examples) // len(LANGUAGES)} scenarios"
                    for split, examples in splits.items()))
    print(f"Threshold selected on validation only: {classifier.threshold:.3f}")
    report("Validation", splits["validation"], classifier)
    report("Held-out test", splits["test"], classifier)
    for language in LANGUAGES:
        report(language, [example for example in splits["test"] if example.language == language], classifier)


if __name__ == "__main__":
    main()
