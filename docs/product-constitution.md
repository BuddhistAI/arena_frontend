# BuddhistAI.org — Product Constitution

**Purpose:** A living document that helps people and AI understand the users of BuddhistAI.org and guide product decisions around their real needs.

**Mission:** Help Buddhists find AI they can trust for Buddhist knowledge, translation and other tasks, and enable Buddhist communities to evaluate and improve the authenticity and reliability of AI.

**Status:** Initial product hypotheses, 20 December 2026. This document describes people, needs, outcomes and product principles. Technical designs, feature specifications, architecture and implementation decisions belong in separate documents.

## 1. User requirements

### 1.1 Context and background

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

### 1.2 Audience and personas

These percentages estimate the distribution of **active BuddhistAI users** including people using the service through an AI assistant. They are not measured statistics. A person can undertake multiple roles, but classify them by their primary purpose and preferred way of interacting during the measurement period. Do not count passive social media viewers as active users.

| Persona | Estimated share | Principal motivation |
|---|---:|---|
| P1. Buddhist project professionals and power users | 55% | Use the best AI and working methods for serious Buddhist work, study or personal projects |
| P2. Buddhist public | 20% | Obtain authentic Buddhist knowledge and reliable translations with confidence |
| P3. Direct evaluation creators and graders | 15% | Produce credible evidence about AI performance and improve it through evaluation |
| P4. AI-assisted evaluation creators | 10% | Have their preferred AI assistant organize an evaluation and deliver usable results |
| **Total** | **100%** | |

The proposed proportions reflect the product lead's assessment of the current audience, the effort involved in visiting a specialist evaluation service, active recruitment from monasteries and a paid evaluation team. They should change as actual adoption changes. Social audiences may have a larger proportion of casual public users. Track social reach and conversion to active participation separately.

#### P1. Buddhist project professionals and power users

**Who they are**

Translators, researchers, scholars, educators, editors, digital archivists, developers and serious independent practitioners or hobbyists. They use AI intensively for their employment, study or personal projects. Some are paid professionals and others are deeply committed volunteers.

**Background and environment**

They may work individually, within a monastery or Buddhist organization, or in a multidisciplinary project team. Many use AI daily. Their work may involve large quantities of texts, recordings, translations or structured data. They have uneven technical knowledge and often have specialized religious or linguistic expertise. Their usual AI tool or workflow may already contain well-developed instructions and resources.

**What they want to achieve**

- Find the most effective and dependable AI for a specific Buddhist task, language and type of material.
- Learn from other people doing similar work and reuse effective approaches.
- Compare alternative models or working methods when results are inadequate or new alternatives appear.
- Reduce recurring correction work, wasted time and uncertainty while maintaining the standard of their outputs.

**Pains**

- Discovering suitable AI through trial and error takes too much time.
- General AI rankings rarely answer their specific Buddhist or linguistic question.
- They may discover mistakes only after processing many examples.
- Terminology, interpretation, source fidelity and style can vary across texts and AI systems.
- Recommendations often omit what was actually tested, making them difficult to reproduce.
- Useful expertise and working methods are scattered across private chats, group messages and colleagues.

**Joys**

- Finding a method supported by relevant evidence that saves hours of work.
- Seeing a difficult task become more reliable and manageable.
- Discovering that another specialist has solved a similar problem and is willing to share their approach.
- Contributing a tested solution that helps others doing Buddhist work.

#### P2. Buddhist public

**Who they are**

Practitioners, students, teachers, curious readers and people interested in Buddhism. They use AI to answer questions, understand teachings or access translations. Some are highly engaged and read reports, follow specialist social accounts, or report mistakes.

**Background and environment**

Their familiarity with Buddhist traditions and AI varies widely. They may encounter a BuddhistAI finding through a video, a social post, a friend or a WhatsApp discussion. They are unlikely to invest substantial time learning evaluation methodology before obtaining an answer. Some will rely on recommendations from trusted teachers or communities.

**What they want to achieve**

- Know which AI is most trustworthy for their Buddhist question or translation.
- Understand whether an AI's answer is credible and recognize important limitations.
- Share examples of misleading answers or translations when they encounter them.
- Feel that Buddhist communities are actively working to improve the quality of AI.

**Pains**

- Fluent responses can sound authoritative even when the information is wrong.
- Conflicting explanations are difficult to assess without religious or language expertise.
- Generic rankings are difficult to interpret and may seem unrelated to Buddhism.
- Existing guidance can be too technical or lengthy.
- If they notice a problem, they may not know whom to tell or whether anyone will act on it.

**Joys**

