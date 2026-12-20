Use these terms throughout BuddhistAI.

| Term | Meaning |
|---|---|
| **User Constitution** | A living, solution-independent account of user reality (environment, personas and stakeholder roles, primary jobs, urges, existing solutions and journeys, pains, joys, user wishes, real constraints and evidence) and how to measure job success, less pain and more joy. It does not prescribe an ideal experience or solution. Existing tools are evidence of user behavior, not proposals; attributed wishes are evidence, not requirements. Distinguish direct observations, user reports, quantitative measurements, team assumptions and AI hypotheses. See the [User Constitution](/docs#product-constitution). |
| **Evaluation** | A test of one or more AI models or setups on a defined task, with test material and a grading method. Create an evaluation in Studio. |
| **Buddhist Knowledge** | Questions about Buddhist teachings, texts, history and traditions, including exams and textual interpretation. |
| **Buddhist Translation** | Translation of Buddhist material between specified languages. |
| **Project tasks** | Intermediate tasks such as OCR (text recognition), speech-to-text (STT), table of contents (TOC) extraction, proofreading, segmentation, search and retrieval. |
| **Human grading** | People assess responses using the evaluation criteria. Open grading and assigned expert grading are access options. |
| **AI grading** | AI graders assess responses using criteria and, when appropriate, reference answers. |
| **Rule-based grading** | A defined procedure computes a metric, such as exact answer accuracy or character error rate. |
| **Benchmark** | A reusable, versioned test definition with test cases, relevant references and criteria or scoring procedure. Benchmarks can be used with all three grading methods. |
| **Workflow** | The steps people follow to accomplish a Buddhist task, including any human review. A workflow may combine several tasks. |
| **Skill** | Reusable instructions and optional supporting resources or scripts that help a model perform a task. |
| **Test case** | One question, passage, scan, recording or other input in an evaluation. |
| **Participant** | A model or model with a skill whose responses are evaluated. |
| **Grader** | A human or AI that assesses responses. A scorer is the program used for rule-based evaluation. |
| **Comparison** | A single assessment of two anonymous responses, within an evaluation. |
| **Leaderboard** | Ranked results for a particular evaluation and grading method. Elo is a comparative rating; accuracy or error rate is a metric. |

### Grading and benchmarks

An evaluation can use a published benchmark or custom test material. For example, the same Tibetan–English translation benchmark can support Human grading, AI grading with source text and reference translations, and Rule-based grading with suitable metrics. Use separate evaluations when comparing grading methods, keeping the test cases and model outputs fixed whenever possible. In today's Studio, human graders see the input and anonymous responses; references can be included in the input when appropriate. AI grading can use private reference answers. The existing script scorer catalogue also includes AI-backed scorers such as `gemba_da`; these use AI internally and should be identified as such in methodology.

Buddhist Knowledge and Buddhist Translation are the primary public tasks. Other tasks remain available for Buddhist project teams.

Technical API identifiers and old bookmarked URLs remain supported for compatibility.