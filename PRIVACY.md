# Privacy notice

_Last updated: 2026-12-10_

9ZONE HOMEBOUND ("the game") runs entirely in your browser. This notice describes
what the game stores and what it sends.

## What the game stores

The game keeps your progress in your browser's **local storage only**, on your
own device. Nothing is uploaded.

| Key | Contents |
| --- | --- |
| `9zone-v10-run` | the current run: deck, map progress, pitcher HP, statistics |
| `9zone-deckbuilder-v9` | tutorial deck progress |
| `9zone-zones-tour-v5` | onboarding tour state |

Clearing your browser storage, or using the in-game "start over" action, deletes
these. Because progress is local and not synced, clearing storage loses the run
permanently — there is no server copy to restore from.

### Melee expedition preview

The melee preview stores deck expeditions under `melee:deck-run:v1:<fighter>` in
local storage. If a checkpoint cannot be saved there, the current tab tries to
keep the run and the previous checkpoint in session storage under
`melee:deck-recovery:v1:<fighter>`. This can recover progress after a reload
in the same tab. A successful permanent save clears the temporary copy.
Closing the tab can discard that copy. If both stores are blocked, progress
lasts only during the current page visit. These records stay on your device.

## What the game sends

**No analytics. No telemetry. No crash reporting. No accounts. No ads. No
third-party trackers.**

## Third-party requests

The game serves its UI fonts from the same site as the game. The melee
title also loads its Song Myung heading font from that site.

## Game audio and input

The melee preview loads the battle music and combat sound samples from the
same site and plays them with Web Audio. Input is processed on-device.

## Children

The game contains no data collection, so it collects nothing that could identify
a user of any age.

## Contact

Questions about this notice can go to the rights holder via the repository's
public issue tracker.