- A clear, accessible explanation of which AI performs better for a relevant task and why.
- Greater confidence that religious teachings are represented authentically.
- Seeing a real example of an AI mistake identified, investigated and improved.
- Contributing to the reliability of AI through a simple, meaningful action.

#### P3. Direct evaluation creators and graders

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

**Pains**

- Preparing suitable questions and references requires substantial expertise and time.
- Comparing many outputs can be repetitive and mentally demanding.
- Judging criteria can be ambiguous, and valid interpretive differences may be mistaken for errors.
- Reviewer coordination, inconsistent judgments, missing evidence and incomplete evaluations can undermine results.
- Creating a rigorous evaluation may involve unfamiliar technical decisions.
- Graders may not see what their work achieved or why it mattered.

**Joys**

- Seeing their expertise respected and applied to an important problem.
- Participating in a clear, manageable evaluation with meaningful criteria.
- Working with specialists from relevant traditions and languages.
- Producing findings that improve public guidance and demonstrate progress over time.
- Knowing that their work leads to better AI for Buddhist communities.

#### P4. AI-assisted evaluation creators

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

**Pains**

- Moving files, task instructions and references between tools interrupts their workflow.
- They have to repeat decisions already discussed with their assistant.
- An assistant may misunderstand the evaluation method, alter data, invent references or make assumptions about what the creator wants.
- They may receive a plan without an actual completed evaluation.
- It is difficult to know whether the assistant's reported results reflect real evidence or unsupported claims.
- Unexpected costs or sharing of private work can undermine trust.

**Joys**

- Describing the desired evaluation naturally and seeing the intended work carried out reliably.
- Retaining control of important choices while delegating routine preparation and coordination.
- Getting a clear update on what has been tested and what remains unfinished.
- Returning to the project with a trustworthy and usable result without unnecessary administrative effort.

### 1.3 Primary jobs

The product has three primary jobs. They are expressed as user outcomes and apply across the four personas.

| Job | User outcome |
|---|---|
| J1. Find the best AI for a Buddhist task | Identify an AI or approach suitable for the user's particular task, language, tradition and quality requirements, with enough evidence to trust the choice. |
| J2. Evaluate and improve AI for Buddhist tasks | Establish credible evidence about AI performance, investigate weaknesses, compare alternatives and contribute to better reliability. |
| J3. Discover and share effective AI working methods | Learn and reuse useful approaches from the Buddhist community, and share one's own tested methods so others benefit. |

#### Job frequency and importance by persona

The following frequencies and relative importance are hypotheses for validation, not measured usage.

| Persona | J1. Find AI | J2. Evaluate and improve AI | J3. Discover/share methods |
|---|---|---|---|
| P1. Professionals and power users | When starting projects or considering a change of AI; critical | When results are inadequate, quality is at risk or new approaches appear; high | During ongoing work, potentially weekly; critical |
| P2. Buddhist public | When a question or translation need arises, or while reading a recommendation; critical | When noticing a misleading response or being invited to help; medium | When encountering useful or accessible advice worth sharing; medium |
| P3. Direct evaluation creators and graders | When choosing participants or investigating current AI performance; high | Regularly, according to research plans or assigned work; critical | When findings or successful approaches can help others; high |
| P4. AI-assisted evaluation creators | When initiating or interpreting a comparison; high | When initiating a study, testing a dataset or comparing a setup; critical | When reusing or communicating evaluation findings and tested methods; high |

### 1.4 User journeys

These journeys describe existing practices and desired outcomes. They are hypotheses to refine through direct observation.

#### J1. Find the best AI for a Buddhist task

1. The user encounters a question, text, recording or other Buddhist task.
2. They may ask colleagues, check social media, consult a community or try familiar AI systems.
3. They seek to determine which alternative best fits the material and constraints. They need to understand what evidence is relevant.
4. They decide on an AI or working method and try it in their real environment.
5. They check the output against their own knowledge, trusted sources or expert advice and reconsider if the approach fails.

**Central needs:** relevance, clarity, authenticity, evidence, confidence, time savings and understanding limitations.

#### J2. Evaluate and improve AI for Buddhist tasks

1. A problematic AI output, a research question, a new model or a planned study motivates an evaluation.
2. The organizer defines the specific task, material, languages, relevant traditions and what good performance means.
3. They gather examples and appropriate references, choose what to compare and determine who or what should grade the outputs. A community contributor may simply supply a problematic example and its context.
4. Direct creators organize the study themselves. AI-assisted creators delegate the preparation and coordination to their assistant while retaining control of consequential choices.
5. Graders examine outputs using relevant criteria. The team investigates disagreements and distinguishes verified errors from valid alternatives.
6. The organizer interprets results within the actual scope of the evidence, shares useful findings and decides what to test or improve next.

