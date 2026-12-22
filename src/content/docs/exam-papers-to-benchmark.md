This section explains how to turn exam papers into a test for AI. The method does not depend on this site: you can follow it with other tools. It is made for a common situation: there are good exam questions, but no money to pay experts to write every correct answer.

The main idea: experts correct the answers of AI models. AI models then use these corrections to write the correct answers, and an expert confirms each one.

### The steps

1. **Choose the papers.** Write down the source, year, level, subject and permission of each paper. Keep some papers that were never published apart, for a private test.
2. **Digitize.** Type the paper or use text recognition. A person compares every question with the scan and marks words that are not clear. Text recognition with AI can change old spellings without a sign ([study](https://arxiv.org/pdf/2510.06743)).
3. **Prepare the questions.** Split the paper into questions. Keep the original words. Record the marks, the textbook and the tradition.
4. **Collect answers.** Ask about 15 different models, with the same instructions. Save the model version and the date.
5. **Experts correct.** An expert sees three answers side by side, without model names. The expert marks the errors, says what is missing, gives each answer correct, partly correct or wrong, and notes the source. This way of marking errors side by side is called cESA. In a translation study it was faster than looking at one answer at a time, and the experts agreed more ([study](https://aclanthology.org/2026.wmt-main.47.pdf)).
6. **AI models write the correct answer.** Several different models get the question, the marked answers and the corrections. Each writes a correct answer with marking points and the source. When they disagree, the question goes to the expert first.
7. **An expert confirms.** The expert accepts, corrects or rejects each answer. An answer that is not confirmed stays a draft and is never used to grade.
8. **Measure the difficulty.** Difficulty is the share of a fixed group of models that answered correctly. Easy questions stay in the test.
9. **Make multiple-choice questions, if you need them.** The right option is an AI answer that the expert marked fully correct, or the confirmed answer. The wrong options are real mistakes from different models. All options have a similar length and style, and a person checks them again.
10. **Test the test.** Give the multiple-choice options to a model without the question: if it often finds the right one, the options give the answer away. Compare the grades of an AI judge with the grades of an expert on answers that the judge has not seen.
11. **Publish with a version number.** The open answers give the main score. Show the multiple-choice score separately. Keep one part private. Correct errors in a new version.

### Three rules that protect the quality

- **An expert confirms every answer that AI wrote.** In one study, AI grading agreed well with people when an expert had checked the correct answer, and badly when the model used its own wrong answer ([study](https://arxiv.org/html/2503.05061)).
- **Each correct answer has marking points,** so that people and AI judges grade the same things. AI judges that wrote their own criteria did much worse than with criteria from people ([study](https://arxiv.org/html/2603.01562v2)).
- **A second expert repeats a part of the work,** at least 10 questions. Some answers are also written by an expert who has not seen the AI answers. People who correct an AI draft are faster, but they can miss its errors ([study](https://arxiv.org/html/2511.19940v1)).

### How this compares with the best practice today

| Question | Best practice today | This method |
|---|---|---|
| Who decides what is correct? | Experts. [HealthBench](https://arxiv.org/html/2505.08775v1) worked with 262 physicians | An expert confirms every answer. AI writes the first text |
| How are open answers graded? | With marking points for each question | The same |
| How is the test checked? | Independent review. A check of [Humanity's Last Exam](https://arxiv.org/pdf/2602.13964v3) found many questions with problems | A second expert, answers written without seeing the AI, and known errors added on purpose |
| What is published? | Version, limits, uncertainty and a way to repeat the test ([BetterBench](https://arxiv.org/html/2411.12990v1)) | The same, with one private part |

The part that is new is step 6: AI models write the answer from an expert's corrections. We found no study that tests exactly this. Start with a small pilot of 30 to 50 questions and measure how often the expert changes the answer.

### What this site can do today

| Step | Today |
|---|---|
| Add the questions of an exam paper (2, 3) | The BuddhistAI team, on the [Tests](/tests) page |
| Collect answers of several models (4) | Yes, in [Studio](/studio?action=create). For Tibetan questions graded by people, the models answer an English translation |
| Compare answers (5) | Yes, two answers side by side. Three answers with marked errors: planned |
| Write and confirm correct answers (6, 7) | Planned |
| Difficulty and multiple choice (8, 9) | Planned |

If you have exam papers and want to use them, see [Partners](/partners) or [ask for help](/evaluations/help).
