# BuddhistAI.org Product Constitution

A living document that guides humans and AI in understanding users and building the right solutions.

**Mission:** Help Buddhists find the best AI for their needs and enable Buddhist communities to evaluate and improve the authenticity and reliability of AI.

## 1. User requirements

### Context

AI is increasingly used to access Buddhist knowledge, translate Buddhist literature and complete Buddhist projects. Traditions, languages, terminology and interpretations differ. Users need credible evidence appropriate to their task. Buddhist specialists need accessible ways to contribute expertise. BuddhistAI operates a website together with social media channels and community outreach.

### User personas

| Persona | Who they are | Estimated share of website users |
|---|---|---:|
| Buddhist project professionals and power users | Translators, researchers, educators, developers and serious independent users using AI intensively for work, study or personal projects | 55% |
| Buddhist public | Practitioners, students and interested readers seeking reliable Buddhist knowledge and translations, including people motivated to read reports or share examples of problems | 20% |
| Buddhist AI evaluators | Monastic and lay scholars, researchers, invited monastery and institution reviewers, and the paid BuddhistAI evaluation team | 15% |
| AI-assisted evaluation organizers | People who ask an AI assistant such as Claude or ChatGPT to prepare their dataset, configure an evaluation, and run it through BuddhistAI on their behalf | 10% |
| **Total** | | **100%** |

These are initial estimates for active website users, based on discussions with the product lead and the existing monastery partnerships and paid evaluation team. They are not measured demographics. Social media audiences may include many more casual public users; track reach and website behavior separately. Assign people to their primary way of using the service to avoid double counting. The fourth persona is justified because its interface is primarily an external AI assistant and its user journey requires a programmatic integration. Include connected-agent usage in analytics when available.

### Primary jobs

| Primary job | Personas | Frequency (hypothesis) | Importance |
|---|---|---|---|
| Find the best AI for a Buddhist task | All | When choosing or changing an AI or setup | Critical |
| Evaluate and improve AI for Buddhist tasks | Evaluators, professionals, AI-assisted organizers, interested public | For each new model, workflow, or problematic example; scheduled work for assigned evaluators | Critical |
| Discover and share effective AI workflows | Professionals, evaluators, engaged public | During ongoing projects | High |

### Current journeys, pains and joys

| Job | Current journey | Pains | Joys |
|---|---|---|---|
| Find | Ask colleagues, try AIs, search or follow recommendations | Too many choices; unreliable recommendations; uncertainty about Buddhist authenticity | Confidence backed by relevant evidence |
| Evaluate and improve | Compare outputs manually; gather examples from conversations and social media; organize expert reviews | Hard to preserve evidence, coordinate reviewers, reproduce failures and measure agreement; manual setup and moving data between assistants and the website interrupt the workflow | Discovering weaknesses and helping improve AI for others |
| Discover and share workflows | Experiment with prompts, skills and tools; exchange tips | Repeated work, fragmented resources, difficult reproduction | Learning from peers and saving time |

### Evidence

Use firsthand experiences, user interviews and observations, results from monastery partnerships, feedback from paid and volunteer evaluators, reports from social channels, and website and content analytics. Validate the persona distribution and job frequencies from this evidence.

## 2. Product solutions

| Job | Solutions and features | Data and content | Success measures |
|---|---|---|---|
| Find | Find AI, leaderboards, filters for tasks, languages and traditions, examples and methodology; weekly evidence-backed recommendations | Evaluation results, model/skill versions, task scope, sample sizes and limitations | Recommendation success, time to find a relevant result, report-to-evaluation engagement |
| Evaluate and improve | Studio, benchmarks, test cases, Human grading, AI grading, Rule-based grading; assigned reviewers, open participation, organized expert evaluation, community failure-report collection | Source passages, questions, references, rubrics, anonymized failure examples, rights and reviewer records | Completed evaluations, qualified reviewer participation, usable public examples, reviewed cases converted to tests |
| Discover and share workflows | Resources, workflows, prompts, skills, guides, reusable setups and associated evaluation evidence | Reproducible instructions, model versions, resources, limitations | Workflows reused and successfully reproduced |

### Task priority

Always put **Buddhist Knowledge** and **Buddhist Translation** first. Other project tasks include OCR, speech-to-text, TOC extraction, proofreading, segmentation, search, summarization and alignment. Keep task, language, tradition and grading method distinct. Benchmarks can support all three grading methods.

### User experience

