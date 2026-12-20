### Run a Scorer on your own machine

The Ground Truth is private, but the Scorer is not. Label a few Inputs yourself, then score your predictions against them with the exact code the Leaderboard uses.

**1. Install the version the Evaluation uses.** Take `scorer.package_version` from the Evaluation's `challenge.json`, for example `0.3.2`:

```bash
pip install "buddhist-eval @ git+https://github.com/BuddhistAI/buddhist-eval@v0.3.2"
```

Pin the version: a newer release can fix a bug or change text preparation, which would make your local score differ from the Leaderboard's.

**2. Score.** Inputs, References and Predictions are dictionaries keyed by Input id. Pass the Evaluation's `scorer.params`:

```python
from buddhist_eval import get_scorer

scorer = get_scorer("cer")              # scorer.name from challenge.json
result = scorer.score(
    inputs={"page-001": None},          # the Inputs (only some Scorers read them)
    references={"page-001": "བཀྲ་ཤིས་བདེ་ལེགས།"},   # your own labels
    predictions={"page-001": "བཀྲ་ཤིས་བདེ་ལེག།"},   # your model's output
    language="bo",                      # scorer.params from challenge.json
)
print(result)                           # the Headline Metric plus details
```

The [buddhist-eval README](https://github.com/BuddhistAI/buddhist-eval#readme) documents every Scorer and its details.

> **`gemba_da` costs money to run.** It asks a Judge Model to grade each Prediction through [OpenRouter](https://openrouter.ai), so running it locally needs your own `OPENROUTER_API_KEY` and is billed to you for every Input.
