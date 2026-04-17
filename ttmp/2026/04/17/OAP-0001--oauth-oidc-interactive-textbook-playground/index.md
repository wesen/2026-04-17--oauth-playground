---
Title: OAuth/OIDC Interactive Textbook Playground
Ticket: OAP-0001
Status: active
Topics:
    - backend
    - chat
DocType: index
Intent: long-term
Owners: []
RelatedFiles:
    - Path: ../../../../../../2026-04-17--client-side-chat/backend/cmd/chatd/main.go
      Note: Downstream consumer that will eventually get auth
    - Path: ../../../../../../corporate-headquarters/go-go-mcp/pkg/auth/oidc/exports.go
      Note: Small handler adapters alongside server.go
    - Path: ../../../../../../corporate-headquarters/go-go-mcp/pkg/auth/oidc/server.go
      Note: Source OIDC server to vendor into internal/oidc
    - Path: ../../../../../../corporate-headquarters/go-go-mcp/pkg/embeddable/examples/oidc/main.go
      Note: Reference wiring for the OIDC server
ExternalSources: []
Summary: ""
LastUpdated: 2026-04-17T14:59:46.379100931-04:00
WhatFor: ""
WhenToUse: ""
---


# OAuth/OIDC Interactive Textbook Playground

## Overview

<!-- Provide a brief overview of the ticket, its goals, and current status -->

## Key Links

- **Related Files**: See frontmatter RelatedFiles field
- **External Sources**: See frontmatter ExternalSources field

## Status

Current status: **active**

## Topics

- backend
- chat

## Tasks

See [tasks.md](./tasks.md) for the current task list.

## Changelog

See [changelog.md](./changelog.md) for recent changes and decisions.

## Structure

- design/ - Architecture and design documents
- reference/ - Prompt packs, API contracts, context summaries
- playbooks/ - Command sequences and test procedures
- scripts/ - Temporary code and tooling
- various/ - Working notes and research
- archive/ - Deprecated or reference-only artifacts
