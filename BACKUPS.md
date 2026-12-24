# Backups

Once a day (the first hour of a new day in UTC, 8 am in Singapore) `app/backup.js` copies the database and photos to the private Railway bucket `backups`, encrypted. It fetches the copy back, opens it and checks that every home can still be read. Copies are kept for 30 days.

`/health` shows `"backup":true` while a checked copy from the last day and a half exists. `.github/workflows/backup-check.yml` looks at it daily and fails when it is not true.

## Keep `ADDRESS_KEY` somewhere outside Railway

Homes and backups cannot be opened without it. It is a variable of the `reno-planner` service. Never put it in this repository. Changing it makes everything saved so far unreadable.

## Restore

1. Pick a day in the bucket: `days/2026-12-24`.
2. Set `RESTORE=2026-12-24` on the service and let it redeploy. The log says `Restored the copy of ...`.
3. The swap happens once. What was there before is kept on the volume in `before-restore-<time>/`. To restore the same day again, add a letter: `2026-12-24b`.
4. Remove `RESTORE` afterwards.

Everything after that copy is lost: new members, bans, blocks and deleted accounts since then have to be done again.

If the day is missing or the key is wrong, the server stops before touching the database. Remove `RESTORE` to start as before.

## If Railway itself is gone

Set up the service with a volume at `/data`, the same `ADDRESS_KEY`, the `BACKUP_*` variables of a bucket holding the copies, and `RESTORE`.

## Practise on a copy

A second service from this repository with `DATA_DIR=/tmp/data`, the same variables, `RESTORE` set and `BACKUP` left out restores without touching the live site. Delete it afterwards.