**Central needs:** clear criteria, valid evidence, low-friction participation, trustworthy judgments, reproducibility, control of resources, and meaningful feedback.

#### J3. Discover and share effective AI working methods

1. The user has a Buddhist task that requires an effective approach or wants to improve what they already do.
2. They discover an approach through colleagues, community discussions, online resources or a reported evaluation.
3. They understand the context and necessary ingredients and determine whether it fits their project.
4. They try and adapt the approach to their own material, preserving important instructions and verifying results.
5. If successful, they share enough information and evidence for others to learn from it. If it fails, they share the limitations or provide improved examples.

**Central needs:** findability, relevance, practical instructions, reproducibility, recognition of contributors and confidence about what has been tested.

### 1.5 Task priorities and user needs

The two primary tasks for public discovery are always **Buddhist Knowledge** and **Buddhist Translation**.

| Task | Need |
|---|---|
| Buddhist Knowledge | Disseminate accurate, authentic and appropriately contextualized Buddhist teachings, explanations and answers. Respect legitimate variation by tradition and distinguish reliable evidence from unsupported claims. |
| Buddhist Translation | Preserve meaning, terminology and source fidelity while producing appropriate, readable target-language text. Consider language pair, literary genre and intended audience. |
| Other Buddhist project tasks | Support project work that makes Buddhist material accessible or usable, including OCR, speech-to-text, TOC extraction, proofreading, text segmentation, search, retrieval, summarization and alignment. |

These other tasks are significant to professionals and power users. Their success criteria depend on the specific task. There is no single universal measure of quality across all Buddhist AI tasks.

### 1.6 Evidence and open questions

**Current evidence from the product lead**

- The current website is more likely to attract intensive AI users than casual readers because they have greater motivation to seek and compare recommendations.
- BuddhistAI is working with monasteries and Buddhist institutions to recruit evaluators and uses a paid evaluation team.
- BuddhistAI has created social media accounts on major platforms and intends to use community outreach to collect examples of AI failures and communicate findings.
- Some creators already use external assistants to prepare their work and would prefer to delegate evaluation creation to those assistants.

**What remains to be measured**

- Actual active-user distribution across the four personas, including social referrals and assistant-assisted usage.
- Which tasks, language pairs and genres users need most often.
- Where users currently discover AI recommendations, and what makes them trust or act on those recommendations.
- How long people spend searching for suitable AI, setting up evaluations, grading examples and reproducing working methods.
- Which parts of direct evaluation creation and assistant-assisted creation produce the greatest friction.
- Which publicly reported AI failures contain useful evidence and how many become meaningful test cases.
- What prevents invited specialists from participating and completing their work.
- How people value findings, reports, videos and published examples after seeing them.

Gather evidence through firsthand user interviews, observations of actual work, feedback from Buddhist communities, qualitative evaluation notes, and quantitative analytics. Treat current figures as initial planning estimates. Do not invent measurements.

## 2. Product solutions — experience and outcomes

This section describes the qualities and services the product should provide. Detailed interfaces and technical choices are deliberately outside this constitution.

### 2.1 Help users find the best AI

- Make evidence relevant to the user's specific Buddhist task, language or language pair, tradition, genre and use case.
- Communicate conclusions simply enough for the general public while allowing professionals to understand what was actually tested.
- Explain why a recommendation is credible, what limitations remain and when evidence is insufficient.
- Help users compare quality with practical considerations such as time and cost when relevant.
- Ensure Buddhist Knowledge and Buddhist Translation have the greatest prominence. Make other Buddhist project tasks discoverable without crowding the principal public needs.

### 2.2 Help users evaluate and improve AI

- Let evaluation creators establish clear intentions, criteria, evidence and desired outcomes, with appropriate guidance for their experience.
- Give direct creators control over their evaluation process and reduce repeated administrative effort.
- Give AI-assisted creators a distinct experience appropriate to delegation through their own preferred assistant. They should not have to recreate work or repeat decisions they have already made, and must understand what is actually completed.
- Enable graders and specialists to contribute efficiently in the areas where they have expertise. Make the scope of the work and its purpose clear while reducing distractions.
- Encourage valid comparisons, consistent criteria, independent assessment and honest documentation of uncertainty.
- Allow people without formal expertise to contribute an example of an AI failure for specialist review, including sufficient context for someone else to assess it.
- Respect the origin, rights and confidentiality of evaluation material and clearly communicate relevant costs and publication consequences.

### 2.3 Help users discover and share working methods

