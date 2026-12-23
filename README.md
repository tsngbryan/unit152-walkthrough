# Renovation planner and 3D walkthrough

- `app/`: phone-first renovation planner for the flats in block 126A. Pick a unit and storey, then plan electrical points, carpentry and ideas, and see where the sun falls.
- `index.html`: 3D walkthrough of a 4-room flat, also served at `/walkthrough/`.

## Run it

Needs Node 24 or later, with no packages to install.

    npm start        # http://localhost:3000
    npm test

## Host it on Railway

Deploy this repository, attach a volume at `/data`, then generate a domain. The `Dockerfile` does the rest. Without a volume the planner still works on each phone, but syncing between phones stays off.

## Where plans are kept

Each plan stays on the visitor's own phone. Syncing creates a copy on the server that only people with its private link can open. The server stores a hash of that link, never the link itself.

Seeds are for sharing a build with anyone else. A seed is text that recreates the design in another browser as a separate copy. It never gives access to the original.

## Security

- No keys or secrets are needed, and none belong in this repository.
- Pages run only their own scripts, enforced by a Content Security Policy built from script hashes. Three.js is served from `vendor/`.
- Pages write nothing to the browser console and expose no debugging objects.
- Pasted seeds are size-limited and every field is checked before use.

## Using a custom domain

Once the domain works in Railway, set `SITE_HOST` to it (for example `example.com`). The old Railway address, set by `OLD_HOST`, then offers each visitor to carry their saved plan and 3D designs over, and sends old private links on to the new address.