Make findings understandable to readers without technical expertise, enable specialists to create rigorous evaluations, and show the evidence and limits behind recommendations. A person who sees a bad AI answer should have a simple route to contribute it. An AI-assisted organizer should be able to complete an evaluation from their preferred assistant, including supplying their dataset and requesting an evaluation, without needing to understand every Studio form. Social content should lead people who want more detail back to relevant examples, evaluations or workflows on BuddhistAI.org.

### AI-assisted evaluation creation

The fourth persona works primarily in another AI assistant. Their desired journey is to give Claude, ChatGPT or another assistant a dataset and an instruction such as “Create a Tibetan–English translation evaluation and compare these models.” The assistant can interpret the goal, ask for genuinely missing details, prepare the inputs and references, select a suitable grading method, show the evaluation plan and estimated costs, create it, and return a link and results.

Product requirements:

- Publish canonical, machine-readable Docs, OpenAPI, examples, schemas and validation messages. Explain task IDs, language pairs, model and skill identifiers, benchmark versions, criteria, grading methods and file formats.
- Offer an authenticated integration suitable for external AI assistants, for example an MCP server or documented API and reusable assistant instructions. Use scoped, revocable authorization, without asking people to expose passwords or paste reusable secrets into chat.
- Support discovering available tasks, benchmarks, models, skills and grading methods, validating and uploading test cases, creating drafts, configuring participants and criteria, estimating workloads and costs, publishing or starting an evaluation, polling progress, retrieving results and returning stable URLs.
- Respect the user’s permissions and dataset visibility. Show the evaluated configuration, expected costs and publication/access settings before starting paid inference or making private material public. Record provenance and permissions. Make retries safe and give actionable errors.
- Support both browser-based completion using the existing Studio and the future direct assistant integration. Current Docs and OpenAPI help agents prepare a valid evaluation; seamless authenticated external-agent execution and MCP are product requirements, not features claimed to exist today.
- Measure the share of evaluations created with AI assistance, successful end-to-end creation rate, setup time, failed validation attempts, and proportion with complete methodology and provenance. Define baselines before setting performance targets.

### Community outreach and continuous improvement

Social media and community groups are part of the product's reach. BuddhistAI has created social profiles on major platforms, including Facebook. The plan is to engage communities through those profiles and WhatsApp groups.

Every week, the team aims to publish:

- A concise evidence-backed summary of which AI models or setups perform best for specific Buddhist tasks, languages and language pairs, with links to the evaluation and caveats.
- Short videos explaining one useful finding, limitation or example of an AI mistake in accessible language.
- A call for people to share examples where AI gave a poor Buddhist answer or translation. Invite serious users to read the detailed reports, try workflows or help evaluate.

The team collects reports from public posts, comments, messages and participating groups, where contributors have permission to share the evidence. A report should preserve the model and version if known, task, language, prompt, output, a description of the issue and a reliable reference or correction when available. Remove private material. Triage, deduplicate and verify reports with relevant specialists. Where suitable, turn reviewed examples into versioned test cases, test relevant AI setups, publish findings and close the loop with the community. A single report is a candidate test case, not evidence that a model is generally inferior.

Use monastery partnerships to recruit qualified reviewers and assign evaluations in their areas of expertise. The paid evaluation team coordinates intake, review, moderation, quality control and ongoing evaluations. Community volunteers can flag failures without needing to become formal evaluators.

### Initial success targets and measures

These are planning targets, not measured baselines. Refine after observing actual use.

| Area | Measure | Initial target |
|---|---|---|
| Discovery | Users identify a suitable AI | 80% |
| Discovery | Median time to find a relevant recommendation | Under 2 minutes |
| Evaluation | Users successfully create and launch an evaluation | 80% |
| Evaluation | Published evaluation results have documented method and limitations | 100% |
| Workflows | Published workflows include instructions sufficient for reuse | 100% |
| Outreach | Evidence-backed summary and short video(s) | At least one each week |
| Outreach | Usable failure reports, reviewed cases, cases converted to tests, evaluation participants and visits from social channels | Track weekly; establish baseline before setting growth targets |

## Strict rules

| | Ideal | Maximum |
|---|---:|---:|
| User personas | 1–3 | 5 |
| Primary jobs per product | 1–3 | 5 |
| Total audience distribution across personas | 100% | 100% |

Every feature or outreach activity contributes to at least one primary job. Expand personas and jobs only when firsthand experience and analytics justify it. Clearly identify estimated percentages. Preserve methodology, test material and limitations in published results. Never claim that a model is best across all of Buddhism from a narrow evaluation.
