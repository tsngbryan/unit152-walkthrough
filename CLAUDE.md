# Working on this repository

`index.html` is made from `src/`. Edit `src/`, then run `npm run build` and commit both. `npm test` fails when they differ.

- `src/page.html`: the markup. `src/style.css`: the styles.
- `src/js/NN-name.js`: the script, in order. The files are joined into one scope, so there are no imports between them; a later file's names can be used inside functions only. Give a new file a number that puts it after what it uses at load time.
- Why one page at the end: the site, GitHub Pages and the Claude page all serve the same file, and the server allows scripts by their hash.

## Where things are

| Files | What |
| --- | --- |
| 01 to 03 | the floor plan, palettes, layouts and ready-made designs |
| 04 | three.js, shaders for indoor light, helpers (`box`, `M`, `cg`, `geoOf`) |
| 06 | the flat's own walls, floors and doors |
| 07, 08 | corridor, both blocks, the estate and the district; 08b night lamps, 08c the footbridge, 08d the festive garden below each block (`LOOKS`, `setDeck(look, step)`) |
| 09 to 13 | the furniture catalogue `CAT`, scans, `bake`, soft light; 12a more scanned pieces and their sizes (`STYDIM`), 12b drawn plants, 12c drawn appliances, 12i the lion and 12j the dragon, 12f towers, beds and toys for pets, 12k kitchen, yard and bathroom pieces (first places: `STANDARD` in 03), 12l feature walls (`FWALLS` shapes, `FINS` finishes, `o.fn`), 12m how rare a parcel piece is and its effect (`aura(g,tier)`; chances in `app/rarity.js`) |
| 14 to 18 | people, walking, cameras, the frame loop, labels, minimap; 16a draws parts that share a shape or a room together |
| 19 to 23 | pointer, measuring, placing, selecting, undo, keys; 19a is the free camera |
| 24 to 26 | menus, seeds, designing with a partner; 24a is flooring, 24b daylight and dusk, 24c ceiling lights, 24d the shop (`AISLES`, names in `CALLED`, where a piece lands), 24e the colour wheel, 24f comparing two designs, 24g the sun's path and the hours it comes in, 24h main colours of scanned pieces (`SHADES`, from `tools/shades.py`), 24i Replace (`KIN`: kinds that stand in for each other) |
| 27 to 30 | pets and their play, the button that swaps you with a pet, how people fidget; avatars, neighbours, plan sheets; 12h the collection pieces, 29g the book of collections (`BOOK`, same list in `app/collections.js`), 27b the people who live there (`castIn`), 27c what people do with the furniture (`DO` finds a place, `POSES` moves the limbs, `FEEL` how often), 27d doors: who opens them, taps, `doorRest` (saved) and `liveDoors`; 27e fridges, wardrobes and tall cupboards that open (`openAct`, `ajar`), 27a the small finds a pet brings (`app/petfinds.js`; pieces in 12g), 29a parcels (`FINDS`, same list in `app/parcels.js`), 29b the Design and Experience switch, 29c feedback and the founder's inbox, 29d levels, daily jobs and pins (`LEVELS`, `OPENS`, `WORTH`, also in `app/`), 29e smoke hunt and rain (`eventOn` holds the running scene; `scene` on it stops the player's input), 29k the smoker's outfit and moves, 29h residents seeing each other in a home (`folk`, with `app/together.js`), 29i the weekly theme, votes, boards and titles (`WEEKLY`, `TITLES1`, with `app/week.js`). Beta invitations (29, `betaDesk()`, `useCode()`, link `#b=`) are in `app/betas.js`: one code per person, by email through Resend once `RESEND_API_KEY` is set on the server. 12e holds seedlings that grow by date (`o.pl`); 29f callers at the door (`CALLS`, same list in `app/callers.js`), 29j the block's goal and going down to see it (`app/blockgoal.js`); 29l the corridor, the lift and knocking (`eventOn.hall`; doors to mark come from `GET /api/home/doors`) |

