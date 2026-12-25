# Unit 152 in 3D

- `src/`: the site's source. `npm run build` joins it into `index.html`; see `CLAUDE.md`.
- `index.html`: the site, built from `src/`. Walk through a 4-room flat, furnish it, add built-ins and wiring points, and see the real sun.
- `app/server.js`: serves the site. `/planner/` keeps an earlier planning page reachable for people with a saved plan or private link.

## Run it

Needs Node 24 or later, with no packages to install.

    npm start        # http://localhost:3000
    npm test

## Host it on Railway

Deploy this repository, attach a volume at `/data`, then generate a domain. The `Dockerfile` does the rest. Without a volume the 3D page still works, but earlier synced plans cannot be opened.

## Where plans are kept

Designs stay in the visitor's own browser. Plans synced from the earlier page are on the server, and only people with the private link can open them. The server stores a hash of that link, never the link itself.

Seeds are for sharing a build with anyone else. A seed is text that recreates the design in another browser as a separate copy. It never gives access to the original.

## Security

- No keys or secrets are needed, and none belong in this repository.
- Pages run only their own scripts, enforced by a Content Security Policy built from script hashes. Three.js is served from `vendor/`.
- Pages write nothing to the browser console and expose no debugging objects.
- Pasted seeds are size-limited and every field is checked before use.

## Accounts for the virtual neighbourhood

`app/residents.js` lets anyone join and sign in with a six-digit code sent by email and keep one home on the server. Homes start closed; the owner picks who may visit. Messages come from a fixed list, never typed text. It stays off, and every route answers 404, until these are set on Railway:

- `NEIGHBOURS=on`
- `ADDRESS_KEY`: 32 random bytes in base64. It encrypts the real unit. Losing it makes the stored units unreadable, so keep a copy somewhere safe.
- `FOUNDER_INVITE`: 32 letters or digits. The link `/#j=` with it makes one person the founder, however many others have joined before, and then stops working. It also works for somebody who has an account already. The founder reads reports and feedback and can close accounts.
- `RESEND_API_KEY` (or `resend_api_key`): sends the codes and invitations through Resend. Nobody can join or sign in without it. Verify the domain in `SITE_HOST` there first. `MAIL_FROM` changes the sender. `MAIL_DAY` is how many emails a day the plan allows (100 if not set); newcomers can use 60% of them, and 20% within an hour, so people who live here can always sign in.

Email addresses are stored encrypted, beside a keyed hash to find them by (`app/codes.js`). No phone number or password is stored. `/health` shows `"mail":true` when the last email went through; one goes to Resend's test address each day.

## Using a custom domain

Once the domain works in Railway, set `SITE_HOST` to it (for example `example.com`). The old Railway address, set by `OLD_HOST`, then carries each visitor's saved plan and designs over once, and sends old private links on to the new address.

## People

`people/man.bin` and `people/woman.bin` are built from MakeHuman's CC0 assets by `tools/build-people.py`. Neither is modelled on a real person.

The parts of the avatar residents make for themselves (`people/you-*`) come from the same assets, built by `tools/build-avatar.py`. The headscarf and glasses are made by script.

## Surroundings

`surroundings.json` holds the buildings, roads, water, greens and trees near the block and `surroundings-far.json` the rest of the district, which only the free view loads. Both are built by `tools/build-surroundings.py` from Overture Maps extracts. © OpenStreetMap contributors, Overture Maps Foundation, under the [ODbL](https://opendatacommons.org/licenses/odbl/). Heights the map lacks are guessed from use and size.
