# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
MongoDB, Express, React and Node.js as specified by the assessment.

## Users
On-call software engineers working in a small team. Reviewers should also be able to reproduce an incident on a local machine.

## Product Purpose
Relay keeps the current state of an outage and its history together. An engineer can triage, assign, post updates, resolve and reopen a case without losing handoff context.

## Operating Context
An engineer investigates a checkout outage, checks the service, records an observation and reports recovery. The same record can be followed on a phone.

## Capabilities and Constraints
One shared workspace for a local demo. Capture status, owner, severity and service. Detect competing edits. Keep setup simple and document how to verify persistence. Authentication and alert ingestion are outside this exercise.

## Evidence on Hand
All example incidents and owners are fictional. No live production service is connected.

## Product Principles
- Make the next action obvious.
- Preserve the record when a problem recurs.
- Never replace newer information silently.
- Keep all main actions available from the keyboard.
