### Compare your own Claude

1. In [Studio](/studio?action=personal), save a private profile for your usual Claude project. Record the model version if you know it. The profile helps you track your setup. BuddhistAI cannot read Claude’s memory, chats or skills.
2. Start with one passage or paste up to 100, one per line. Copy the prompt into your usual Claude project and paste its reply back. For several passages, keep the numbered JSON reply intact.
3. For a free comparison within BuddhistAI, paste a second reply from a fresh session with memory, skills and project instructions off. Use the same model version when possible. You can also generate each baseline with your own API key. Your provider receives the shared instruction and source passage and may charge for each request.
4. Pick the translation you prefer for each passage. The order changes randomly. Results reflect your preferences, and you might recognize your own Claude’s style. Choose **Compare another model** to reuse your passages and replies.

Only you can see these studies in Studio. You can resume or delete them there. Deleting a profile leaves earlier comparisons intact.

### Set up a test

In [Studio](/studio?action=create), name your test and choose an existing task or **+ New task**. Set both languages. Add context when the tradition, topic or text affects the answer.

Choose **one** method. For human or AI grading, pick at least two participants. Leave a model as it is or attach a skill. For AI grading, choose one to three judges that are not participants, and write the criteria. For rule-based grading, select a scorer and supply the inputs and matching private references together. The exact file formats, with examples, are in [Choose a type of grading and prepare data](/docs#evaluation-guide).

Save a draft to finish later. Check your task, languages, method and models before publishing.

### Who can participate?

- Published tests, their progress, and their results are visible to everyone. Drafts stay with their creator until publication.
- **Open voting** lets anyone signed in vote and contribute.
- **Assigned reviewers** limits participation to the creator and selected reviewers, with administrator oversight. It does not hide the test or its rankings.
- In Studio, choose participants and add **Questions** or **Examples** on the same page. Paste one item per line or upload a file. The first set you save becomes version 1. Later contributions go through review.

### Plan the workload and cost

- **Most used** ranks model IDs by how many published public tests include them. Each test counts once. Country describes the developer, not where a model runs. License filters use known releases and exclude unknowns.
- With 20 questions and 10 models, every pair requires 20 × 45 = 900 comparisons. Covering every model once takes 20 × 5 = 100 comparisons in a balanced plan. Human matchups can repeat. Reviewer hours include all reviewers combined.
- The cost preview uses provider prices and adjustable answer length. It does not start a run. Confirm your funding and actual run limits before launching. Use **Reviewers** to assign registered users by username or email before publishing. Reviewers do not gain control over settings or inference spending.
- Completed tests appear first in Best AI for your work and All tests. Each card shows its result status and actual test date. Human grading shows the last vote date; older script results without a saved scoring timestamp say that the date was not recorded.

Reviewers need to have signed in once. Send them the test link separately. Adding a reviewer does not send an invitation email.

### Improve a benchmark

Open a test in Studio and contribute a question, an example or a file of examples. Give enough context to explain what the case is testing. The owner reviews the contribution before it becomes part of an accepted dataset version.

References and expected answers are restricted. Public dataset downloads contain inputs, not private reference answers. A scored benchmark is locked after its first submission: later contributions must not silently change the test material behind existing rankings. Prepare a new version or test when the fixed benchmark needs to change.

### Run AI grading

Select the models, judges, rubric, accepted test material, and run limits. Starting a run queues real inference work when a configured worker is available. Model and judge calls consume inference credits.

The run records its configuration, dataset version, progress, comparison outcomes, explanations, and measured usage. Human votes and AI votes remain separate. A queued, failed, cancelled, or incomplete run must not be read as a completed benchmark.

A run's budget is an execution guard, not a quoted invoice. Providers can report usage only after a call completes; inspect the recorded usage and any limitations before planning a larger batch.

### Reuse and improve skills

A recommendation is useful when you can reproduce its setup. Follow the **Get skill** or **Get setup** action where an evaluated artifact is available, and check its instructions and version.

To improve a skill with your own AI, see [Create and improve a skill with your AI](/docs#improve-a-skill). For other optimization workflows, open [What works: GEPA](/what-works?type=guides&q=GEPA). Keep development examples separate from held-out test examples. Optimizing on the same cases used to report a ranking can overstate how well a skill will work on new material.

### Share resources and support

Open **What works** to learn how other people use AI for Buddhist projects. Select a workflow to see its steps, models, prompt, skill links, and limitations. **Copy setup** copies the complete instructions, **Download .md** saves a reusable Markdown file, and **Copy link** gives you a direct link to that public workflow. Reading and downloading do not require an account.

Choose **Share how you use AI** to contribute your own setup. **Prepare a post with your AI** gives you a prompt that helps your AI assistant fill in each field. Give it a clear name, say what it helps people do, and describe the steps in order. Include the model version and reusable prompt where they matter. You can share a complete workflow here without maintaining a separate website. Optional skill links and a test link help others reproduce and assess it.

Submissions go through review before appearing publicly. A test link is supplied by the author: check that it tested the same setup. The included starter workflows are untested examples, so adapt them and review the output before relying on it.

Suggest a project, dataset, tool or skill from **Resources** (in the footer), and share a workflow or guide from **What works**. Suggestions are saved for review before they appear publicly. Use a direct project or documentation link and describe what is available.

**Support** distinguishes recurring commitments, a dated budget report, and proposed contributions. An allocation such as $100 per month is not necessarily the balance remaining today. Funding offers are recorded for follow-up; entering an amount does not charge you.
