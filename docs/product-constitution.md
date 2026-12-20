# BuddhistAI.org — User Constitution

**Version:** 2026.12.2 · 20 December 2026

**Purpose:** A living, solution-independent description of the people BuddhistAI serves, their world, primary jobs, experiences and needs, so that any human or AI agent can understand them and independently explore suitable solutions.

**Status:** Initial hypotheses and product-lead account, not yet validated by firsthand user research or analytics.

This constitution follows **The WeBuddhist Method**: We feel. AI builds. Repeat. Humans work directly with users to understand their urge, pain and joy; document what they feel (in their own language where possible); build with AI using the constitution and analytics; and feel again with more users to evaluate outcomes. The community-facing team owns the evidence and validates outcomes. AI agents read this constitution and current analytics before proposing work, ask for missing evidence or flag assumptions, and explore alternatives, implement, test and measure separately from this document.

The constitution has eight required sections. Keep one to three personas and primary jobs ideally, with a maximum of five each across the service. Account for 100% of active users when persona shares are mutually exclusive, labeling estimates. Existing solutions are evidence about users' world, never prescriptions. Proposed features, specifications, UI/UX decisions, architecture, technology choices and implementation instructions belong outside this constitution. It must remain valid if the current product, codebase and technology are discarded.

## Context

AI is increasingly used to obtain information, advice, explanations and translations. Buddhist teachings and Buddhist literature are no exception. People already ask AI systems about the Dharma, use them to translate Buddhist texts and rely on them during Buddhist research, study and projects.

There is an opportunity and a risk. AI can make Buddhist knowledge more accessible across linguistic and geographic boundaries and accelerate demanding Buddhist projects. It can also misrepresent doctrines, confuse traditions, invent quotations or sources, mistranslate technical terms, omit important qualifications and produce convincing answers that are wrong. Users need evidence about which AI systems and setups are reliable for their particular task.

Several conditions shape these needs:

- **Traditions and context:** Buddhism comprises diverse traditions, schools, lineages and interpretations. An explanation appropriate within one tradition might be inaccurate or incomplete within another. Some topics have valid differing interpretations.
- **Languages:** Buddhist material ranges from modern spoken languages to Classical Tibetan, Pāli, Sanskrit, Classical Chinese and other historical literary languages. Translation quality depends on language direction, genre, source context and specialized terminology. Strong performance in one language or task cannot establish performance elsewhere.
- **Expertise:** A qualified translator, monastic scholar, teacher or specialist may recognize subtle mistakes that an ordinary reader or general-purpose AI cannot. The expertise is distributed across communities and institutions.
- **Existing working practices:** Serious users often already have preferred AI assistants, prompts, reference texts, glossaries and working methods. They invest significant time in testing and refining these setups.
- **Reaching the public:** Many Buddhists encounter AI-related information through Facebook, other social media, WhatsApp groups and short videos. They may care about authenticity enough to share a problematic example or read a report even if they do not regularly visit a specialized website.
- **Organized evaluation:** BuddhistAI works with monasteries and Buddhist institutions to recruit evaluators and has its own paid evaluation team. Organized expert contribution is an important source of evaluation evidence.
- **AI-assisted work:** A growing portion of intensive AI users delegate tasks within tools such as Claude or ChatGPT. They may want to ask their assistant to create an evaluation using a dataset they already possess, with little desire to operate another technical application manually.

The audience is international and multilingual, spanning monastic and lay communities. Its geographic distribution, commonly used languages and local working conditions remain to be measured.

The two principal needs identified for the Buddhist public are **Buddhist Knowledge** and **Buddhist Translation**.

| Task | Need |
|---|---|
| Buddhist Knowledge | Disseminate accurate, authentic and appropriately contextualized Buddhist teachings, explanations and answers. Respect legitimate variation by tradition and distinguish reliable evidence from unsupported claims. |
| Buddhist Translation | Preserve meaning, terminology and source fidelity while producing appropriate, readable target-language text. Consider language pair, literary genre and intended audience. |
| Other Buddhist project tasks | Support project work that makes Buddhist material accessible or usable, including OCR, speech-to-text, TOC extraction, proofreading, text segmentation, search, retrieval, summarization and alignment. |

