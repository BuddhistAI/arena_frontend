# AI-assisted evaluation creation — proposed product design

Related constitution: [BuddhistAI.org Product Constitution](../product-constitution.md), persona P4 and job J2.

This proposal is separate from the constitution. It describes possible implementation requirements, not currently available features.

An external assistant such as Claude or ChatGPT should be able to accept a user's dataset and evaluation intent, prepare and validate the data, help choose grading approach and participants, create and configure a draft, check costs and visibility, launch with authorization, check progress and return a stable result link. Existing Studio and HTTP API workflows remain supported.

- Maintain machine-readable docs, OpenAPI and example datasets for current functionality and accurate validation.
- Design scoped, revocable authenticated integration (e.g. MCP and API tools). Do not ask users to paste reusable credentials into conversations.
- Provide programmatic discovery of tasks, models, skills, benchmarks, methods and relevant cost limits; draft creation; dataset validation/upload; configuration; launch; status; and result retrieval.
- Preserve input provenance, rights, visibility, exact model/skill versions and benchmark versions, and offer safe retries and actionable feedback.
- Confirm the user-authorized scope for publication, charges and data access and distinguish incomplete work from successful outcomes.
- Demonstrate the workflow using a real permitted dataset before describing it as available. Test direct and assisted journeys separately.
