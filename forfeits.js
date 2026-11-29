// Hot Moves explicit layer. Loaded after content.js.
// In FORFEITS, {M} = the player doing the forfeit (the loser) and {P} = their partner (the winner).
// r: an optional "house rule" badge that stays on screen until the next game ends,
// or for the rest of the night when the card text contains "night".
// Tags let either player privately rule cards out. All wording is anatomy-neutral.
LEVELS.push({ name: 'XXX', emoji: '🔞', hue: 'xxx' });

TAGS.push(
  ['strip', 'Strip rules (playing without clothes)'],
  ['oral', 'Oral'],
  ['self', 'Touching yourself while they watch'],
);
// Nudes, sexts and voice notes are covered by the existing 'photos' tag.

const f = (t, tags, sec, r, n) => ({ t, tags: tags || [], sec: sec || 0, r: r || null, n: n || 1 });

window.FORFEITS = [
  // 0 · Mild
  [
    f('Give {P} a slow 60-second neck and shoulder massage.', [], 60),
    f('Kiss {P} for 20 seconds — no hands allowed.', [], 20),
    f('Whisper the most attractive thing about {P} right now.', [], 20),
    f('{P} picks a song. Slow-dance to it, pressed close.', [], 60),
    f('Kiss three spots on {P}’s face or neck — they choose where.', [], 30),
    f('Play the next game sitting on {P}’s lap.', [], 0, '{M} on {P}’s lap 🪑'),
    f('Hold eye contact for 30 seconds. Laugh first and you owe a kiss.', [], 30),
    f('Trace a word on {P}’s back with one finger until they guess it.', [], 45),
    f('Lose your socks, shoes or jewellery — {P} picks. They stay off.', ['strip'], 0, '{M} lost an accessory 🧦'),
    f('Feed {P} a bite or sip of something nearby — slowly.', ['food'], 20),
    f('Kiss {P}’s palm, wrist and inner elbow, slowly.', [], 30),
    f('Tell {P} the first thing you noticed about their body.', [], 20),
    f('Play the next game with one hand on {P}’s thigh.', [], 0, '{M}’s hand on {P}’s thigh ✋'),
  ],
  // 1 · Flirty
  [
    f('Kiss {P} every time it’s your turn — for the next 2 games.', [], 0, '{M} kisses {P} every turn 💋', 2),
    f('Play the next 2 games holding {P}’s hand under the table.', [], 0, '{M} holds {P}’s hand 🤝', 2),
    f('Top off — play the next game topless.', ['strip'], 0, '{M} topless 👀'),
    f('Pants or skirt off — play the next game in your underwear below.', ['strip'], 0, '{M} pantsless 🩲'),
    f('Kiss {P}’s neck until they make a sound.', [], 45),
    f('Take off one item of clothing — {P} picks which.', ['strip'], 20),
    f('Give {P} a slow lap dance until the timer ends.', [], 60),
    f('Sext {P} exactly what you’ll do to them later. They read it aloud.', ['photos'], 45),
    f('Send {P} a teasing photo — clothes on, body part of their choosing.', ['photos'], 60),
    f('{P} removes one thing you’re wearing — teeth only.', ['strip'], 45),
    f('Run your hands under {P}’s top for the whole timer.', [], 45),
    f('{P} kisses you anywhere above the waist. You may not move.', [], 30),
    f('Put on something {P} finds sexy. Wear it through the next game.', ['outfits'], 0, '{M} dressed for {P} 😏'),
    f('Close your eyes. {P} kisses you three times; guess each spot.', ['restraint'], 45),
    f('Whisper your dirtiest thought about {P} right now. No softening it.', [], 20),
  ],
  // 2 · Hot
  [
    f('Suck {P}’s toes every time you score — for the next 2 games.', [], 0, '{M} sucks {P}’s toes per point 🦶', 2),
    f('Lose one item of clothing every time you lose a point — next 2 games.', ['strip'], 0, '{M} strips per lost point 👀', 2),
    f('Moan out loud every time {P} scores — next 2 games.', [], 0, '{M} moans when {P} scores 😩', 2),
    f('Sit between {P}’s legs, back to their chest, for the next 2 games. Their hands wander.', [], 0, '{M} in {P}’s lap, hands wander 🔥', 2),
    f('Top and bottoms off — play the next game in your underwear.', ['strip'], 0, '{M} in underwear only 👀'),
    f('Underwear off, clothes back on — play the next game commando.', ['strip'], 0, '{M} commando 😈'),
    f('Undress {P} to their underwear, kissing each new bit of skin.', ['strip'], 60),
    f('Kiss from {P}’s neck down to their waistband. Stop there.', [], 60),
    f('Use your mouth on {P}’s chest and nipples until the timer ends.', ['oral'], 45),
    f('Send {P} an underwear photo — they choose the pose.', ['photos'], 60),
    f('Record a voice note moaning {P}’s name. Send it.', ['photos'], 30),
    f('Touch {P} between their legs over their underwear. They can’t touch back.', [], 45),
    f('Blindfold {P} and kiss five places they won’t see coming.', ['restraint'], 60),
    f('{P}’s hands go anywhere on you for the timer. Stay perfectly still.', [], 45),
    f('Oil-massage {P}’s inner thighs — closer and closer, never quite there.', [], 90),
    f('Grind on {P}’s lap until the timer ends.', [], 45),
    f('Run a toy over {P}’s underwear. They set the speed.', ['toys'], 60),
    f('Lick something sweet off {P}’s skin — they pick the spot.', ['food'], 45),
  ],
  // 3 · Wild
  [
    f('Go down on {P} while they play the entire next game.', ['oral'], 0, '{M} goes down on {P} all game 🔥', 1),
    f('Play the next 3 games naked.', ['strip'], 0, '{M} naked for 3 games 🔥', 3),
    f('Every point {P} scores in the next 2 games = 10 seconds of your mouth anywhere they choose.', ['oral'], 0, '{P} scores = 10 s of {M}’s mouth 👅', 2),
    f('Everything off. Play the rest of the night naked.', ['strip'], 0, '{M} naked all night 🔥'),
    f('Bottoms off — play the next game bottomless.', ['strip'], 0, '{M} bottomless 🍑'),
    f('Naked for the next game — and {P}’s hands may wander whenever they like.', ['strip'], 0, '{M} naked, {P}’s hands free 🔥'),
    f('Go down on {P} until the timer ends.', ['oral'], 60),
    f('Use your hand between {P}’s legs until the timer ends.', [], 60),
    f('Send {P} a nude, your angle. They delete it unless you say keep.', ['photos'], 60),
    f('Film 15 seconds of yourself touching yourself. Send it to {P}.', ['photos', 'self'], 60),
    f('Touch yourself while {P} watches. Hold eye contact the whole time.', ['self'], 60),
    f('Use a toy on {P} — they control the speed.', ['toys'], 90),
    f('Hands behind your back. {P} touches you anywhere for the timer.', ['restraint'], 60),
    f('Lick slowly down {P}’s body. Stop just before the best part.', ['oral'], 60),
    f('Kiss {P}’s inner thighs until they beg or the timer ends.', ['oral'], 60),
    f('{P} whispers one sexual request. Do exactly that for the timer.', [], 60),
    f('{P} names a character. Seduce them, in role, until the timer ends.', ['role'], 90),
  ],
  // 4 · XXX
  [
    f('Offer {P} oral during the next game if you both want it. Either of you can stop at any time.', ['oral'], 0, '{M} pleasures {P} all game 🔞', 1),
    f('Next 2 games: every time {P} scores, they get 20 seconds of sex in any position.', [], 0, '{P} scores = 20 s of sex 🔞', 2),
    f('Wear a toy that {P} controls for the next 2 games.', ['toys'], 0, '{P} controls {M}’s toy 🎮', 2),
    f('If you both want to, go down on {P} for up to two minutes.', ['oral'], 120),
    f('Mouth only between {P}’s legs — hands behind your back.', ['oral', 'restraint'], 60),
    f('69 for the timer. First to break owes the other a finish later.', ['oral'], 60),
    f('{P} picks a position. Have sex in it until the timer ends.', [], 90),
    f('Climb on {P} and grind skin to skin until the timer ends.', [], 90),
    f('Naked on {P}’s lap for the next game. Their hands go anywhere.', ['strip'], 0, '{M} naked on {P}’s lap 🔥'),
    f('{P} holds an oral voucher for the rest of the night: 60 seconds, on demand.', ['oral'], 0, '{P}’s oral voucher 🎟️'),
    f('Make {P} finish however they ask. Then back to the game.', [], 0),
    f('Edge {P}: bring them close twice, stopping both times.', [], 0),
    f('Send {P} your most explicit nude yet. Kept only if you say so.', ['photos'], 60),
    f('Touch yourself until {P} says stop. They direct every move.', ['self'], 0),
    f('Tie {P}’s wrists. Use your mouth anywhere you like for the timer.', ['restraint', 'oral'], 90),
    f('Use a toy on yourself while {P} watches and gives directions.', ['toys', 'self'], 90),
    f('Play the next game with a toy on you. {P} controls it.', ['toys'], 0, '{P} has the remote 🎮'),
  ],
];