`welcome/`: the introduction page (`/welcome/`): a flight from the estate into one home that is then furnished and moved into, five people's ways through the home, each filmed from beside them and through their eyes (`Film.mate` keeps the two on the same picture), a cat and what it sees, looks, evening, and claiming a unit. Words stand beside the pictures, never on them. The films are made from the real page by `tools/film/film.mjs` (see its first line), then `python3 tools/film/save.py <names>`, which also prints `VIEW` (camera and home corners) for the page. `class Film` in the page decodes them picture by picture (WebCodecs, VP9 or H.264), so a scroll or a slider can stop on any picture; browsers without it get stills. Its last button is a link such as `/#home-20-146`, read by `homeLink()` (31).

## Easy to break

- Saved designs, seeds, invite links and accounts must keep working. `PHRASES`, the keys of `WHO`, item types and avatar numbers are stored by position or name: add at the end, never reorder or rename.
- Experience (the game) shows only when the server says `play` (`app/experience.js`): the founder, or everyone once the founder's desk opens it. Server lists such as `FINDS`, `FBK` and `FBR` are stored by position.
- A door in the corridor gives nothing away: only friends with an open door are marked, any other door gets "Nobody answers" without asking the server, and guests at home are not told where on the corridor the owner walks (`tellWhere()`). `liftHome` (07) is set while you are on another storey: your flat is then hidden and closed like a neighbour's, and `storey` is not your own.
- While visiting (`VISIT`) nothing may be written to the browser.
- Merge conflicts: `python3 tools/merge-words.py <files>` merges word by word, since lines here are long; take either `index.html` and build again.
- A new static file needs a line in `app/server.js` and the `Dockerfile`. Fetch models with `asset()`.
- Anything built again and again must give its shapes and pictures back: `unbake(group)` before removing a group that went through `bake`, `dispose()` for textures. A scene that comes and goes (lion, rain) ends with `freeOwn(group)` (04), which leaves shapes kept by `cg()` alone. A mesh whose colour or visibility changes by itself gets `userData.own=1` so that `bake` leaves it alone.
- Adding or removing a piece: `putIn(o)`, `takeOut(o)`, then `saveChange()` (13). Little plans of the home come from `roomPlan()` or `planBox()` (24a), menu pictures from `cornerPic()` (24).
- Phones: the loop runs at 30 pictures a second while nothing moves and shadows are redrawn only when `shadowMark()` changes (16). A new number of lights means new shaders for every material, so lights go on and off through `setLights()` and `hangLamps()` (24b), and a big new group comes in through `bringIn()`.
- Walls, their painted faces and the corridor's cubes (`gather()`) are drawn by a stand-in (16a). The meshes themselves sit on layer `APART`: they can move, hide, change material and be hit by `ray`, `dropRay` and `eyeRay`; a new raycaster needs `layers.enable(APART)`. Build shaders with `buildShaders()`. Kitchen and bathroom pieces (`JOINT`) are joined room by room in `joinWares()` while they stand still.
- `bake()` gives a piece one set of numbers that its materials share: count triangles with `drawRange`, not with the index.
- Comparing two designs keeps a second home in the scene. Anything new at the top level that belongs to one home (a group, a list, a cache of its pieces) goes into `homeNow()`, `beHome()` and `emptyHome()` in 24f, and work every home needs goes through `eachHome()`.
- Curtains and other wall pieces stay on their wall through `keepOnWall()` (20); curtains go to windows with `onWindow()`.
- A new piece or style needs a name in `CALLED`, a shelf in `AISLES` and a picture: `node tools/shop-pictures.mjs <port> <folder>`, then `python3 tools/shop-pictures.py <folder> shop`.
- Rarity (12m): `o.ra` is a copy's tier, `post.finds` has the tiers as a third entry, and `raFit()` puts right any piece that shows a tier its owner has no copy of (the server refuses it). A worn piece keeps its tier as the 27th number of a look. Effects are children of the piece with an empty box (`raGeo`), so measuring, tapping and collisions ignore them; their shaders are shared, and the mesh's scale carries the size.
- Feature walls (`fwall`, 12l) are pieces, not `wallMeshes`: they sink in `cutaway()`, block people through `foot` and snap with `fwSnap()`. Only the straight one holds wall pieces (`fwHolds`): `fwPick()` finds its face for `pickWall()`, `fwHang()` puts a piece on it, `ridersOf()` and `settle()` carry it along or take it away with the wall. Add shapes and finishes at the end.
- Leaves sway in the vertex shader: `swayM(material, metres, height)` (04), no work per plant in the loop. Don't rebuild or redraw shadows for it.
- As a pet (`stand` in 27) `person` is the pet's own figure and the human waits in `stand`. Call `beHuman()` before anything that replaces, scraps or moves `person`.
- While you do something (`self1.stage`, 27c) `player` stays on the floor beside the piece and only `avatar` moves onto it. Call `quit(self1,true)` before anything that takes over the figure. Seats are felt out on the built piece (`seatsOf`), so new furniture needs its type in `SEATS`, `PICS`, `POURS` or `COOKS` and nothing else.
- Hands: the models have one bone per hand; `addFingers()` (14) adds three per finger, and two along the forearm so that turning the palm twists the whole forearm. Place a hand with `handAt()` (where the palm lies, where the fingers point, where the palm looks) or `holdAt()` (round an object), never by turning the wrist by hand: `solveHand()` keeps the wrist within what a real one can do (about 50 degrees forward or back, 20 to the side) and lets the fingers follow the forearm. The palm point sits on the little finger's side of the palm; `heldBy()` gives the middle of the knuckles, for things that lie in the hand. `bulkOf()` measures how thick each figure is, clothes included, so that arms lie on the body and a glass meets the lips. `atEase()` gives a standing figure its weight on one leg.
- Shoulders: `easeArm()` spreads the upper arm's twist over the `back` bones, `softJoint()` smooths the skin weights round the joint, `tuckSkin()` keeps covered skin under the shirt. `tuckIn()` does the same for collars and sleeves and slopes the neck down to the collar. Hair has no slope offset (`polygonOffsetFactor`): it pulled strands from behind the head through the face as dark specks.
- Changing from one pose to another: call `melt(p, seconds)` first, and the figure eases there from how it looked in the last picture (`flow()` at the end of the frame, `thaw()` before the next step). Never let bones jump. Children sit near the edge of a high seat (`dangles`).
- Faces of your own avatar: `FACES` (12, places 13 to 24 of a look) and `FACE2` (17, places 28 on; `REACH2` caps each so that any mix stays believable), brows at 27. Looks are 25, 26, 27 or 45 long: call `longer(l)` before writing past 26 and `putOn(l,piece,tier)` for something worn, never `l.length=25`, which would wipe the face. The shapes are made by `tools/build-avatar.py` (`FACE`, `FACE2`, `BROWS`) and sit in the body's file and every hair file, so build `base`, `brow` and all hair together. `shapeLight()` turns the skin's normals with the shape. `rollFace()` is the dice, `STARTS` the eight ready faces.
- After changing a pose, look at it close up, from two sides, on several figures (man, woman, tall, elder, child, cook, wheelchair user).
- Doors: each leaf in `doorLeaves` (06) carries `userData.dr`: `k` is how far it is open, `rest` how it stays (the shelter shut, all others open until tapped), `setLeaf()` poses it. Only a leaf that rests open is in `colliders`; the way through a shut one is always there, since `doorStep()` (27d) opens it by hand and pets, babies, the wheelchair and guests find it opening by itself.
- Fridges, wardrobes and tall cupboards are solid. While `AJAR` is set (10) their builders make a hollow copy with fronts on hinges (`leafOf`, `hollow`), and `showAjar()` puts it in the block's place. A new fridge style needs an opening in `coldBox()` and a `leafOf()` round its door. `leafOf` must stay a plain call when `AJAR` is null.
- Loose cushions (`cushion()` sets `userData.pad`) are kept in `g.userData.pads` by `bake()` and move aside for people through `livePads()`; `padAim()` says where to.
- Cat towers: `PERCH` (12f) holds the route up each tower: where the cat lands, which way it looks, how the jump swings out. The numbers were searched so that the biggest cat clears every post and deck; a new tower needs its own route and a line in `FROM`. `climbUp()` (27) walks it, for naps and for taps (`treeTap`).
- A toy that was thrown is only moved on screen (`toys` in 27); `keepToy()` writes its new place when it is picked up in Decorate.
- Every way of adding a piece asks `roomFor()` first (13). It reads the home meter: `homeLoad()` weighs pieces, parts, triangles and picture memory against `FULL`, measured at phone size. Homes that are already over it always open.
- Nothing optional downloads by itself. A card shows its size and the tap is the permission: `needs()` lists a design's files, `toFetch()` gives the size still to come, `gotIt()` notes what has arrived. Sizes come from `src/sizes.json`, which the build makes; commit it.
- Pictures drawn by `thumb()` cost a render each: draw them when their tab is open, not at the start.

