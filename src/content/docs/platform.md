## Create an evaluation in Studio

Sign in and open **Studio → Create an evaluation**. Choose a task, input and output languages, and any context tags. Write the instruction the models should follow, or import a skill. Choose which methods this evaluation will use.

Save a draft while you prepare the setup. Publishing makes the configured evaluation available according to its access settings. For voting, you need a model pool with at least two models. For script scoring, choose a scoring method (such as CER or WER) in the setup, save, then attach the test inputs and reference answers. The method is fixed once the files are attached.

### Public evaluations, open or assigned voting

- Published evaluations, their progress, and their results are visible to everyone. Drafts stay with their creator until publication.
- **Open voting** lets anyone signed in vote and contribute.
- **Assigned reviewers** limits participation to the creator and selected reviewers, with administrator oversight. It does not hide the evaluation or its rankings.
- In Studio, choose participants and add **Questions** or **Examples** on the same page. Paste one item per line or upload a file. The first set you save becomes version 1. Later contributions go through review.

- **Most used** ranks model IDs by how many published public evaluations include them. Each evaluation counts once. Country describes the developer, not where a model runs. License filters use known releases and exclude unknowns.
- With 20 questions and 10 models, every pair requires 20 × 45 = 900 comparisons. Covering every model once takes 20 × 5 = 100 comparisons in a balanced plan. Human matchups can repeat. Reviewer hours include all reviewers combined.
- The cost preview uses provider prices and adjustable answer length. It does not start a run. Confirm your funding and actual run limits before launching. Use **Reviewers** to assign registered users by username or email before publishing. Reviewers do not gain control over settings or inference spending.
- Completed evaluations appear first in Find the best AI and Leaderboards. Each card shows its result status and actual evaluation date. Human voting shows the last vote date; older script results without a saved scoring timestamp say that the date was not recorded.

Add evaluators by the username or email associated with an existing account. They need to have signed in once before they can be added. Adding a member grants access; it does not send an invitation email.

### Improve a benchmark

Open an evaluation in Studio and contribute a question, an example or a file of examples. Give enough context to explain what the case is testing. The owner reviews the contribution before it becomes part of an accepted dataset version.

References and expected answers are restricted. Public dataset downloads contain inputs, not private reference answers. A scored benchmark is locked after its first submission: later contributions must not silently change the test material behind existing rankings. Prepare a new version or evaluation when the fixed benchmark needs to change.

### Run AI voting

Select the models, judges, rubric, accepted test material, and run limits. Starting a run queues real inference work when a configured worker is available. Model and judge calls consume inference credits.

The run records its configuration, dataset version, progress, comparison outcomes, explanations, and measured usage. Human votes and AI votes remain separate. A queued, failed, cancelled, or incomplete run must not be read as a completed benchmark.

A run's budget is an execution guard, not a quoted invoice. Providers can report usage only after a call completes; inspect the recorded usage and any limitations before planning a larger batch.

### Reuse and improve skills

A recommendation is useful when you can reproduce its setup. Follow the **Get skill** or **Get setup** action where an evaluated artifact is available, and check its instructions and version.

For optimization workflows, open [Resources: GEPA](/resources?type=guides&q=GEPA). Keep development examples separate from held-out evaluation examples. Optimizing on the same cases used to report a ranking can overstate how well a skill will work on new material.

### Share resources and support

Open **Resources → Workflows** to learn how other people use AI for Buddhist projects. Select a workflow to see its steps, models, prompt, skill links, and limitations. **Copy setup** copies the complete instructions, **Download .md** saves a reusable Markdown file, and **Copy link** gives you a direct link to that public workflow. Reading and downloading do not require an account.

Choose **Share a workflow** to contribute your own setup. Give it a clear name, say what it helps people do, and describe the steps in order. Include the model version and reusable prompt where they matter. You can share a complete workflow here without maintaining a separate website. Optional skill links and an evaluation link help others reproduce and assess it.

Submissions go through review before appearing publicly. An evaluation link is supplied by the author: check that it tested the same setup. The included starter workflows are unevaluated examples, so adapt them and review the output before relying on it.

Suggest a project, dataset, tool, skill, or guide from **Resources**. Suggestions are saved for review before they appear publicly. Use a direct project or documentation link and describe what is available.

**Support** distinguishes recurring commitments, a dated budget report, and proposed contributions. An allocation such as $100 per month is not necessarily the balance remaining today. Funding offers are recorded for follow-up; entering an amount does not charge you.
