# Account, characters, profile

**Status:** draft
**Stage:** M3 (local), M5 (CrazyGames SDK)

## Goal
The player immediately plays as a guest, and progress is not lost: characters, inventory, records. Login through CrazyGames transfers progress across devices.

## Platform Rules (CrazyGames, mandatory)
- There is no separate login. Account = CrazyGames account (nickname, avatar, `userId`).
- **The game defaults to guest mode.** The login window is never automatically opened.
- The "Login with CrazyGames" button exists, but is not the primary action — it's in the top-right corner.
- Nickname and avatar are refreshed on every launch.
- Progress is saved via Data module (like localStorage, 1 MB limit; guest data is local, and synchronizes to the cloud upon login).

## Decision
- **Up to 5 characters per account**, class can be repeated.
- **Inventory and currency are shared** among all characters on the account.
- **Profile displays:** nickname, avatar, records — highest map level, bosses defeated, best completion time, most kills per run.
- **Guest prompt to log in:** appears after a significant event (first boss defeated or first rare item obtained), **no more than once per session**. Does not interrupt gameplay and closes automatically.
> PROPOSAL (agent): Until bosses and rare items exist, the prompt appears after the first completed run in a session.

## Character
- Name (up to 16 characters), class, level, experience, stats (runs, deaths, kills, longest survival).
- Character deletion requires confirmation.

## Open Questions
- [ ] What happens to gear worn by a character upon its deletion (is it returned to inventory)?
