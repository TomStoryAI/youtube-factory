# Architecture & Non-Functional Documentation

This folder documents how the YouTube Factory works as a system and which non-functional
properties it has today.

- [Overview](overview.md) — context, components, data flows, repo tour, "where to change what".
- [Non-functional requirements](non-functional.md) — as-built NFRs: local-first, privacy,
  security, cost, reliability, human gates, performance, portability, maintainability,
  observability, extensibility — each with current state, constraints and known gaps.
- [Security model](security-model.md) — assets, trust boundaries, token handling, threat model.
- [Decisions](decisions/) — retrospective ADRs for the architectural choices already made.

The OKF wiki (`wiki/`) stays the place for domain learnings (YouTube hooks, production, release,
platforms). This folder is for engineering readers who need the system picture.