These other tasks are significant to professionals and power users. Their success criteria depend on the specific task. There is no single universal measure of quality across all Buddhist AI tasks.

## User personas

These percentages estimate the distribution of **active BuddhistAI users** including people using the service through an AI assistant. They are not measured statistics. A person can undertake multiple roles, but classify them by their primary purpose and preferred way of interacting during a defined measurement period. Do not count passive social media viewers as active users.

| Persona | Estimated share | Principal motivation |
|---|---:|---|
| P1. Buddhist project professionals and power users | 55% | Use the best AI and working methods for serious Buddhist work, study or personal projects |
| P2. Buddhist public | 20% | Obtain authentic Buddhist knowledge and reliable translations with confidence |
| P3. Direct evaluation creators and graders | 15% | Produce credible evidence about AI performance and improve it through evaluation |
| P4. AI-assisted evaluation creators | 10% | Have their preferred AI assistant organize an evaluation and deliver usable results |
| **Total** | **100%** | |

The estimated proportions reflect the product lead's assessment of the current audience, the effort involved in visiting a specialist evaluation service, active recruitment from monasteries and a paid evaluation team. They should change as actual adoption changes. Social audiences may have a larger proportion of casual public users. Social reach and conversion to active participation are separate evidence measures.

### P1. Buddhist project professionals and power users

**Who they are**

Translators, researchers, scholars, educators, editors, digital archivists, developers and serious independent practitioners or hobbyists. They use AI intensively for their employment, study or personal projects. Some are paid professionals and others are deeply committed volunteers.

**Background and environment**

They may work individually, within a monastery or Buddhist organization, or in a multidisciplinary project team. Many use AI daily. Their work may involve large quantities of texts, recordings, translations or structured data. They have uneven technical knowledge and often have specialized religious or linguistic expertise. Their usual AI tool or workflow may already contain well-developed instructions and resources.

**What they want to achieve**

- Find the most effective and dependable AI for a specific Buddhist task, language and type of material.
- Learn from other people doing similar work and reuse effective approaches.
- Compare alternative models or working methods when results are inadequate or new alternatives appear.
- Reduce recurring correction work, wasted time and uncertainty while maintaining the standard of their outputs.

### P2. Buddhist public

**Who they are**

Practitioners, students, teachers, curious readers and people interested in Buddhism. They use AI to answer questions, understand teachings or access translations. Some are highly engaged and read reports, follow specialist social accounts, or report mistakes.

**Background and environment**

Their familiarity with Buddhist traditions and AI varies widely. They may encounter a BuddhistAI finding through a video, a social post, a friend or a WhatsApp discussion. They are unlikely to invest substantial time learning evaluation methodology before obtaining an answer. Some will rely on recommendations from trusted teachers or communities.

**What they want to achieve**

- Know which AI is most trustworthy for their Buddhist question or translation.
- Understand whether an AI's answer is credible and recognize important limitations.
- Share examples of misleading answers or translations when they encounter them.
- Feel that Buddhist communities are actively working to improve the quality of AI.

### P3. Direct evaluation creators and graders

**Who they are**

Monastic and lay Buddhist scholars, translators, AI researchers, institutional organizers, invited monastery reviewers and the paid BuddhistAI evaluation team. They directly participate in creating, organizing or grading evaluations. An evaluation creator organizes a study, while a grader assesses model outputs. These roles are grouped as one persona because they share the goal of producing trustworthy evaluation evidence and work directly within the evaluation process. Keep their different responsibilities visible.

**Background and environment**

Some are highly knowledgeable about the Dharma but have limited technical experience. Others understand AI and research methodology but need specialist Buddhist input. A monastery, university or project may organize a team of graders around a topic, curriculum or language. Paid and volunteer reviewers have limited time and varying availability.

**What they want to achieve**

- Define meaningful tests that genuinely measure the Buddhist knowledge or task at issue.
- Organize evaluations around clear criteria and appropriate model comparisons.
- Grade responses efficiently and accurately, independently of model reputation.
- Coordinate qualified contributors, understand disagreements and complete assigned work.
- Produce credible, reproducible findings that help others choose and improve AI.
- Turn verified examples of AI mistakes into evaluation evidence.

