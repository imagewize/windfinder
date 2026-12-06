# Editing a site after launch

A client site built from [Aviendha](https://github.com/imagewize/aviendha) or, for a shop,
[Winespring](https://github.com/imagewize/winespring) can be changed afterwards without opening the
theme code. Two plugins, WooCommerce's own abilities and one CLI cover the usual jobs. This page says which tool does what, and
how an AI client (Claude Code, Mistral Vibe, or a desktop chat app) reaches it.

## Which tool for which job

| Job | Tool | Notes |
|---|---|---|
| Build or restructure a page from the theme's patterns | [Waygate](https://github.com/imagewize/waygate) | Tools → Waygate in the admin, or the `waygate/create-page` ability. Drafts only. |
| Change text, links or images on an existing page | Waygate `waygate/update-page-section` | Dry run by default; a published page needs `allow_published`; WordPress keeps a revision. |
| Extra sections and store blocks (mega menu, carousel, free-shipping bar, sticky add to cart) | [Aludra](https://github.com/imagewize/aludra) | A block library, not an editing tool. Its patterns widen what Waygate can assemble. |
| Change text in a post | Waygate `waygate/update-post-text` (1.6.0+) | Dry run by default; a find that matches more than one text run is refused; published posts need `allow_published`. Replaces the archived Agent Post Text plugin. |
| Add or edit products, query orders | WooCommerce's own `woocommerce/` abilities | Product create, update, delete and list; order query, note and status. No extra plugin. |
| Draft and publish a post from a terminal | [wp-ops](https://github.com/imagewize/wp-ops) | An operator tool: it needs SSH access to the server, so it is for the developer, not a typical client. |
| Anything else | The block editor | The old-fashioned way always works. |

Winespring ships six patterns, so Waygate has a small menu on a plain Winespring site. Aludra
patterns, or patterns of your own, widen it.

## How an AI client connects

All of these tools register **abilities** with the WordPress Abilities API. An abilities-aware
client calls them; nothing in them is specific to one chat product.

- **Claude Code and Mistral Vibe**: install the
  [MCP Adapter](https://github.com/WordPress/mcp-adapter) plugin, add the site as an MCP server and
  authenticate with an application password. WooCommerce 11.3.0 removed its own MCP endpoint, so the
  adapter is the supported route to the WooCommerce abilities too.
- **Claude Desktop** (tested end to end): Claude Desktop starts local MCP servers only, so bridge
  to the site with [`mcp-remote`](https://www.npmjs.com/package/mcp-remote) in
  `claude_desktop_config.json`, with the application password as a Basic auth header:

  ```json
  {
    "mcpServers": {
      "my-site": {
        "command": "npx",
        "args": ["-y", "mcp-remote@0.17.2",
                 "https://example.com/wp-json/mcp/mcp-adapter-default-server",
                 "--header", "Authorization:${AUTH_HEADER}", "--transport", "http-only"],
        "env": { "AUTH_HEADER": "Basic <base64 of user:application-password>" }
      }
    }
  }
  ```

  The adapter's default server offers three tools (discover, get info, execute), so Claude finds
  the Waygate, Aludra and WooCommerce abilities through them and asks you to allow each call. A
  prompt like "create a draft page called X from patterns A and B" lists the patterns, runs
  `waygate/create-page` and leaves a draft. Restart Claude Desktop (Cmd+Q) after editing the config.
- **Other desktop chat apps (Mistral, ChatGPT)**: these need a remote HTTPS connector with the
  authentication each app accepts. Not tested yet; test one against a staging site before promising
  it to a client.
- **No terminal at all**: the Waygate admin screen and the block editor need no AI client.

The abilities are also reachable over REST at
`/wp-json/wp-abilities/v1/abilities/<ability>/run` and from WP-CLI through
`wp_get_ability( '<ability>' )->execute( $input )`.

## Safety defaults

- Edits are a **dry run** unless `apply` is set, and new pages are drafts.
- A published page or post needs an explicit `allow_published`.
- WordPress saves a revision on apply, so a bad edit rolls back in the editor.
- Give an AI client a **dedicated user with only the capabilities it needs** (for example a shop
  manager), never an administrator.
- WooCommerce exposes product **delete** as an ability. Check what the client's role can do before
  handing it over, and keep deletes out of an editing role.

## Check before you rely on it

The abilities above are documented in each plugin's own README. Claude Desktop through
`mcp-remote` is tested end to end (December 2026: ability discovery, pattern listing and a draft page
from `waygate/create-page` on a live multisite subsite). Other desktop apps, and a shop-manager role
being unable to delete products, are **not yet tested end to end**. Run a dry-run edit and a draft
product on a staging site first.
