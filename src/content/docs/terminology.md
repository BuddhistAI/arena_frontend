Use these terms throughout BuddhistAI.

| Term | Meaning |
|---|---|
| **User Constitution** | A living, solution-independent account of user reality (environment, personas and stakeholder roles, primary jobs, urges, existing solutions and journeys, pains, joys, user wishes, real constraints and evidence) and how to measure job success, less pain and more joy. It does not prescribe an ideal experience or solution. Existing tools are evidence of user behavior, not proposals; attributed wishes are evidence, not requirements. Distinguish direct observations, user reports, quantitative measurements, team assumptions and AI hypotheses. See the [User Constitution](/docs#product-constitution). |
| **Exam paper** | The material for a test: questions, passages, scans or recordings. It can have only the questions, or questions with an answer key. |
| **Test** | AIs answer one exam paper, and their answers are graded in one way. Create a test in Studio. |
| **Buddhist Knowledge** | Questions about Buddhist teachings, texts, history and traditions, including exams and textual interpretation. |
| **Buddhist Translation** | Translation of Buddhist material between specified languages. |
| **Project tasks** | Intermediate tasks such as OCR (text recognition), speech-to-text (STT), table of contents (TOC) extraction, proofreading, segmentation, search and retrieval. |
| **Human grading** | People assess responses using the grading criteria. Open grading and assigned expert grading are access options. |
| **AI grading** | AI graders assess responses using criteria and, when appropriate, reference answers. |
| **Rule-based grading** | A defined procedure computes a metric, such as exact answer accuracy or character error rate. |
| **Benchmark** | An exam paper with an answer key that can be used again: versioned questions, the correct answers or references, and criteria or a scoring procedure. Benchmarks can be used with all three grading methods. |
| **Workflow** | The steps people follow to accomplish a Buddhist task, including any human review. A workflow may combine several tasks. |
| **Skill** | Reusable instructions and optional supporting resources or scripts that help a model perform a task. |
| **Test case** | One question, passage, scan, recording or other input in a test. |
| **Participant** | A model or model with a skill whose responses are graded. |
| **Grader** | A human or AI that assesses responses. A scorer is the program used for rule-based grading. |
| **Comparison** | A single assessment of two anonymous responses, within a test. |
| **Leaderboard** | Ranked results for a particular test and grading method. Elo is a comparative rating; accuracy or error rate is a metric. |

### Grading and benchmarks

A test can use a published benchmark or custom test material. For example, the same Tibetan–English translation benchmark can support Human grading, AI grading with source text and reference translations, and Rule-based grading with suitable metrics. Use separate tests when comparing grading methods, keeping the test cases and model outputs fixed whenever possible. In today's Studio, human graders see the input and anonymous responses; references can be included in the input when appropriate. AI grading can use private reference answers. The existing script scorer catalogue also includes AI-backed scorers such as `gemba_da`; these use AI internally and should be identified as such in methodology.

Buddhist Knowledge and Buddhist Translation are the primary public tasks. Other tasks remain available for Buddhist project teams.

Technical API identifiers and old bookmarked URLs remain supported for compatibility.