### P4. AI-assisted evaluation creators

**Who they are**

People who want to organize an evaluation primarily through their preferred AI assistant, such as Claude or ChatGPT. They may be translators, researchers, AI researchers or project leads. They have a distinct journey from direct evaluation creators because they expect their assistant to perform much of the preparation and coordination on their behalf. The human is the persona. Their assistant is the means through which they work.

**Background and environment**

These users may already be working with an assistant on a dataset, a glossary, candidate prompts, reference translations or a research project. They may know exactly what they want to compare, or they may have a broad goal and ask the assistant to help design a suitable evaluation. They value convenience, delegation and continuity in their existing working environment.

A typical request might be “I have a dataset of Tibetan passages with human English translations. Please create an evaluation and find out which AI translates them most reliably.”

**What they want to achieve**

- Turn an existing dataset or research question into a sound evaluation with minimal manual work.
- Obtain a recommendation for the appropriate grading approach when they are unsure.
- Trust that the evaluation uses their actual data, intended task, relevant references and specified participants.
- Remain informed about choices, costs, data visibility, progress and limitations, without needing to learn all the operational details.
- Receive evidence and outcomes they can use in their research or existing project.


Four personas exceed the ideal of one to three but remain below the maximum of five. Direct and AI-assisted creators are distinguished because their ways of working, friction and needs differ substantially. Retain this distinction only while firsthand evidence supports it.

## Primary jobs

Users have three primary jobs across the entire service. They are expressed as user outcomes and apply across the four personas.

| Job | User outcome |
|---|---|
| J1. Find the best AI for a Buddhist task | Identify an AI or approach suitable for the user's particular task, language, tradition and quality requirements, with enough evidence to trust the choice. |
| J2. Evaluate and improve AI for Buddhist tasks | Establish credible evidence about AI performance, investigate weaknesses, compare alternatives and contribute to better reliability. |
| J3. Discover and share effective AI working methods | Learn and reuse useful approaches from the Buddhist community, and share one's own tested methods so others benefit. |

### Job frequency and importance by persona

The following frequencies and relative importance are hypotheses for validation, not measured usage.

| Persona | J1. Find AI | J2. Evaluate and improve AI | J3. Discover/share methods |
|---|---|---|---|
| P1. Professionals and power users | When starting projects or considering a change of AI; critical | When results are inadequate, quality is at risk or new approaches appear; high | During ongoing work, potentially weekly; critical |
| P2. Buddhist public | When a question or translation need arises, or while reading a recommendation; critical | When noticing a misleading response or being invited to help; medium | When encountering useful or accessible advice worth sharing; medium |
| P3. Direct evaluation creators and graders | When choosing participants or investigating current AI performance; high | Regularly, according to research plans or assigned work; critical | When findings or successful approaches can help others; high |
| P4. AI-assisted evaluation creators | When initiating or interpreting a comparison; high | When initiating a study, testing a dataset or comparing a setup; critical | When reusing or communicating evaluation findings and tested methods; high |

## User journeys

These are hypotheses about how people currently accomplish their jobs, independently of BuddhistAI.org. They describe existing tools and routines, not proposed product flows. Validate and refine them through firsthand observation.

### J1. Find the best AI for a Buddhist task

1. The user encounters a question, text, recording or other Buddhist task.
2. They may ask colleagues, check social media, consult a community or try familiar AI systems.
3. They seek to determine which alternative best fits the material and constraints. They need to understand what evidence is relevant.
4. They decide on an AI or working method and try it in their real environment.
5. They check the output against their own knowledge, trusted sources or expert advice and reconsider if the approach fails.

**Central needs:** relevance, clarity, authenticity, evidence, confidence, time savings and understanding limitations.

### J2. Evaluate and improve AI for Buddhist tasks

