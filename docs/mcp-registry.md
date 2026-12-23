# MCP Registry

The public server is listed in the [official MCP Registry](https://registry.modelcontextprotocol.io/) as `dev.sproutsite/mcp`. MCP clients and directories that read the registry find it there with its endpoint `https://mcp.sproutsite.dev/mcp`. This page is for maintainers; it is not needed to connect an agent or to run your own instance.

## What is published

[`server.json`](../server.json) describes the remote server: name, title, description, website, repository, icon and the Streamable HTTP endpoint. It lists no packages, because the server is not installed locally. The registry stores the metadata only; it does not check or proxy the endpoint.

- **Name:** `dev.sproutsite/mcp` is the reverse-DNS form of `sproutsite.dev`. Publishing under it requires proof of the domain through a DNS TXT record.
- **Version:** `server.json` carries the same version as `package.json` and `VERSION`; `npm test` fails when they differ. A version can be published once and never changed. Metadata-only corrections between releases use a suffix such as `0.2.3-1`.
- **Schema:** `$schema` names the registry schema the file follows. When the registry publishes a newer schema, update the URL and run `mcp-publisher validate`.

## Authentication

The registry verifies `sproutsite.dev` with an Ed25519 key pair:

- the public key is a TXT record on the apex domain `sproutsite.dev`: `v=MCPv1; k=ed25519; p=<base64 public key>`;
- the private key, as 64 hexadecimal characters, is the `MCP_PRIVATE_KEY` secret of the GitHub environment `mcp-registry` in this repository.

Keep the private key outside the repository. To rotate it, add the record for the new key next to the old one, replace the secret, publish once, then remove the old record. A record that stays in DNS keeps granting publish access.

## Automatic updates

[`.github/workflows/publish-mcp-registry.yml`](../.github/workflows/publish-mcp-registry.yml) runs when a GitHub release is published. It:

1. checks that the release tag equals the version in `server.json`, `package.json` and `VERSION`;
2. downloads the pinned `mcp-publisher` and verifies its Sigstore signature;
3. validates `server.json`, logs in with the DNS key and publishes.

An identical version that is already published is skipped, so the workflow can be rerun from the Actions tab (**Run workflow**) after a failure. To update the CLI, change `MCP_PUBLISHER_VERSION` to a release from [modelcontextprotocol/registry](https://github.com/modelcontextprotocol/registry/releases).

The release sequence is therefore: prepare the release (version in `VERSION`, `package.json` and `server.json`), commit, deploy, then publish the GitHub release with the version as its tag, for example `0.2.3`.

## Check the entry

```sh
curl -s "https://registry.modelcontextprotocol.io/v0.1/servers?search=dev.sproutsite/mcp"
curl -s "https://registry.modelcontextprotocol.io/v0.1/servers/dev.sproutsite%2Fmcp/versions/latest"
```

The second response must name the version of the latest GitHub release and the endpoint `https://mcp.sproutsite.dev/mcp`.

## Withdraw a version

```sh
mcp-publisher login dns --domain sproutsite.dev
mcp-publisher status --status deprecated --message "Use 0.2.4" dev.sproutsite/mcp 0.2.3
```

`--status deleted` hides a version; the registry keeps its metadata.
