# Tool reference

The server provides three read-only tools. For setup in Claude Code, Codex and other agents, see the [README](../README.md#connect-your-coding-agent) and the guide [Connect the Sproutsite MCP server](https://sproutsite.dev/documentation/getting-started/your-website/coding-agents/#mcp-server-connect-the-sproutsite-mcp-server).

| Tool | Example input | Result |
| --- | --- | --- |
| `search_documentation` | `{"query":"Accordion","language":"en","limit":5}` | Ranked documentation and showcase pages with stable IDs. The default limit is 5 and the maximum is 20. |
| `get_document` | `{"id":"showcase/accordions","language":"de"}` | The page's full Markdown, translations and ordered sections, including examples and their notices. |
| `get_component` | `{"name":"Accordion","language":"de"}` | The public export name, import path and mapped guide with its examples, documented tables and notices. |

All entries include the canonical source `url`, `language` and `sproutsiteVersion`. English (`en`) is the default, and German (`de`) is available through `language`. A locale-qualified document ID such as `showcase/accordions:de` selects its own language when the parameter is omitted. You can use the parameter to request the same page in another language. Results only use content available in the selected language. Examples retain the original alerts and badges in their sections, including open and partly available features.

## Retrieve a summary or one section

Use the same optional parameters for `get_document` and `get_component`.

- `view: "summary"` returns the title, short description and ordered list of sections with their stable IDs and headings. A section entry includes its anchor when available.
- `sectionId` takes an ID from that list and returns one section with its Markdown, imports, examples, tables and notices. Its source URL links directly to the section when the snapshot provides an anchor.

Use one parameter at a time. Omit both for the full response. The two smaller views provide structured data and a standalone Markdown fallback for text-only clients.

| Tool | Summary arguments | Single-section arguments |
| --- | --- | --- |
| `get_document` | `{"id":"showcase/layout","language":"en","view":"summary"}` | `{"id":"showcase/layout","language":"en","sectionId":"dividers"}` |
| `get_component` | `{"name":"Columns","language":"de","view":"summary"}` | `{"name":"Columns","language":"de","sectionId":"dividers"}` |

Section IDs are the section file names without their number, for example `dividers` for `10-dividers.mdx`, so they stay the same when sections are reordered. Snapshots exported before Sproutsite 0.6.4 use numbered IDs such as `08-dividers`.

## Transport

The endpoint is unauthenticated and stateless. It accepts MCP over POST at `/mcp` using Streamable HTTP and returns JSON. Clients that send an `Origin` header must use an origin allowed by the [server](../src/http.ts). See the [official MCP TypeScript SDK transport guide](https://ts.sdk.modelcontextprotocol.io/server).
