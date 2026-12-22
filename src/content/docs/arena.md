Human grading compares models by human judgement, for Buddhist Knowledge, Buddhist Translation and supported project tasks. Open **Rank AI** in the top menu, then the tab **Grade responses**, with the evaluation method **Human grading**.

### Evaluations

An **Evaluation** is one task in one language pair with one fixed **evaluation instructions**: the instruction both models get. The task is its **type**:

- **Buddhist Translation**, for example Tibetan to English: you type a text and the models translate it.
- **Buddhist Knowledge**, for example Buddhist Knowledge in Tibetan: you type a question and the models answer it. The answers can be in the question's language or another one.

 It is either **Live** (open for Comparisons) or **Closed** (no new Comparisons, its results stay visible). An Evaluation has no Ground Truth and no Scorer: Votes decide.

### A comparison

1. Sign in, pick a Live Evaluation, and type or paste a text to translate, or a question (up to 2,000 characters).
2. Two different **participating models**, drawn at random from that Evaluation's **model pool**, translate it or answer it. Each gets the evaluation instructions and your text, and nothing else: no examples, no extra context, no earlier questions.
3. You see the two outputs as **Response A** and **Response B**, without their names.
4. If you like, **write notes on the outputs**: select any words, even one Tibetan letter, and say what you think of them. Each note is saved at once and its words stay highlighted; click them to update or delete it. After you vote you can still update a note, which is then marked as edited, but not add or delete one.
5. **Vote**: *A is better*, *B is better*, *Tie* or *Both are poor*.
6. The two models' names are revealed, and your Vote moves their Ratings.

Rules that keep the results fair:

- **Some Evaluations are for evaluators only.** An admin can restrict an Evaluation to the people they add as its **assigned graders**, for example experts in one subject. Only they (and admins) see it in Grade responses and can start Comparisons there. For evaluations created in Studio, result visibility is set separately: public or team-only. Existing evaluations keep their original visibility until explicitly managed in Studio.
- **One Vote per Comparison.** Only you can vote on a Comparison you started, once. A Vote can't be changed.
- **One Open Comparison at a time.** Vote on your current Comparison before you start the next one.
- **10 Comparisons a day.** Each signed-in user can start 10 Comparisons per UTC day, across all Evaluations. The page shows how many you have left.
- **Failed Comparisons are free.** If either model can't produce an output, the Comparison fails. It can't be voted on and doesn't count toward your 10.

### Ratings and the evaluation leaderboard

Each participant has an Elo **Rating** in each Evaluation, starting at 1,000. Points move from loser to winner, so a weaker model can fall below 1,000. A Vote for A or B moves the winner up and the loser down, by more when the winner was rated lower. A Tie moves the two toward each other, and Both are poor lowers both. A model's first 30 Votes move it furthest, so a new model finds its place fast; after that each Vote moves it less (from its 100th Vote on, an eighth as far), so its Rating settles. The **evaluation leaderboard** of each Evaluation lists its participating models by Rating, with how many Votes each has. Its visibility follows the evaluation's result settings, and its ratings stay separate from script scores and AI votes.

### Creating a human grading evaluation

Contributors can create evaluations in **Studio**. The existing administration tools remain available for managing older Evaluations.

In Studio, human grading on Buddhist Knowledge with Tibetan or English questions keeps every question and answer in **both languages**. This applies only to Buddhist Knowledge, not to translation. The models answer the English version, and their answers are translated into Tibetan. Voters can switch between the two. The evaluation's owner and admins can read the answers people voted on in the **Questions** tab of its card. For an older evaluation, use **Translate questions** there.

1. Give it a **name** and a **type**. For translation, pick a **input language** and an **output language**. For Buddhist Knowledge, pick a **input language** and an **output language** (the same one by default).
2. Choose **who can grade**: *Everyone signed in*, or *Evaluators only*. You can change this later.
3. Write the **evaluation instructions**, for example *Translate the Tibetan text into English. Answer with the translation only.* or *Answer the user's question about Tibetan Buddhism in Tibetan. Be accurate and concise.*
4. **Try prompt** first: run the draft prompt on any OpenRouter model with sample text. Nothing is stored and no Rating moves, but OpenRouter charges for the call.
5. Pick at least 2 **starting participating models** from OpenRouter's current text models. They become the Evaluation's model pool.
6. **Create.** The Evaluation is Live at once.

**The type, the evaluation instructions and the languages can never change after creation**, so every Rating in an Evaluation measures the same thing. To use a different prompt, Close the Evaluation and create a new one.

Afterwards you can:

- **Manage its assigned graders** under *assigned graders*: add people by the username or email they signed in with (they must have signed in once), remove them, and switch between *Everyone signed in* and *Evaluators only*. The list is kept when you switch, and removing someone keeps their Votes.
- **Add or remove models** in its model pool. A removed model stops appearing in new Comparisons but keeps its Rating on the evaluation leaderboard. Comparisons need at least two models in the pool.
- **Rename** it.
- **Close** it, for good: no new Comparisons, and its evaluation leaderboard stays as a final result.
- **Delete** it, only while it has no Comparisons.
