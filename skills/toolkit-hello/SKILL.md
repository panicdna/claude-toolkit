---
name: toolkit-hello
description: Minimal example skill used to verify that this repository registers correctly in a skill catalog. Use when checking end-to-end registration, or as a starting template for a new skill.
---

# Toolkit Hello

A deliberately tiny skill. It exists so this repository carries **both** a skill and an
agent, which makes it useful for verifying how a catalog detects and gates each component
kind independently.

## When to use

- Verifying that a registration pipeline picks up `skills/<slug>/SKILL.md`.
- Confirming that component kinds are gated independently — a catalog with agents disabled
  should list the skill from this repo and ignore `agents/code-reviewer.md`.
- As a copy-paste starting point for a real skill.

## What a minimal skill needs

1. A `SKILL.md` whose frontmatter has a non-empty `name` and `description`.
2. A location the catalog recognises — repository root, or one of the standard
   directories (`skills/`, `.claude/skills/`, `.github/skills/`, …).

That is the whole contract. Everything below the frontmatter is prose for the agent that
loads the skill.

## Instructions

When invoked, greet the user and state which repository you came from:

> Hello from **claude-toolkit**. This repository also ships the `code-reviewer` agent.

Then stop. This skill performs no other action by design — it stays trivial so that a
failure here points at the registration pipeline rather than at the skill's own logic.
