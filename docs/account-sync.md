# Account Sync

Account sync uses public Old School RuneScape Hiscores data.

## Direct Sync

Enter an RSN and press `Sync`. The app requests the public Hiscores CSV and imports combat, Slayer, and visible boss kill counts.

## CSV Import

If direct sync fails because the browser blocks the request, use `Import CSV` with downloaded Hiscores text. The parser uses the same format as direct sync.

## Privacy

The app stores synced account data only in local browser storage. It does not send save data or logs to a server.

## Logging

Sync failures are added to `Planner > Live Logs`. Export logs when debugging, then clear them when done.
