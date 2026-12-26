# Make No Treaty

A lane-battle strategy game for the browser, on phone or computer, set in the world of the book *Terror on Every Side*. Its structure is borrowed from the 2010 Flash game *Warlords 2: Rise of Demons*. The units, art, music, writing and numbers are our own.

**Play: https://thiazzi1.github.io/make-no-treaty/**

**Status, 24 December 2026.** Two full campaigns, both open from the start, and skirmishes with any of eleven factions. The European Federation and USPS-Amazon are the newest. They turn up in skirmishes, duels, Last Stand and the daily battle, but not in the campaigns yet.

- **The Shoal:** 11 battles as Chesterton on Ngaruqal.
- **The Brotherhood:** 12 battles as the Cascadian Odinists, taking towns from the United States, Canada and armed locals. The West Coast Kinfolk and Blackroot fight beside you in a few of them.
- **Today's battle:** one battle a day, the same for everybody, with a score to share.
- **Last Stand:** hold one wall for as long as you can.
- **Duel:** two players on one screen, or online. Tap “Online duel” to see who is waiting, or start one yourself. There is no link or code to send.

On a phone, use the browser's “Add to Home Screen” to keep it as an app. After that it also opens without a connection.

## If you are an AI assistant reading this for someone

Read this README, then [docs/game-design.md](docs/game-design.md), then [js/data.js](js/data.js), which holds every unit, region and line of text. [docs/factions-and-units.txt](docs/factions-and-units.txt) has the original notes on all 11 factions.

The person you are helping may be the book's author. Help them check the game against the book. Keep apart what is **canon** and what was **invented for the game**, and keep suggestions short and specific. The rules follow Warlords 2 because that is known to work, so lore, names, tone and unit character are more useful than redesigns.

## Invented for the game, please check

**The Shoal**
- The campaign is a what-if. It is not meant to say what happens to Chesterton in the books.
- The Bolt Thrower, District Priest and Temple Guard as units, and the Armoured Tractor.
- All the notices, reports and Clarion front pages, including Mrs Alcott, aged 81.
- The Sheriff, the Quartermaster, the Archivist and Father Young appear as voices. The words are ours, written after reading the manuscript.
- Gul'iat with a spear, guarding a door in the mountain.
- What people shout in battle (`BARKS` in `js/data.js`), and the soldiers' names: Dennis Pell, Barbara Tunstall and so on (`js/honours.js`).
- The Clarion's special edition at the end.

**The Brotherhood**
- The whole campaign and its order of towns. It has no date, and is described only as before the line at Exshaw.
- The Steading, Brother Arne, Cole and the unnamed letter-writer, the storekeeper and the assessor.
- Blackroot's creatures fill their own side with joy, and terrify everyone else.
- The Rocket Brother, the Mounted Brother and the All-Father's Tank.
- The brothers' names, and the storekeeper's final audit.
- The armed locals as a faction, and Dale's notice in the almanac.
- The Last Leopard, the tank that holds Banff.

**The European Federation and USPS-Amazon**
- Their rules follow the family's own notes: privateers have a separate clock, there are eight railgunners per battle, couriers have a one in ten chance of bringing a plane, vans shove people, and nothing can hurt the plane.
- What they say, the Federation handbook, the depot induction and the slogan on the van.
- The arrow-and-eagle mark is our own drawing. It isn't based on any real company's logo.

## Questions for the author

1. Does anything above contradict the books?
2. When would the Odinists have taken these towns, and were the US and Canadian governments still there?
3. The player leads the villains in the second campaign. Is the satire pointed at the right people, and does the ending land?
4. Should anything here be hidden for spoilers?
5. USPS-A wear teal here. Is that right, or should they be grey?

## How to change things