- Designs are at version `m:3`: kitchen, yard and bathroom pieces are ordinary items. `fit()` (05) and `fitMap()` (26) add them once to older ones, by fixed ids. Another layout for the rooms leaves them where they are (`isFixed`).

- People who live here (27b): `cast` holds their names (saved with the other settings in `persistUI()`), `castIn` maps a name to `{b: figure, g: group, x, z, face, way}`, `liveCast(dt)` moves them. `MOST` characters; pets are items, and `petRoom()` keeps them to 2 cats or 1 dog wherever one is added.
- Furniture is a tab that is also a mode: `setEdit()` (24) turns it on and off and puts the tab from before back. Save my version and Start over (`#vers`) hang on the right of the camera bar, and under it on an upright phone, where they show with the menu.

## Checks

- `npm test`: the server, accounts, backups, the small form of models (`app/tight.js`) and the build (Node 24). `BACKUPS.md` says how to restore.
- `bash tools/check/all.sh <older copy>`: about 100 pictures and saved states of five homes, compared with an older copy.
- `node tools/check/parcels.mjs . 4300`: the first parcel, points and feedback on a phone screen.
- `node tools/check/events.mjs 152 man 0 <folder> [smoke|skip]`: the rain and the smoke hunt, played through (`smoke` leaves out the rain, `skip` also the scene at the door).
- `node tools/check/rarity.mjs . 4300 [folder]`: tiers from the database to the home, forged ones, a rare hat, the founder's trial, on a phone screen (about a minute).
- `node tools/check/week.mjs . 4300 <folder>`: corners for the weekly theme, a vote and the board.
- `node tools/check/live.mjs . 4300`: three phones in one home over https: moving, talking, a closed door.
- `node tools/check/callers.mjs . 4300`: a lion, a dragon and agents at the door on a phone screen (about 6 minutes).
- `node tools/check/corridor.mjs . 4300 <folder>`: out of the door, knocking, the lift, a visit and back, on a phone screen (about 90 seconds).
- `node tools/check/fixtures.mjs . 4300 <folder>`: kitchen and bathroom pieces in older designs and seeds, double tap and Replace, on a phone screen.
- `node tools/check/activities.mjs [picture folder]`: taps on the sofa, TV, art and bed, then four people living at home for eight minutes in fast time (about 40 seconds).
- `node tools/check/doors.mjs [picture folder]`: shut doors, taps on doors, the stick, a fridge used and interrupted, every fridge and wardrobe in five homes, four people behind shut doors (about 30 seconds).
<<<<<<< HEAD
- `node tools/check/cats.mjs [picture folder]`: taps on cat towers with one, two and no cats, and the post for claws (about 20 seconds).
=======
- `node tools/check/beta.mjs . 4300 [folder]`: invitation emails (to a stand-in), the link, a typed code, a used one, on phone screens.
>>>>>>> origin/main
- `node tools/check/people.mjs . 4300`: joining, approving, visiting, the avatar maker and partner editing in a browser.
