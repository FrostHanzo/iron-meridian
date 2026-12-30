# Iron Meridian

A free first-person shooter that runs in the browser and installs for offline play. Play against bots, or with up to seven friends by sharing a code.

Online matches are peer to peer (WebRTC). The host's browser runs the match, and the free PeerJS cloud is used only to introduce players to each other.

Play it: https://frosthanzo.github.io/iron-meridian/

Created by Matthew Dornick. © 2026 Matthew Dornick. All rights reserved.
This repository is public so the game can be hosted; that does not grant a license to copy or reuse the work. See LICENSE.txt and THIRD_PARTY.txt.

## Updating
Change files in `src/`, then run `npm install` (once) and `python3 build.py` so installed copies pick up the update, then commit and push.
