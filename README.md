# Renovation planner and 3D walkthrough

- `app/`: phone-first renovation planner for the flats in block 126A. Pick a unit and storey, then plan electrical points, carpentry and ideas, and see where the sun falls.
- `index.html`: 3D walkthrough of a 4-room flat, also served at `/walkthrough/`.

## Run it

Needs Node 24 or later, with no packages to install.

    npm start        # http://localhost:3000
    npm test

## Host it on Railway

Deploy this repository, attach a volume at `/data`, then generate a domain. The `Dockerfile` and `railway.json` do the rest. Without a volume the planner still works on each phone, but syncing between phones stays off.

## Where plans are kept

Each plan stays on the visitor's own phone. Syncing creates a copy on the server that only people with its private link can open. The server stores a hash of that link, never the link itself.