1. A problematic AI output, a research question, a new model or a planned study motivates an evaluation.
2. The organizer defines the specific task, material, languages, relevant traditions and what good performance means.
3. They gather examples and appropriate references, choose what to compare and determine who or what should grade the outputs. A community contributor may simply supply a problematic example and its context.
4. Direct creators organize the study themselves, often with spreadsheets, scripts, research tools or colleagues. AI-assisted creators may delegate preparation and coordination to an existing assistant while retaining control of consequential choices; actual tools and routines need validation.
5. Graders examine outputs using relevant criteria. The team investigates disagreements and distinguishes verified errors from valid alternatives.
6. The organizer interprets results within the actual scope of the evidence, shares useful findings and decides what to test or improve next.

**Central needs:** clear criteria, valid evidence, low-friction participation, trustworthy judgments, reproducibility, control of resources, and meaningful feedback.

### J3. Discover and share effective AI working methods

1. The user has a Buddhist task that requires an effective approach or wants to improve what they already do.
2. They discover an approach through colleagues, community discussions, online resources or a reported evaluation.
3. They understand the context and necessary ingredients and determine whether it fits their project.
4. They try and adapt the approach to their own material, preserving important instructions and verifying results.
5. If successful, they share enough information and evidence for others to learn from it. If it fails, they share the limitations or provide improved examples.

**Central needs:** findability, relevance, practical instructions, reproducibility, recognition of contributors and confidence about what has been tested.

## Pains

The following pains are hypotheses organized by primary job and persona.

### J1. Find the best AI for a Buddhist task

- P1: Time-consuming trial and error; general rankings rarely address their particular task, language or material; errors emerge after substantial work; inconsistent terminology, source fidelity and style; recommendations omit test context.
- P2: Fluent misinformation sounds authoritative; competing explanations are hard to assess; generic rankings and technical guidance are difficult to interpret.
- P3: Selecting relevant participants and interpreting unfamiliar performance evidence can be difficult.
- P4: An assistant may recommend an approach without relevant evidence or misinterpret a user's constraints.

### J2. Evaluate and improve AI for Buddhist tasks

- P1: Discovering weaknesses after processing many examples creates costly rework.
- P2: When they notice a problem, they may not know whom to tell or whether anyone will act.
- P3: Preparing questions and references needs expertise and time; comparisons are repetitive and demanding; ambiguous criteria can confuse legitimate differences with errors; coordination, inconsistent judgments, incomplete evidence and technical decisions complicate work. Graders may not see the impact of their contribution.
- P4: Transferring files and instructions interrupts work; repeating decisions is frustrating; assistance may misunderstand methods, alter data or invent references; plans may not become completed work; reported results may lack evidence, and unexpected costs or exposure of private material undermine trust.

### J3. Discover and share effective AI working methods

- P1: Useful expertise is scattered across private chats, group messages and colleagues; recommendations lack reproducible context.
- P2: Guidance may be too technical or lengthy to apply or share.
- P3: Missing methodological details and uncertainty make findings hard to reuse or explain.
- P4: Reconstructing prior decisions across tools and assessing the reliability of reported methods requires unnecessary effort.

## Joys

The following joys are hypotheses organized by primary job and persona.

### J1. Find the best AI for a Buddhist task

- P1: Finding relevant evidence that saves hours and makes a hard task reliable and manageable.
- P2: Understanding which AI performs better for their need and why; confidence that the Dharma is represented authentically.
- P3 and P4: Making informed choices about what to compare and where to spend their effort.

### J2. Evaluate and improve AI for Buddhist tasks

- P1 and P2: Seeing a real mistake identified, investigated and improved; contributing to authentic Dharma in a meaningful way.
- P3: Having their expertise respected, working with relevant specialists, contributing to manageable and meaningful studies, and seeing findings benefit Buddhist communities.
- P4: Expressing an intended study naturally, delegating routine work while retaining control, understanding what has been tested, and returning to their project with trustworthy, usable results.

### J3. Discover and share effective AI working methods

- P1: Discovering that another specialist solved a similar problem and sharing their own tested method to help others.
- P2: Discovering accessible guidance that is useful to them and others.
- P3: Seeing credible findings reused and disseminated, with appropriate recognition of contributed expertise.
- P4: Reusing and communicating tested approaches without losing their context or repeating administrative work.