window.TIE_X = [
  ['Tie! Go down on each other at the same time — 60 seconds.', 'Tie! Both naked — play the next game skin to skin.'],
];
window.TIE_TAGS = [[[], []], [[], ['strip']], [['strip'], []], [[], []], [['oral'], ['strip']]];

// Dice/Memory moments for the new level.
DECK.dice.act.push(['Suck', 'Lick', 'Kiss', 'Bite', 'Stroke', 'Worship']);
DECK.dice.place.push(['{P}’s nipples', 'between {P}’s legs', '{P}’s inner thigh', 'anywhere on {P}', 'wherever {P} points', '{P}’s neck']);
DECK.dice.sec.push(30);

// In-game triggers by level: Pig bust and Battleship sinkings.
window.TRIGGERS = {
  bust: ['{M} owes {P} a kiss 💋', '{M} loses one item of clothing 👀', '{M} loses one item — {P} picks it 👀', '{M}: 20 seconds of {P}’s choice, mouth only 🔥', '{M}: 30 seconds of oral for {P} 🔞'],
  bustTags: [[], ['strip'], ['strip'], ['oral'], ['oral']],
  sunk: ['{M} owes {P} a kiss 💋', '{M} loses one item of clothing 👀', '{M} loses an item — and {P} gets 20 seconds of hands anywhere 🔥', '{M} strips one item and goes down on {P} for 15 seconds 🔥', '{M} can ask {P} what would make the next pause more memorable.'],
  sunkTags: [[], ['strip'], ['strip'], ['strip', 'oral'], []],
};

