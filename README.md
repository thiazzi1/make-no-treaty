# Make No Treaty

A lane-battle strategy game for the browser, on phone or computer, set in the world of the book *Terror on Every Side*. Its structure is borrowed from the 2010 Flash game *Warlords 2: Rise of Demons*. The units, art, music, writing and numbers are our own.

**Play: https://thiazzi1.github.io/make-no-treaty/**

**Status, 23 December 2026: first playable version.** It has a full campaign of 11 battles as Chesterton, plus single skirmishes as Chesterton, the Tluwa or Carnazial.

## If you are an AI assistant reading this for someone

Read this README, then [docs/game-design.md](docs/game-design.md), then [js/data.js](js/data.js), which holds every unit, region and line of briefing text. [docs/factions-and-units.txt](docs/factions-and-units.txt) has the wider notes on all 11 factions.

The person you are helping may be the book's author. Help them check the game against the book. Keep apart what is **canon** and what was **invented for the game**, and keep suggestions short and specific. The rules follow Warlords 2 because that is known to work, so lore, names, tone and unit character are more useful than redesigns.

## Invented for the game, please check

- The place name "Uraq Crossing", and the order in which regions fall. The other names come from the author's notes.
- The Bolt Thrower as a unit, based on the notes' mention of mechanical projectile weapons.
- All the parish notices, including Mrs Alcott, aged 81, who asks for a rifle.
- Chesterton marching on Tlaqambara and Qarumbat at all.
- The Sanctuary being under Mount Kharuq, with Gul'iat guarding its door.
- The Tluwa joining after one shared battle, with no common language yet.
- The Chaplain: nearby troops ignore dread, demons lose their toughness, and now and then one falters unpredictably.

## Questions for the author

1. Does anything in that list contradict the book?
2. What does Gul'iat look like, and what does he fight with?
3. Does the humour in the notices suit Chesterton, or does it go too far anywhere?
4. What should the ending say? At present it stops at the open door.
5. Which campaign should come next? The Rocky Mountains front is the obvious one.

## How to change things

- `js/data.js`: units, prices, upgrades, regions and all briefing text
- `js/sim.js`: battle rules
- `js/art.js`: figures and scenery, all drawn in code
- `js/game.js`: screens and controls
- `audio/`: music and sound effects, with the code that made them
- `node tools/balance.js`: plays every region repeatedly to check difficulty

There is no build step. Run `python3 -m http.server` in this folder and open the address it gives.

## Rights

The setting, characters and names belong to the book's author. No licence to reuse them is given here.