## Success measures

The outcomes below measure how well users accomplish their jobs, how much friction they experience, and whether the experience is more rewarding. No baseline is currently recorded. The numerical targets are initial proposals inherited from the earlier plan, not validated benchmarks or current performance; confirm or adjust them with users. Segment results by persona, task and language where meaningful.

| Primary job | Success measure | Baseline | Proposed target |
|---|---|---|---|
| J1 | Users identify a suitable AI or approach for their actual task, supported by relevant evidence | Not measured | 80% in task-based research |
| J1 | Median time to find relevant guidance; correction effort and time spent searching | Not measured | Under 2 minutes to find relevant guidance in a discovery test; establish correction-effort target |
| J1 | Users' confidence in the appropriateness and limitations of their choice; trust after checking real outputs | Not measured | Establish target from user research |
| J2 | Direct creators establish and initiate their intended evaluation; ultimately complete it and interpret findings | Not measured | 80% initiate; establish completion target |
| J2 | AI-assisted creators progress from their dataset and instructions to a correctly configured evaluation without unnecessary manual re-entry; obtain a trustworthy outcome | Not measured | 80% reach correctly configured evaluation; establish completion target |
| J2 | Assigned grading completed; time, mental effort and friction per test case; agreement where appropriate | Not measured | Establish target from user research |
| J2 | Published evaluation results with documented task, material, grading method and limitations | Not measured | 100% |
| J2 | Useful examples of AI failures receive review, become suitable test cases where appropriate, and lead to meaningful feedback; time and effort from report to outcome | Not measured | Establish target from user research |
| J2 | Creators and graders feel their contribution is meaningful, trust the results, and are satisfied with the effort and outcome | Not measured | Establish target from user research |
| J3 | Users successfully reproduce a selected working method on relevant material | Not measured | 80% in task-based research |
| J3 | Published reusable methods include sufficient instructions, context and stated limitations | Not measured | 100% |
| J3 | Time and rework needed to find, understand, adapt or share a working method; confidence and satisfaction with reuse and contribution | Not measured | Establish target from user research |

For each job, compare firsthand observations and user-reported experience with behavioral evidence. Determine whether users complete their intended task more easily, experience less pain and feel greater joy or meaning. Avoid treating visits, publication volume or evaluation counts alone as success.

## Evidence

### Product-lead observations and hypotheses

- The current website is more likely to attract intensive AI users than casual readers because they have greater motivation to seek and compare recommendations.
- BuddhistAI is working with monasteries and Buddhist institutions to recruit evaluators and uses a paid evaluation team.
- BuddhistAI has created social media accounts on major platforms and intends to use community outreach to collect examples of AI failures and communicate findings.
- Some creators already use external assistants to prepare their work and would prefer to delegate evaluation creation to those assistants.

### What remains to be measured

- Actual active-user distribution across the four personas, including social referrals and assistant-assisted usage.
- Which tasks, language pairs and genres users need most often.
- Where users currently discover AI recommendations, and what makes them trust or act on those recommendations.
- How long people spend searching for suitable AI, setting up evaluations, grading examples and reproducing working methods.
- Which parts of direct evaluation creation and assistant-assisted creation produce the greatest friction.
- Which publicly reported AI failures contain useful evidence and how many become meaningful test cases.
- What prevents invited specialists from participating and completing their work.
- How people value findings, reports, videos and published examples after seeing them.

No direct user interviews, observation records, measured analytics or validated baseline values are attached to this version. The product-lead account is not a substitute for firsthand research; journeys, persona shares, pains, joys and frequencies are provisional hypotheses unless explicitly supported by evidence.

### Evidence practices

Gather firsthand interviews, observations of actual work, user feedback, qualitative analysis and quantitative analytics. Record the context, date, persona, primary job, source and relevant evidence, and distinguish facts, direct observations, user statements, analytics and assumptions. Preserve users' own words and language where appropriate, with permission and privacy safeguards. Ask what users actually feel, not just what features they request. Use analytics alongside firsthand experience to test whether work is easier, pain is reduced and joy increases. Revise the constitution when evidence contradicts it.
