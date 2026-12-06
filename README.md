# Nyay Saathi

## Evaluate the notice dispute classifier

Use a Python environment with the ML dependencies installed:

```sh
python -m pip install -r backend/ml/requirements.txt
python -m backend.ml.evaluate
python -m backend.ml.evaluate --question "refund of security"
python -m backend.ml.evaluate --question "Landlord deposit dispute: refund of security"
```

The local classifier covers rental deposit refunds, consumer refunds, and unpaid salary.
It returns `needs_clarification: true` when the best match is outside those categories
or below the validation threshold. The score is the model's top class probability
and has not been calibrated against real user data.

Each row in [the synthetic dataset](backend/data/dispute_examples.tsv) is a scenario with
English, Hinglish, and Hindi variants. All variants of a scenario stay in the same split.
Training fits the classifier, validation selects the abstention threshold, and the
held-out test measures accepted precision, coverage, and deferral by language.
The results measure this starter dataset only.

The classifier runs offline and powers the FastAPI notice analysis endpoint.
Install the updated `backend/requirements.txt` before calling the endpoint.

```sh
curl http://127.0.0.1:8000/api/notices/analyze \
  -H 'Content-Type: application/json' \
  -d '{"description":"refund of security","language":"en"}'
```

To answer the follow-up, resend the original `description` with a `clarification`
such as `"It was the rental deposit I paid my landlord."` You can also supply
`notice_type`, using an existing form value such as `landlord`, alongside the
original description. The endpoint returns a suggested `category` or a
`follow_up` question. The notice form calls this endpoint from the Grievance Details step.

## AI notice drafting

Local drafting uses [Ollama](https://ollama.com/download/mac) and the
`qwen2.5:3b` model by default. Install and open Ollama on the same computer as
the backend, then download the model:

```sh
ollama pull qwen2.5:3b
```

Sign in and select **Analyze issue** on the Grievance Details step. Answer any
follow-up, review the facts, and select **Generate AI draft**. Edit the wording
in the preview before saving or printing. Rental-deposit notices use a local
template that preserves user-supplied facts and skips model generation.
Other supported categories use the configured model. Local model drafting calls Ollama at
`127.0.0.1:11434` and requires no API key or cloud credits.

To opt in to cloud drafting, set `NOTICE_DRAFT_PROVIDER=openai` and
`OPENAI_API_KEY` in the private `backend/.env`, then restart FastAPI. This mode
sends the drafting fields to OpenAI after confirmation. The cloud model defaults
to `gpt-4.1-mini` and can be changed with `OPENAI_NOTICE_MODEL`.

**Preview notice** remains available for manual drafting.
