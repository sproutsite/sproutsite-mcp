# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## 0.2.4 (2026-12-28)

### Changed

- The landing page header shows the Sproutsite logo with its name instead of the symbol alone.

## 0.2.3 (2026-12-28)

### Added

- `server.json` describes the public server for the official MCP Registry as `dev.sproutsite/mcp`. Publishing a GitHub release now updates the registry entry through the `Publish to the MCP Registry` workflow.

### Changed

- The landing page and favicon use the current Sproutsite symbol instead of the former logo.

## 0.2.2 (2026-12-15)

### Security

- Update the indirect dependency `cross-spawn` from 7.0.6 to 7.1.2 to fix a command injection on Windows when spawning batch files ([GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)). The Docker image runs on Linux and was not affected.

### Fixed

- Page introductions without their own heading use the page heading in summaries, including introductions with the `page-hero` section ID introduced by Sproutsite commit `b72138206183edb59dd3f628a84d1e8602681690`.

## 0.2.1 (2026-12-10)

- Report MCP clients to Matomo even when their user agent looks like a bot, so usage from tools such as Node.js-based clients is no longer discarded.

## 0.2.0 (2026-12-10)

- Add optional usage tracking with Matomo for searches, document and component retrieval, and connecting clients, configured through `MATOMO_URL`, `MATOMO_SITE_ID` and `MATOMO_TOKEN`.

## 0.1.3 (2026-11-30)

- Add the Sproutsite logo as the favicon on the MCP landing page.

## 0.1.2 (2026-11-30)

- Display the running MCP server version on the landing page.

## 0.1.1 (2026-11-21)

- Add concise summaries and retrieval by section ID to `get_document` and `get_component`, with standalone Markdown for text-only clients.
- Serve a branded landing page and document how to route it alongside the MCP endpoint behind Traefik.
- Document the changelog format and versioning conventions.

## 0.1.0 (2026-11-21)

- Add a read-only MCP server over Streamable HTTP with English and German documentation search, page retrieval, and component lookup.
- Support self-hosting with Docker Compose and validated runtime snapshots that can be switched or rolled back without rebuilding the image.
- Document local and self-hosted client connections and license the server under Apache-2.0.