- Preserve the practical knowledge of how people successfully use AI for Buddhist tasks.
- Make approaches understandable, reusable and appropriate to the user's context.
- Link claims about effective approaches to credible evidence wherever available, and distinguish tested approaches from untested guidance.
- Encourage people to share what they have learned, including known limitations and failures.
- Respect contributors' expertise, sources and rights.

### 2.4 Community outreach and shared learning

The website is part of a broader community effort. BuddhistAI's social channels and community groups should make evaluation evidence accessible and encourage contributions from people who never think of themselves as AI evaluators.

We aim to provide useful **weekly findings** about AI performance for specific Buddhist tasks and languages, and **short videos every week** that explain an important discovery, demonstrate an AI mistake or offer useful guidance. People who want more detail should be able to find the underlying evidence and understand its limitations.

Encourage the Buddhist public to share an example when AI handles Buddhist knowledge or a translation poorly, through social media, including Facebook, WhatsApp groups and other communities. People should be able to contribute without mastering evaluation methodology. Specialists and the BuddhistAI evaluation team can investigate suitable examples, refine the evidence, evaluate relevant alternatives and communicate what was learned.

This creates an ongoing relationship with communities:

- People learn which AI may be suitable for their needs.
- People share weaknesses they observe in real use.
- Qualified specialists investigate and evaluate the weaknesses.
- The community receives useful, evidence-backed findings and can contribute again.

Make this effort accessible across the languages and communities being served. Be accurate about the scope of findings and do not claim that a narrow evaluation establishes which AI is best for all Buddhist purposes.

### 2.5 Data and content needs

- Credible sources, accepted reference translations, questions and examples appropriate to the task and tradition.
- Evaluation material with provenance, context, rights and clearly defined criteria.
- Reviewed examples of AI failure, with enough evidence to understand what went wrong.
- Assessments from appropriately qualified graders, with transparency about disagreements and limitations.
- Accurate, current evaluation findings that preserve the context of what was tested.
- Shareable descriptions of effective AI working methods, including the conditions and limitations of success.
- Public-friendly reports and videos grounded in evidence.

### 2.6 Success measures

Initial numerical targets are proposed planning targets, not current performance or validated benchmarks. Establish baselines, segment results by persona, and adjust through evidence.

| Outcome | Measure | Initial target |
|---|---|---:|
| Users find relevant AI | Share of tested users who identify a suitable AI or setup for their stated task | 80% |
| Discovery is efficient | Median time to find a relevant recommendation in a usability test | Under 2 minutes |
| Direct creators can evaluate | Share who successfully establish and initiate their intended evaluation in a usability test | 80% |
| AI-assisted creators can delegate | Share who can progress from a dataset and clear instruction to a correctly configured evaluation without unnecessary manual re-entry, in an end-to-end test | 80% |
| Graders can contribute effectively | Completion of assigned evaluation work; time and friction per reviewed example; reviewer agreement where appropriate | Establish baseline |
| Evidence is trustworthy | Published evaluation results with documented task, material, method and limitations | 100% |
| Community reports become evidence | Usable reports received, reviewed and converted to suitable evaluation cases; time from report to reviewed outcome | Track weekly; establish baseline |
| Methods are reproducible | Published reusable methods with sufficient instructions and stated limitations | 100% |
| People can reuse approaches | Share who successfully reproduce a selected method in a usability test | 80% |
| Community receives ongoing findings | Evidence-backed summaries and short videos | At least one of each weekly |
| Community participates | Engaged readers/viewers, meaningful comments, failure reports, participating graders and active visits or assistant-mediated use | Track weekly; establish baseline |

### Strict rules

| | Ideal | Maximum |
|---|---:|---:|
| Primary user personas | 1–3 | 5 |
| Primary jobs per product | 1–3 | 5 |
| Total audience distribution across personas | 100% | 100% |

There are currently **4 personas**, justified by the substantially different journeys of direct and AI-assisted evaluation creators. There are **3 primary jobs**. Revisit the distinctions using user research and actual usage.

- Every proposed feature, service or outreach activity must contribute directly to at least one primary job by helping users accomplish it, reducing pain or increasing joy.
- Start with as few personas and primary jobs as possible. Expand only when firsthand experience and analytics justify it.
- Clearly distinguish estimated figures from measured evidence.
- Give primary prominence to Buddhist Knowledge and Buddhist Translation while accounting for other Buddhist project tasks.
- Preserve authentic Dharma, relevant context, evidence quality and honest communication of uncertainty.
- Keep the constitution focused on users, their experience and outcomes. Detailed technical designs and implementation decisions are maintained separately.
