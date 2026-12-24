# Rules for Claude

The Assassination (VIP) mode for CS2, for use on many maps. Read [docs/decisions.md](docs/decisions.md) for the plan and
[docs/lessons.md](docs/lessons.md) for why these rules exist.

**Scope**
- Work on the mode, not on maps. Do not generate, remake or port a map. Maps are made by people.
- Never change another author's map. The mode attaches through its own entity file.
- Do not choose the map: show the owner options, seen in game, and let them pick. Judge a map by how it plays as VIP.

**Working with the owner**
- Ask before each move that deletes, renames, publishes or changes direction. Say what will change, then wait.
- If a request can be read in two ways, say which one you took before spending time on it.
- The owner judges how things look and play. Never call visual work good or finished because your own checks pass.
- Show one small piece early and get a verdict before making more of the same.
- When the owner says the result is bad, question the method, not only the details.

**Reporting**
- Say what was tested and how. A teleport is not a walk; bots are not players; no errors is not good.
- Say a job is done only after reading its result.
- Look at every picture yourself, and check it is the new one.

**Never commit or publish**
- Other people's maps, or anything unpacked or ported from them, without their permission. Keep test copies outside this folder.
- Valve's files. The VIP agent in `addon/` is the one exception, approved by the owner for this repository only.
- Ask before every download, and before any Workshop upload.

**Repository**
- Documents: README, CLAUDE.md, `docs/mode.md`, `docs/decisions.md`, `docs/lessons.md`. No others, and they must agree.
- Commit messages carry the reasoning.
- After changing `script/` or `addon/`: `npm run check`, `npm run build`, deploy, then play it in CS2.
