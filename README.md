<h1 align="center">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/sproutsite/sproutsite/main/public/brand/sproutsite-logo-horizontal-dark.svg">
        <img src="https://raw.githubusercontent.com/sproutsite/sproutsite/main/public/brand/sproutsite-logo-horizontal-light.svg" alt="Sproutsite" width="400">
    </picture>
</h1>

<div align="center">

[![Release](https://img.shields.io/github/v/release/sproutsite/sproutsite-mcp?sort=semver&label=release&logo=github&color=blue)](https://github.com/sproutsite/sproutsite-mcp/releases)
[![Node.js version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fsproutsite%2Fsproutsite-mcp%2Fmain%2Fpackage.json&query=%24.engines.node&label=node&logo=nodedotjs&logoColor=white&color=5FA04E)](https://github.com/sproutsite/sproutsite-mcp/blob/main/package.json)
[![License](https://img.shields.io/github/license/sproutsite/sproutsite-mcp?label=license&color=yellow)](https://github.com/sproutsite/sproutsite-mcp/blob/main/LICENSE)
[![Live](https://img.shields.io/badge/live-mcp.sproutsite.dev-0F9D8C)](https://mcp.sproutsite.dev/)
[![Website](https://img.shields.io/badge/website-sproutsite.dev-0F9D8C)](https://sproutsite.dev/)
[![Documentation](https://img.shields.io/badge/docs-sproutsite.dev-0B1F3A)](https://sproutsite.dev/documentation/)

</div>

**Sproutsite MCP — The Sproutsite documentation for your coding agent**

Sproutsite MCP is a public, read-only [MCP](https://modelcontextprotocol.io/) server for [Sproutsite](https://sproutsite.dev), the Agent-first Static CMS for Astro and TypeScript. It gives coding agents such as Claude Code or Codex the current Sproutsite documentation and Showcase: guides, components with their options, and code examples. The agent looks up how a building block works instead of guessing.

The server never sees your website files. Your agent sends only search terms, page IDs and component names.

[Website](https://sproutsite.dev) · [Setup guide](https://sproutsite.dev/documentation/getting-started/your-website/coding-agents/#mcp-server-connect-the-sproutsite-mcp-server) · [Showcase](https://sproutsite.dev/showcase/) · [Release notes](https://github.com/sproutsite/sproutsite-mcp/blob/main/CHANGELOG.md)

## Connect your coding agent

Websites created with `npm create sproutsite` are already connected. For other projects, add the server address `https://mcp.sproutsite.dev/mcp`.

**Claude Code:** create `.mcp.json` in your project folder.

```json
{
    "mcpServers": {
        "sproutsite": {
            "type": "http",
            "url": "https://mcp.sproutsite.dev/mcp"
        }
    }
}
```

**Codex:** create `.codex/config.toml`.

```toml
[mcp_servers.sproutsite]
url = "https://mcp.sproutsite.dev/mcp"
```

Other agents that support remote MCP servers over Streamable HTTP use the same address. Commit the file so everyone working on the website uses the same setup.

To check the connection, ask your agent: “Use the Sproutsite MCP server to explain the options of the Card component.” The answer should name the source page on sproutsite.dev.

## What your agent can look up

| Tool                   | What it returns                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| `search_documentation` | Guides and Showcase pages for a topic, in English or German.                                        |
| `get_document`         | A whole page, a short overview of its sections, or one section with its examples.                   |
| `get_component`        | A component's import, its options and usage examples, for example for `Card`, `Columns` or `Tabs`. |

Every answer links to its source page on sproutsite.dev and states the Sproutsite version it describes. If your website uses an older version, update `sproutsite` in your `package.json` or ask the agent to follow the installed version; see [Updates and backups](https://sproutsite.dev/documentation/getting-started/your-website/updates-and-backups/).

Example inputs, the summary and section views, and transport details are in the [tool reference](https://github.com/sproutsite/sproutsite-mcp/blob/main/docs/tools.md).

## Run your own instance

The server runs as a Docker container and serves a verified snapshot exported from Sproutsite. [Self-hosting and operations](https://github.com/sproutsite/sproutsite-mcp/blob/main/docs/self-hosting.md) covers preparing a snapshot, running it locally, switching and rolling back snapshots, deployment behind Traefik, and optional usage tracking with Matomo, which is off by default.

## Contributing

You need Node.js 24 LTS, npm, Git and Docker Compose.

```sh
git clone https://github.com/sproutsite/sproutsite-mcp.git
cd sproutsite-mcp
npm ci
npm test
```

| Command                                                | What it does                                                                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `npm run build`                                        | Compiles the server, tests and scripts into `dist/`.                                         |
| `npm test`                                             | Builds and runs the schema, provenance, digest and HTTP tests with a synthetic snapshot.     |
| `npm run import:snapshot -- <checkout> <commit> <dir>` | Imports and verifies a snapshot from a clean Sproutsite checkout.                            |
| `npm run verify:snapshot`                              | Verifies the snapshot in `MCP_DATA_DIR`.                                                     |
| `npm run test:client -- <url>`                         | Calls all three tools in English and German against a running server at the given `/mcp` URL. |

The export format is defined in the Sproutsite repository: [MCP export contract](https://github.com/sproutsite/sproutsite/blob/main/docs/mcp-export.md).

The public server is listed in the official MCP Registry as `dev.sproutsite/mcp`. Publishing a GitHub release updates the entry from `server.json`; see [MCP Registry](https://github.com/sproutsite/sproutsite-mcp/blob/main/docs/mcp-registry.md).

## Related projects

- [sproutsite](https://github.com/sproutsite/sproutsite): the library, documentation and Showcase that this server publishes.
- [create-sproutsite](https://github.com/sproutsite/create-sproutsite): the generator behind `npm create sproutsite`; new websites come with this server already configured.

## License

Sproutsite MCP is licensed under the Apache License, Version 2.0.

Copyright © 2026–2027 Björn Hempel.

See [LICENSE](https://github.com/sproutsite/sproutsite-mcp/blob/main/LICENSE) for the full license text.

This declaration covers the server's source code. The landing page bundles the Sproutsite logo and wave under Apache-2.0 with Sproutsite's LICENSE and NOTICE, and the Nunito and EB Garamond fonts under the SIL Open Font License; their license and attribution files are in [`public/licenses/`](https://github.com/sproutsite/sproutsite-mcp/tree/main/public/licenses), and their sources are listed in [Self-hosting and operations](https://github.com/sproutsite/sproutsite-mcp/blob/main/docs/self-hosting.md#landing-page-asset-sources). A mounted Sproutsite export keeps its original `LICENSE`, `NOTICE` and `THIRD_PARTY_NOTICES.md` unchanged. Runtime dependencies such as the MCP TypeScript SDK retain their own licenses.

The software license does not grant general trademark rights to the Sproutsite name, domain, or logos; see Section 6 of the license.
