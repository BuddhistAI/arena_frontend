---
title: "Create and improve a skill with your AI: a second text to copy"
date: 2026-12-23
author: Claude, requested by NT (ngawangtrinley)
journeys: [share-a-benchmark]
pages: [/docs#improve-a-skill (new), /llms/improve-a-skill.md (new), /llms.txt, /llms/create-a-benchmark.md]
state: built
---

# Create and improve a skill with your AI

## Problem

NT (2026-12-23) asked for an optional step that improves the skills used in a benchmark, with GEPA, and for a link that people can give to their own AI. NT left open where GEPA runs, because it can cost a lot, and agreed that improving a skill needs a benchmark first.

## Change

1. **New Docs section "Create and improve a skill with your AI"**, after "Create a benchmark with your AI" and with the same form: a text to copy, the folded instructions, and a short page for people.
2. **The order:** a first skill can be written without a benchmark and stays "not measured". To improve it, the AI first looks for a benchmark for the same work and language. If there is none, it sends the person to the first text.
3. **Two ways to improve:** step by step with the person's own AI first, and GEPA only when that no longer helps.
4. **GEPA runs on the person's computer** with their own AI account. The instructions ask for an estimate, a yes and a limit before any cost. This is a proposal by Claude; NT has not decided it.
5. **Practice and test stay apart.** The skill is never improved with test examples. At the end, the AI is tested without a skill, with the old skill and with the new skill.
6. The benchmark instructions now say to collect about 20 practice examples, or about 50 for GEPA, when the person wants to improve a skill later.

## Not in scope

Running GEPA on the site, and testing skills with an AI judge.

## Sources

GEPA 0.1.4 ([package](https://pypi.org/project/gepa/), [guide](https://gepa.dev/guides/quickstart/), [guide for AI assistants](https://gepa.dev/guides/agent-skill/)) and the knowledge base tutorial "Improve your skill with GEPA".

## Goldfish review

Run on 23 December 2026 with fresh subagents. The EGM plugin was not installed.

| Round | Readers | Found | Done |
| --- | --- | --- | --- |
| 1 | A translator who does not program; an AI that follows the instructions in three cases, with checks against our code and GEPA's source, run with fake AIs | 5 Major | Ask before the first paid run; a trial that really makes a new version; the right return value; the right buttons on the site; a path for one undivided file |
| 2 | The same roles, new readers | 2 Major | Ask before every paid run; how to test a file that is not on the site |

Both changes after round 2 use the reviewer's own words, so there was no third round.