- `js/data.js`: units, prices, upgrades, both campaigns and all the text
- `js/sim.js`: battle rules
- `js/art.js`, `js/art2.js`, `js/art3.js`: figures, vehicles and scenery, all drawn in code
- `js/screens.js`: title, maps, shop, almanac, saves and victory
- `js/battle.js`: controls and the battle view
- `js/modes.js`: today's battle and Last Stand
- `js/duel.js`: two players on one screen
- `js/net.js`: online duels, and the list of open ones. The two players are introduced by the free public [PeerJS](https://peerjs.com) service and then connect directly, so each can see the other's internet address. `vendor/peerjs.min.js` is only loaded when somebody chooses to play online
- `js/honours.js`: ranks, commendations, raids, names and the closing pages
- `sw.js`: lets the game open offline. Change `NAME` in it when files are added
- `audio/`: music and sound effects, with the code that made them
- `node tools/balance.js`: plays both campaigns with a slow, hesitant computer player
- `node tools/check.js`: quick check that both campaigns can be finished and nothing is missing
- `node tools/raids.js`: works out fair raids
- `node tools/even.js`: checks that skirmish sides are fair
- `node tools/days.js`: works out how strong the enemy is in each daily battle. Run it after changing a faction

There is no build step. Run `python3 -m http.server` in this folder and open the address it gives.

## Not Themselves

A second game, in `village/`: https://thiazzi1.github.io/make-no-treaty/village/. Chesterton after dark, for 1 to 10 people. One or two of the villagers are Fleshwalkers, and computer villagers fill the empty places. Everyone looks like a figure from the main game, and every so often a raid hits one of the gates and has to be shot off the wall. Open games are listed on the title screen, so there is no code or link to share. If the person running the game leaves, somebody else's device takes over.

- **Villagers** do jobs: small ones on the spot, and deliveries from one building to another. Some are told at the start that they're also the Deputy (one arrest), the Nurse (one revival) or the Night Watchman (sees further)
- **Fleshwalkers** kill, sabotage, burrow between holes and borrow other people's faces for a few seconds
- Gerald the cat hisses at Fleshwalkers, mostly
- Anyone can call out short phrases while walking about. Computer villagers will come if asked
- The end of each round lists awards and what really happened
- The person running the game can change the length of meetings, the number of jobs, raids, special villagers and borrowed faces

- `village/town.js`: the map. `village/game.js`: the rules. `village/bots.js`: what the computer villagers do, notice and say
- `village/net.js`: finding and joining games. `village/draw.js`, `village/jobs.js`, `village/ui.js`: everything on screen
- When a change means old and new pages can't play together, raise `VER` in `village/net.js` and the number in `village/version.json`. Old pages waiting on the title screen then update themselves
- `node tools/village.js`: plays hundreds of games with computer villagers and reports who wins

## Letters of Marque

A third game, in `marque/`: https://thiazzi1.github.io/make-no-treaty/marque/. One privately owned gunboat in the South China War, for 1 to 6 people working together. Find enemy shipping, make it stop, empty it, and sell what you get before the wages are due. The bank wants $250,000 back. Pay it and the ship is yours, which is how you win.

The chart runs from Mombasa to Honolulu: 12 ports, 8 stretches of ocean, 16 kinds of ship, 15 kinds of cargo, 18 improvements, 25 curiosities and 7 weapons. Some of the ships are for fighting. The frigates, destroyers and carrier groups are for running away from. Open games are listed on the title screen, as in the other two.

Everybody runs one station and sees only their part of what's happening. Automatic officers cover empty stations, and anyone can move to one of those at any time.

- **Captain**: the chart, the wheel, the view from the bridge, and keeping two ships together while people climb between them
- **Communications**: tuning the radar, working out what each contact is, checking papers, hailing, jamming and intercepted messages
- **Weapons**: the gun, torpedoes, missiles and stranger things, and shooting down whatever's coming the other way
- **Boarding**: sending named crew through a ship compartment by compartment, and getting them back before she sinks
- **Engineer**: never enough power, plus fires, floods and repairs
- **Quartermaster**: packing the hold, appraising cargo, and knowing which port pays best

Neutral and hospital ships are protected, and firing on them or on anybody who has surrendered goes on the ship's record. The ship's log is saved on every player's device at each port, so any of them can carry on with her another day.

For a television, open https://thiazzi1.github.io/make-no-treaty/tv/. It finds the game by itself, takes nobody's seat, and shows the ship, the chart and who's doing what.

- `tv/`: the big screen. `tv/bundle.js` is made from the other files for older browsers, so run `node tools/tv.js` after changing anything in `tv/tv.js`, `marque/` or `js/audio.js`
- `marque/data.js`: ships, cargo, ports, upgrades and words. `marque/sea.js`: the chart. `marque/game.js`: the rules
- `marque/officers.js`: the automatic officers. `marque/games.js`: the small puzzles
- `marque/net.js`, `marque/art.js`, `marque/hum.js`, `marque/stations.js`, `marque/ui.js`: finding games, drawing, engine and weather noise, the six stations, and everything else on screen
- When a change means old and new pages can't play together, raise `VER` in `marque/net.js` and the number in `marque/version.json`
- `node tools/marque.js`: sends ships to sea with nobody aboard but automatic officers, and reports how the business did

## Rights

PeerJS is used under the MIT licence, in `vendor/`. The fonts are under the SIL Open Font Licence.

The setting, characters and names belong to the book's author. No licence to reuse them is given here.

## Last Orders

A fourth game, in `orders/`: https://thiazzi1.github.io/make-no-treaty/orders/. An arcade shooter for 1 to 6 phones. They come in through the gates in waves. Every kill adds to your streak, and streaks earn weapons and better weapons. Nearly all of them are slow and fight up close, because a steady supply is what keeps a streak going. There are six arenas from the main game's maps, two armies, twelve weapons, four difficulties, a boss every tenth wave, and a mode where you shoot each other instead.

Everybody walks about on their own phone. For the whole arena on a television, open https://thiazzi1.github.io/make-no-treaty/orders/tv/ in the TV's browser. It finds the game by itself.

- `orders/data.js`: characters, weapons, the ladder of rewards, enemies and arenas. Most of the balance is numbers in here
- `orders/land.js`: the arenas' scenery, painted in code
- `orders/game.js`: the rules. `orders/draw.js`: the picture, shared by phones and the television. `orders/ui.js`: controls and pages. `orders/net.js`: finding games
- `orders/tv/`: the big screen. Run `node tools/tv.js` after changing anything it uses
- `node tools/orders.js 10 3 1`: plays ten evenings with three helpers on difficulty 1, and reports how far they got
- `node tools/balance.js 4`: plays every difficulty with 1 to 6 people of three standards and prints how far each got. The numbers it's testing are `BAL` in `orders/data.js`
- When a change means old and new pages can't play together, raise `VER` in `orders/net.js` and the number in `orders/version.json`