// Intermission prompts authored with the same category tags as forfeits.
window.WILDS = [
  [f('Trade the sleeve, scarf, or accessory you each wore tonight, if you both want to.', ['outfits']), f('Whisper the first detail you remember about each other.'), f('Meet in the middle for a hug timed to three slow breaths.')],
  [f('Take turns choosing between a slow kiss, a cheek kiss, and a quiet compliment.'), f('If you both want to, take one item off for a slow kiss, then put it back or leave it off.', ['strip']), f('Choose a spot to sit closer for the next game.')],
  [f('If you both want to, change into whatever you would wear for an after-hours rematch.', ['outfits', 'strip']), f('Choose a warm shower break together or a long slow hug.', ['strip']), f('Make each other one offer for the next break. Pick one you both like.')],
  [f('Agree on an item each of you is happy to take off before the next countdown.', ['strip']), f('Offer an oral intermission and let the other person decide whether it starts now or after another game.', ['oral']), f('Each name one place you want to be touched. Take turns giving the amount of attention you asked for.')],
  [f('If you both want to, take a sex break and let the first person to ask choose the pace.'), f('Ask whether your partner wants mutual oral for a minute or a slower pause somewhere else.', ['oral']), f('Each offer a private dare for later. Agree which one you want to hear again after the next game.')],
];
