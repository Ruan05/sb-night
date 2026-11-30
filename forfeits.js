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

const f = (t, tags, sec, r, n, o) => ({ t, tags: tags || [], sec: sec || 0, r: r || null, n: n || 1, ...(o || {}) });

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
    f('Next game: at every pause, go down on {P} for 15 seconds, then play resumes.', ['oral'], 0, '{M}: 15 s oral on {P} at each pause 👅', 1, { alt: 'At every pause, kiss their neck for 15 seconds.' }),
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
    f('{P} whispers one sexual request. Do exactly that for the timer.', ['oral', 'penetration', 'self', 'toys'], 60),
    f('{P} names a character. Seduce them, in role, until the timer ends.', ['role'], 90),
  ],
  // 4 · XXX
  [
    f('Next 2 games: each time {P} scores, they bank 20 seconds of sex in the position of their choice, cashed in at the next pause.', ['penetration'], 0, '{P} scores → 20 s of sex at the pause 🔞', 2, { alt: 'Each score banks 20 seconds of kissing instead.' }),
    f('Wear a toy that {P} controls for the next 2 games.', ['toys'], 0, '{P} controls {M}’s toy 🎮', 2),
    f('Kneel between {P}’s legs and go down on them for up to two minutes — slow at first, then exactly the pace they ask for. They tap your head to stop.', ['oral'], 120, null, 1, { alt: 'Kiss up their inner thighs over their clothes.' }),
    f('Clasp your hands behind your back and use only your mouth between {P}’s legs. They steer with a hand in your hair; unclasp and stop whenever you need to.', ['oral', 'restraint'], 60, null, 1, { alt: 'Hands behind your back, kiss only their neck.' }),
    f('Photographer and model: direct {P} through five poses, each a little less dressed. The shoot ends when they are naked and pulling you in.', ['role', 'strip'], 180, null, 1, { alt: 'Five poses, all clothed, then a kiss.' }),
    f('Ice and heat: alternate an ice-cold fingertip and your warm mouth down {P}’s body, ten seconds a spot, ending between their legs until they pull you up.', ['oral'], 90, null, 1, { alt: 'Fingertips only, stopping at the waist.' }),
    f('Climb on {P}, both naked, and grind slowly skin to skin — no entry, just friction — until one of you begs or the timer ends.', ['strip'], 90, null, 1, { alt: 'Grind slowly with your clothes on.' }),
    f('Next game: naked on {P}’s lap. Their hands roam wherever they like, and you may move them away once.', ['strip'], 0, '{M} naked on {P}’s lap 🔥', 1, { alt: 'In underwear on their lap, hands above the waist.' }),
    f('{P} holds an oral voucher for the rest of the night: 60 seconds, cashed in only when you both want it.', ['oral'], 0, '{P}’s oral voucher 🎟️'),
    f('Hotel room service: {P} is the guest who ordered you. Knock, flirt at the door and wait to be invited in. Stay in character until the first kiss turns serious.', ['role'], 180, null, 1, { alt: 'Play the doorway flirt, then a goodnight kiss.' }),
    f('Edge yourself while {P} watches — say “close” and stop each time. After the second time, {P} decides whether you finish.', ['self'], 0, null, 1, { alt: 'Describe how you would edge, hands on their knees.' }),
    f('Send {P} your most explicit nude yet — your angle, your pose. It is deleted unless you say keep.', ['photos'], 60),
    f('Touch yourself while {P} directs every move — speed, hand, where. You stop when they say, or whenever you want.', ['self'], 90),
    f('Tie {P}’s wrists loosely with something they can slip out of. Use your mouth anywhere you like; “red” ends it at once.', ['restraint', 'oral'], 90),
    f('Use a toy on yourself while {P} watches from arm’s length and calls the speed. They may not touch until you invite them.', ['toys', 'self'], 90),
    f('Next game: play a flirty first date with {P}, in character. Every point you lose earns them a goodnight kiss anywhere above the waist.', ['role', 'kissing'], 0, '{M} on a first date with {P} 🎭', 1, { alt: 'Stay in character; points earn hugs instead.' }),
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
  sunk: ['{M} owes {P} a kiss 💋', '{M} loses one item of clothing 👀', '{M} loses an item — and {P} gets 20 seconds of hands anywhere 🔥', '{M} strips one item and goes down on {P} for 15 seconds 🔥', '{M}: 30 seconds of whatever {P} wants 🔞'],
  sunkTags: [[], ['strip'], ['strip'], ['strip', 'oral'], []],
};

// ===================== v6 expansion =====================
// New cards are plain data. Every card gets id/kind/both/alt/when from CARDKIT.finish (content.js).
// Doer is {M} (the player paying the forfeit), receiver is {P}. Timers are seconds; 0 = until the stated stop.
(function () {
  const K = window.CARDKIT;
  const d = (t, tags, sec, alt, o) => ({ t, tags: tags || [], sec: sec || 0, r: null, n: 1, kind: 'dare', alt, v6: true, ...(o || {}) });
  const rule = (t, r, tags, n, alt, o) => ({ t, tags: tags || [], sec: 0, r, n: n || 1, kind: 'rule', alt, v6: true, ...(o || {}) });

  // ---- Next-game rules (carried). Rotate who leads, the trigger, the action and the duration.
  const RULES = [
    [ // Mild
      rule('Next game: kiss {P} on the lips between every turn — a short one, no hands.', '{M} kisses between turns 💋', ['kissing'], 1, 'Squeeze their hand between turns instead.'),
      rule('Next game: {P} rests one bare foot in your hand. Rub it whenever it is not your turn.', '{P}’s foot in {M}’s hand 🦶', ['feet'], 1, 'Hold their hand between turns instead.'),
      rule('Next game: whoever scores claims one kiss at the next pause — the scorer picks the spot above the collar.', 'Scorer claims a kiss 💋', ['kissing'], 1, 'Scorer claims a hug instead.', { both: true }),
      rule('Next game: sit thigh to thigh with {P}, no gap allowed. If it opens, close it before your next move.', '{M} glued to {P}’s side', [], 1, 'Sit as close as feels good.'),
      rule('One moment only: the next time {P} scores, stop and kiss them for ten seconds. Then this rule ends.', '{P} scores → 10 s kiss 💋', ['kissing'], 1, 'A ten-second hug instead.'),
    ],
    [ // Flirty
      rule('Next game: every time {P} takes the lead, kiss their neck once before you play on.', '{P} leads → neck kiss', ['kissing'], 1, 'A kiss on the hand instead.'),
      rule('Next game: you may only talk to {P} in a whisper, lips at their ear.', '{M} whispers only 🤫', [], 1, 'Talk softly from your seat.'),
      rule('Next game: each time you lose a point, {P} unbuttons, unzips or removes one thing of yours. Their hands, their choice, two items at most.', '{P} undresses {M} per lost point 👀', ['strip'], 1, 'Each lost point: they kiss your shoulder instead.'),
      rule('Next game: whenever you score, {P} says one thing they love about your body, out loud.', '{M} scores → body compliment', [], 1, 'Any compliment counts.'),
      rule('For the rest of the night, every kiss between you lasts at least five seconds.', 'Every kiss ≥ 5 s 💋', ['kissing'], 1, 'Every hug lasts five seconds instead.', { both: true }),
      rule('Next game: whenever either of you says the other’s name, the one who said it owes a kiss on the spot.', 'Say a name → owe a kiss', ['kissing'], 1, 'Owe a high five instead.', { both: true }),
    ],
    [ // Hot
      rule('Next game: when {P} scores, describe in one sentence exactly what you will do to them later.', '{P} scores → {M} describes later 😈', [], 1, 'Describe a date you want instead.'),
      rule('Next game: your hand rests on {P}’s inner thigh and moves one inch higher every time they score. It stops at the hip.', '{M}’s hand climbs {P}’s thigh ✋', [], 1, 'Hand on their knee instead.'),
      rule('Next game: on your turns, {P} may play with your hair, ear or neck. Do not flinch or you owe a kiss.', '{P} distracts {M} each turn', ['kissing'], 1, 'They may hold your hand on your turns.'),
      rule('Next game: play topless while {P} keeps one hand on your bare back.', '{M} topless, {P}’s hand on back 👀', ['strip'], 1, 'Shirt stays on; their hand on your back.'),
      rule('Next game: before each of your turns, kiss a new spot on {P} — never the same place twice.', '{M} kisses a new spot each turn 💋', ['kissing'], 1, 'Touch a new spot over clothes instead.'),
      rule('Next game: rest your bare feet in {P}’s lap. They stroke your soles each time you score.', '{M}’s feet in {P}’s lap 🦶', ['feet'], 1, 'Sit legs touching instead.'),
      rule('Next game: every turn you take earns {P} a three-second squeeze anywhere over your clothes.', '{P} squeezes {M} each turn', [], 1, 'A squeeze of the hand instead.'),
    ],
    [ // Wild
      rule('Next game: {P} holds your toy’s remote and gets one five-second buzz per point they score.', '{P} buzzes {M} per point 🎮', ['toys'], 1, 'Each point: they trace a line on your thigh instead.'),
      rule('Next game: each point you lose, kiss {P} somewhere below the collarbone — they point to the spot.', '{M} kisses below the collar per lost point', ['kissing'], 1, 'Kiss their hand each lost point.'),
      rule('Next game: at each pause, the leader decides where the other’s hand rests until the next pause.', 'Leader places the hand ✋', [], 1, 'Leader picks: holding hands or arm around the waist.', { both: true }),
      rule('Rest of the night: you do not finish until {P} gives permission. They may tease you any time.', '{M} needs permission 🔒', [], 1, 'Rest of the night: {P} picks the last song in bed instead.'),
      rule('Next game: during {P}’s turns, suck slowly on two of their fingers. No teeth.', '{M} sucks {P}’s fingers 👅', ['oral'], 1, 'Kiss their knuckles on their turns.'),
      rule('Next game: {P} gives you one instruction at each pause. You follow it or swap it for a kiss.', '{P} gives orders at pauses', ['restraint'], 1, 'They pick the next song at each pause.'),
    ],
    [ // XXX
      rule('Next game: {P} keeps a hand inside your underwear the whole game. They decide when it moves.', '{P}’s hand in {M}’s underwear 🔥', [], 1, 'Their hand rests on your thigh over clothes.'),
      rule('Next game: whoever is behind at each pause goes down on the leader for ten seconds, then play resumes.', 'Trailing → 10 s oral at each pause 👅', ['oral'], 1, 'Trailing player kisses the leader’s neck instead.', { both: true }),
      rule('Next game: you play naked; {P} stays dressed and may touch you only during their own turns.', '{M} naked, {P} touches on their turns 🔥', ['strip'], 1, 'Underwear stays on.'),
      rule('Next game: neither of you may finish. When it ends, the winner chooses who gets finished first.', 'No finishing till the game ends 🔒', [], 1, 'When it ends, the winner picks a ten-minute massage.', { both: true }),
      rule('Next game: {P}’s bare feet rest in your lap. At each pause, kiss and slowly suck one toe for ten seconds.', '{P}’s feet in {M}’s lap, toes at each pause 🦶', ['feet', 'oral'], 1, 'At each pause, rub one foot for ten seconds.'),
      rule('Next 2 games: at the first pause of each, {P} names any spot and gets 20 seconds of your mouth there.', '{P} claims 20 s of {M}’s mouth per game 👅', ['oral'], 2, 'They name a spot for 20 seconds of kisses above the waist.'),
    ],
  ];

  // ---- Max-heat dares (level 4), neutral wording. Gendered acts live in sexed.js.
  const MAX = [
    // oral, both directions
    d('69 lying on your sides so nobody carries weight. Whoever stops first to moan gives the next 30 seconds solo.', ['oral'], 120, 'Lie head to toe and kiss each other’s ankles and calves instead.', { both: true }),
    d('Take turns: 30 seconds of your mouth on {P}, then 30 of theirs on you. Three swaps, then finish with one long kiss.', ['oral'], 180, 'Take turns kissing each other’s neck, 30 seconds each.', { both: true }),
    d('{P} lies back and may only say “slower”, “there” or “more”. Use your mouth on them and obey every word until the timer ends.', ['oral', 'restraint'], 90, 'Same three words, but kisses on their neck and chest.', { both: true }),
    // penetration and named positions
    d('Edge of the bed: {P} lies at the edge, you kneel or stand between their legs. Sex for 60 seconds, then swap places if you both want.', ['penetration', 'supported-pose'], 120, 'Same position, fully clothed: kiss and hold each other.', { both: true }),
    d('Draw a card from the pose deck or let {P} name a position. Have sex in it for 60 seconds, then switch to your favourite for the last 30.', ['penetration'], 90, 'Hold the pose clothed and kiss for the timer.', { both: true }),
    d('Lie face to face on your sides, legs tangled, and have sex slowly — no speeding up allowed. Stop at the timer with a kiss.', ['penetration'], 90, 'Lie face to face, legs tangled, and just kiss.', { both: true }),
    // paused intimacy breaks
    d('Intimacy break: pause the board. Lie skin to skin and have slow sex with no goal — nobody finishes, nobody speeds up — until the timer ends.', ['penetration', 'strip'], 180, 'Pause and lie together under a blanket for the timer.', { both: true, when: 'pause' }),
    d('Pause the game for five minutes, lights low, anything you both want. At the halfway beep, each says “keep going” or “change”.', ['oral', 'penetration', 'self', 'toys'], 300, 'Five minutes of cuddling, lights low.', { both: true, when: 'pause' }),
    d('Board paused. Take turns choosing the next 60 seconds: one chooses, the other says yes or offers something else. Two turns each.', [], 240, 'Take turns choosing where to be kissed.', { both: true, when: 'pause' }),
    // mutual and solo touch
    d('Sit facing each other, legs tangled. Touch yourselves at the same time, eyes open. Whoever looks away first describes what they were picturing.', ['self'], 90, 'Hold eye contact for 60 seconds, holding hands.', { both: true }),
    d('Lie side by side. Each puts the other’s hand on yourself and keeps your hand over theirs to set the rhythm. Swap who leads after 45 seconds.', [], 90, 'Guide their hand over your clothes instead.', { both: true }),
    d('Solo show: sit across the room and touch yourself while {P} watches and may not touch. They may ask for one change.', ['self'], 60, 'Across the room, undo one button slowly while they watch.'),
    // edging and denial
    d('Edge {P} three times with your hand. At each “close”, stop, count to ten and kiss their neck. After the third they choose: finish now or save it.', [], 0, 'Kiss their neck and stop three times before their lips.', { both: true }),
    // dirty talk and commands
    d('With your hand resting on {P}’s thigh, talk them through exactly what you will do to them after this game — every step, slowly.', [], 60, 'Tell them the plan for a perfect date instead.'),
    d('Give {P} three commands, one at a time: where their hands go, where their mouth goes, then where their body goes. They can answer “not that” and you give another.', ['restraint'], 90, 'Three requests instead: a kiss, a hug, a slow dance.', { both: true }),
    d('{P} narrates and you obey: they tell you what to do to yourself, step by step, until the timer ends. You can say “pass” on any step.', ['self', 'restraint'], 90, 'They narrate a massage you give them instead.'),
    d('Whisper the dirtiest sentence you can about {P}’s body into their ear. Then do the first thing you described for 30 seconds.', [], 45, 'Whisper it, then kiss them instead of doing it.'),
    // worship
    d('Worship {P} from the top down: neck, collarbones, chest, stomach, hips — five kisses each. Stop at the hips and look up.', ['kissing'], 120, 'Five kisses on the neck and shoulders only.'),
    d('Rub oil into {P}’s feet, kiss each toe, then slide your mouth slowly up the inside of one leg. Stop at the top of the thigh.', ['feet', 'kissing'], 120, 'A plain foot rub, no kissing.'),
    d('Hold {P}’s jaw gently and kiss, lick and lightly bite their neck from ear to shoulder, both sides. They say if it is too much.', ['kissing', 'oral'], 60, 'Soft neck kisses only, no biting.'),
    d('{P} lies face down. Kiss down their spine, squeeze and kiss their ass, and end with your mouth on the backs of their thighs.', ['kissing'], 90, 'A back massage over their shirt.'),
    // toys and remote
    d('Toy on {P}, your hand, their numbers: they call “one”, “two” or “three” for the speed and you follow it until the timer ends.', ['toys'], 90, 'Same numbers, your fingertips over their clothes.', { both: true }),
    d('Run a vibrator over {P}’s nipples, inner thighs and between their legs — ten seconds a spot, five spots. They choose the last one.', ['toys'], 60, 'Trace the same five spots with a fingertip.', { both: true }),
    // shower or bath
    d('Shower together: soap {P} with your hands only, every inch, slowly, ending between their legs. They keep their hands on the wall rail or your shoulders.', ['strip'], 300, 'Wash each other’s hair instead.', { both: true }),
    d('Bath: sit behind {P} in the tub and touch them under the water until they finish or ask you to stop. Then lie back together.', ['strip'], 300, 'Sit behind them in the bath and just hold them.', { both: true }),
    // roleplay
    d('Strangers at a bar: give yourselves fake names, flirt for one minute, then “take them home” — kiss and undress them as if it were the first time.', ['role', 'strip'], 180, 'Play the flirting minute, then a goodnight kiss.', { both: true }),
    d('Massage therapist: {P} lies down for a “professional” massage that slowly stops being professional. Stay in character until they break and ask for more.', ['role'], 180, 'A real, professional massage — it stays professional.'),
    d('Long trip apart: act out coming home to {P} — the door, the first kiss, clothes on the floor. Stop when you are both naked.', ['role', 'strip'], 120, 'Act out the door and the first kiss, then stop.', { both: true }),
    // dominance and submission with an easy out
    d('Take charge: hold {P}’s wrists lightly above their head with one hand and do what you like with the other. “Yellow” slows you down, “red” stops everything.', ['restraint'], 90, 'Hold their hands, fingers laced, while you kiss them.', { both: true }),
    d('Kneel for {P}. For the timer they decide where your mouth goes; you may only answer “yes” or “red”. Red ends it at once with a hug.', ['restraint', 'oral'], 90, 'Kneel and kiss only their hands, as they direct.', { both: true }),
    d('Tie {P}’s wrists with something soft they can slip out of. Tease everywhere except where they want it for 60 seconds, then give them exactly that for 30.', ['restraint'], 90, 'No tie: they keep their hands behind their head by choice.', { both: true }),
    // finish however they ask
    d('Ask {P} how they want to finish — your hand, your mouth or a toy — do exactly that, then cuddle.', ['oral', 'toys'], 0, 'Ask how they want to be held, and hold them that way.', { both: true }),
    d('Race to finish: touch yourselves face to face. The first to finish owes the other their choice of finish afterwards.', ['self'], 0, 'Kiss race instead: the first to pull away owes a massage.', { both: true }),
  ];

  RULES.forEach((L, lv) => FORFEITS[lv].push(...L));
  FORFEITS[4].push(...MAX);
  FORFEITS.forEach((L, lv) => K.finish(L, { lv, prefix: 'hm-ff' + lv, kind: 'dare' }));

  // ---- Wild Cards: every 3rd game, for BOTH players. String objects so older string code still works.
  const w = (t, tags, sec, alt, o) => K.str(t, { t, tags: tags || [], sec: sec || 0, alt, kind: 'wild', ...(o || {}) });
  window.WILDS = [
    [
      w('Wild Card! Swap one item of clothing with each other.', ['strip'], 30, 'Swap seats instead.'),
      w('Wild Card! 60-second make-out break — no hands below the neck.', ['kissing'], 60, 'A 60-second hug instead.'),
      w('Wild Card! Both whisper your favourite thing about the other.', [], 30),
      w('Wild Card! Next game, play pressed shoulder to shoulder. If you drift apart, kiss to reconnect.', ['kissing'], 0, 'Play shoulder to shoulder, no kiss.', { r: 'Shoulder to shoulder 🤝' }),
      w('Wild Card! One ten-second kiss. Whoever pulls away first picks the next game.', ['kissing'], 10, 'A ten-second hug instead.'),
      w('Wild Card! Each name one thing you want to do together this month. Shake on it.', [], 30),
    ],
    [
      w('Wild Card! Both lose one item of clothing.', ['strip'], 20, 'Both lose a sock instead.'),
      w('Wild Card! Next game is played sitting skin to skin.', ['strip'], 0, 'Sit as close as you can, clothes on.', { r: 'Skin to skin 🔥' }),
      w('Wild Card! 90-second make-out break, hands anywhere above the waist.', ['kissing'], 90, 'Hands held, kissing only.'),
      w('Wild Card! At the same moment, both whisper one thing you want tonight.', [], 20),
      w('Wild Card! Neck-kiss duel: 30 seconds each. Whoever giggles first loses a sock.', ['kissing'], 60, 'Cheek-kiss duel instead.'),
      w('Wild Card! Feet in each other’s laps for the next game, rubbing on every turn.', ['feet'], 0, 'Knees touching for the next game.', { r: 'Feet in laps 🦶' }),
    ],
    [
      w('Wild Card! Both play the next game in underwear only.', ['strip'], 0, 'Shoes and socks off instead.', { r: 'Underwear only 👀' }),
      w('Wild Card! Shower break — 3 minutes together, then back to the game.', ['strip'], 180, 'Three minutes on the couch, cuddling.'),
      w('Wild Card! Each of you names one rule the other must follow next game.', [], 0, 'Each names a song for the next game.', { r: 'Your partner’s rule 📜' }),
      w('Wild Card! Strip to underwear, stand up and grind slowly against each other for 60 seconds.', ['strip'], 60, 'Slow dance, clothes on.'),
      w('Wild Card! Each picks one spot on the other and kisses it for 20 seconds.', ['kissing'], 40, 'Each picks a spot for a 20-second massage.'),
      w('Wild Card! Next game is played under one blanket. Hands may wander.', [], 0, 'Under one blanket, hands held.', { r: 'One blanket, hands wander 🔥' }),
    ],
    [
      w('Wild Card! Both naked for the next game.', ['strip'], 0, 'Both topless instead.', { r: 'Both naked 🔥' }),
      w('Wild Card! 2-minute oral break — loser of a coin flip goes first.', ['oral'], 120, 'Two-minute make-out break instead.'),
      w('Wild Card! The next game’s loser does TWO forfeits.', [], 0, 'The next game’s loser gives a massage.', { r: 'Loser does two forfeits ⚡' }),
      w('Wild Card! Hands down each other’s underwear for 60 seconds, eyes open.', [], 60, 'Hands on each other’s thighs over clothes.'),
      w('Wild Card! Dirty-talk round: each describe your best time with the other in three sentences.', [], 60, 'Each describe your favourite date.'),
      w('Wild Card! Blindfold swap: one is blindfolded while the other kisses five places, then swap.', ['restraint', 'kissing'], 90, 'Eyes closed instead of a blindfold.'),
    ],
    [
      w('Wild Card! 3-minute sex break — position of the current leader’s choice.', ['penetration'], 180, 'Three minutes lying together, kissing.'),
      w('Wild Card! 69 for 60 seconds, then back to it.', ['oral'], 60, 'Sixty seconds of kissing, lying down.'),
      w('Wild Card! Both naked; the next game’s winner gets finished however they want.', ['strip'], 0, 'The next game’s winner gets a massage of their choice.', { r: 'Winner gets finished their way 🔞' }),
      w('Wild Card! Draw a pose card and hold it together for 60 seconds — clothed or not, your call.', [], 60, 'Hold the pose clothed.', { kind: 'wild', pose: true }),
      w('Wild Card! Edge race: hands on each other. The first to say “close” must stop and give up a point.', [], 120, 'Kiss race: first to pull away gives up a point.'),
      w('Wild Card! Intimacy break with the board paused: five minutes, no rules except a check-in at the halfway beep.', ['oral', 'penetration', 'self', 'toys'], 300, 'Five minutes of cuddling, board paused.', { when: 'pause' }),
    ],
  ];
  WILDS.forEach((L, lv) => K.finish(L, { lv, kind: 'wild', prefix: 'hm-wild' + lv }));

  // ---- Tie cards. The full v6 set — 8 per level, 10 at XXX, so a long night of draws
  // never repeats (the bag only refills after you've seen the level's whole deck).
  // Every spicy card carries a softer alt; tags respect the players' off-the-table list.
  const tie = (t, tags, sec, alt) => ({ t, tags: tags || [], sec: sec || 60, alt, kind: 'tie' });
  window.TIE_CARDS = [
    // 0 · Mild
    [tie('Tie! Rock-paper-scissors: the winner gets a 20-second hug from behind.', [], 20),
     tie('Tie! Both name your favourite moment of the night so far.', [], 30),
     tie('Tie! Trade one compliment each — no repeats for the rest of the night.', [], 30),
     tie('Tie! Slow dance to one song, forehead to forehead, no words.', [], 30),
     tie('Tie! Hold hands for the whole next game. Palms stay touching.', ['kissing'], 30),
     tie('Tie! Feed each other one bite of something sweet — no hands for the eater.', ['food'], 30),
     tie('Tie! Hold eye contact for 30 seconds. First to smile kisses the other’s cheek.', [], 30),
     tie('Tie! Whisper one thing you would steal about them if you could.', [], 20)],
    // 1 · Flirty
    [tie('Tie! Kiss until one of you laughs. The laugher picks the next game.', ['kissing'], 60, 'Hold hands until one of you laughs.'),
     tie('Tie! Trade one compliment about each other’s bodies.', [], 30),
     tie('Tie! One item of clothing off each — the other player chooses which.', ['strip'], 30, 'One accessory off each instead.'),
     tie('Tie! Winner of a coin flip sits on the other’s lap for the whole next game.', [], 30),
     tie('Tie! Kiss the other’s neck for 15 seconds each — no hands allowed.', ['kissing'], 30, 'Peck their cheek instead.'),
     tie('Tie! Whisper what a perfect date with them looks like — in detail.', [], 30),
     tie('Tie! Trade lap dances — 15 seconds each, clothes stay on.', [], 30, 'Trade slow hugs instead.'),
     tie('Tie! Hands in each other’s back pockets while you pick the next game.', [], 30)],
    // 2 · Hot
    [tie('Tie! Sit facing each other, legs over legs, and kiss with your hands under each other’s shirts.', ['kissing'], 60, 'Face each other and hold hands.'),
     tie('Tie! Each kisses the other’s neck for 15 seconds. Whoever moans loses the next coin flip.', ['kissing'], 30, 'Cheek kisses instead.'),
     tie('Tie! Swap shirts for the whole next game.', ['strip'], 30, 'Swap seats instead.'),
     tie('Tie! Hands down each other’s pants for 30 seconds, then back to the game.', [], 30, 'Hands on each other’s thighs over clothes.'),
     tie('Tie! Coin flip: the winner gets a two-minute massage, hands may wander above the waist.', [], 120, 'Two-minute shoulder massage instead.'),
     tie('Tie! Kiss everywhere above the waist for 60 seconds — swap who leads every ten.', ['kissing'], 60, 'Kiss slowly, hands held behind backs.'),
     tie('Tie! Play the next game skin to skin above the waist.', ['strip'], 30, 'Play the next game holding bare hands instead.'),
     tie('Tie! Whisper the naughtiest thought you have had tonight — then seal it with a kiss.', ['kissing'], 30, 'Whisper the sweetest thought instead.')],
    // 3 · Wild
    [tie('Tie! Swap laps: each sits in the other’s lap for 30 seconds while their hands roam.', [], 60, 'Each sits in the other’s lap, hands held.'),
     tie('Tie! Both play the next round in underwear only.', ['strip'], 30, 'Both play the next round barefoot instead.'),
     tie('Tie! Strip each other down to one item each — then pick the next game.', ['strip'], 30, 'Strip each other of one layer instead.'),
     tie('Tie! Coin flip: heads, 60 seconds of oral for the winner — tails, for the loser. Either way, someone is lucky.', ['oral'], 60, '60 seconds of neck kisses instead.'),
     tie('Tie! Hands between the legs, over clothes, 30 seconds — and no adjusting allowed.', [], 30, 'Hands on hips instead.'),
     tie('Tie! Take each other’s shirts off using only teeth.', ['strip'], 30, 'Unbutton one cuff each with your teeth instead.'),
     tie('Tie! Make out against the nearest wall until the timer ends.', ['kissing'], 60, 'Make out sitting down instead.'),
     tie('Tie! Both of you, hands everywhere, 60 seconds — whoever pulls back first loses the next coin flip.', [], 60, 'A close slow hug instead.')],
    // 4 · XXX
    [tie('Tie! Have sex for one minute in whatever position you are closest to.', ['penetration'], 60, 'One minute of kissing where you are.'),
     tie('Tie! Touch yourselves face to face for 60 seconds. Whoever looks away first loses the coin flip.', ['self'], 60, 'Eye contact for 60 seconds instead.'),
     tie('Tie! Sudden death: 30 seconds of oral each way. Flip a coin for who goes first.', ['oral'], 60, '30 seconds of neck kisses each way.'),
     tie('Tie! Both naked — play the next game skin to skin.', ['strip'], 30, 'Both down to underwear instead.'),
     tie('Tie! Kiss each other’s inner thighs for 30 seconds each — coin flip for who goes first.', ['kissing'], 60, 'Kiss each other’s hands instead.'),
     tie('Tie! Sixty-nine until the timer ends — first one to break focus picks the next game.', ['oral'], 90, 'Trade long kisses instead.'),
     tie('Tie! Hands between the legs, nothing in the way, 60 seconds — no finishing allowed.', ['strip'], 60, 'Hands over clothes instead.'),
     tie('Tie! Coin flip: ride or be ridden — one minute, right where you are.', ['penetration'], 60, 'A slow clothed grind instead.'),
     tie('Tie! Sex in slow motion — kisses only move you, no hands, until the timer ends.', ['penetration'], 90, 'Slow dancing with no hands instead.'),
     tie('Tie! One item stays on — everything else comes off for the rest of the night.', ['strip'], 30, 'One layer off instead.')],
  ];
  TIE_CARDS.forEach((L, lv) => K.finish(L, { lv, kind: 'tie', prefix: 'hm-tie' + lv }));
  window.TIE_X = [['Tie! Kiss each other’s inner thighs for 30 seconds each — coin flip for who goes first.', 'Tie! Both naked — play the next game skin to skin.', ...TIE_CARDS[4].map(x => x.t)]];
  window.TIE_TAGS = [[['kissing'], []], [['kissing'], ['strip']], [['strip'], ['kissing']], [['penetration'], ['restraint']], [['kissing'], ['strip'], ...TIE_CARDS[4].map(x => x.tags)]];
})();

// Dice/Memory moments for the new level.
DECK.dice.act.push(['Suck', 'Lick', 'Kiss', 'Bite', 'Stroke', 'Worship']);
DECK.dice.place.push(['{P}’s nipples', 'between {P}’s legs', '{P}’s inner thigh', 'anywhere on {P}', 'wherever {P} points', '{P}’s neck']);
DECK.dice.sec.push(30);

// In-game triggers by level: Pig bust and Battleship sinkings (legacy one-per-level shape the engine reads).
window.TRIGGERS = {
  bust: ['{M} owes {P} a kiss 💋', '{M} loses one item of clothing 👀', '{M} loses one item — {P} picks it 👀', '{M}: 20 seconds of {P}’s choice, mouth only 🔥', '{M}: 30 seconds of oral for {P} 🔞'],
  bustTags: [['kissing'], ['strip'], ['strip'], ['oral'], ['oral']],
  sunk: ['{M} owes {P} a hug and a kiss 💋', '{M} loses an item of clothing — {P} picks it 👀', '{M} loses an item — and {P} gets 20 seconds of hands anywhere 🔥', '{M} strips one item and goes down on {P} for 15 seconds 🔥', '{M}: 30 seconds of whatever {P} wants 🔞'],
  sunkTags: [['kissing'], ['strip'], ['strip'], ['strip', 'oral'], ['oral', 'penetration', 'self', 'toys']],
};

// v6 game-event toasts, by event family and heat. {M} always PAYS and {P} receives:
// for a bad event (crash, kill, bust) pass the unlucky player as {M}; for a good event
// (flip, combo, capture, score) pass the achiever's partner as {M}. Physical toasts are
// owed "at the next pause" so real-time boards never wait on them.
(function () {
  const t = (fam, x, tags, alt) => ({ t: x, tags: tags || [], kind: 'toast', fam, when: 'pause', alt });
  const T = window.HM_TOASTS = {
    crash: [
      [t('crash', '💥 {M} crashed — owes {P} a kiss at the next pause.', ['kissing'], 'Owes a high five.'), t('crash', '💥 {M} wiped out — {P} picks the next song.')],
      [t('crash', '💥 {M} crashed — {P} gets a ten-second neck kiss at the pause.', ['kissing'], 'A ten-second hug.'), t('crash', '💥 {M} crashed — loses one sock or piece of jewellery.', ['strip'], 'Owes a compliment.')],
      [t('crash', '💥 {M} crashed — loses one item, {P} picks.', ['strip'], 'Owes a shoulder rub.'), t('crash', '💥 {M} crashed — sits in {P}’s lap for the next round.', [], 'Sits beside them instead.')],
      [t('crash', '💥 {M} crashed — 20 seconds of {P}’s hands anywhere at the pause.', [], 'Twenty seconds of hand-holding.'), t('crash', '💥 {M} crashed — kisses {P}’s inner thigh for 15 seconds at the pause.', ['kissing'], 'Kisses their knee instead.')],
      [t('crash', '💥 {M} crashed — 30 seconds of oral for {P} at the next pause.', ['oral'], 'Thirty seconds of neck kisses.'), t('crash', '💥 {M} crashed — touches themselves for {P} for 20 seconds at the pause.', ['self'], 'Twenty seconds of eye contact.')],
    ],
    kill: [
      [t('kill', '💀 {M} lost a unit — owes {P} a forehead kiss.', ['kissing'], 'A hug.'), t('kill', '💀 {M} got taken out — {P} gets a 10-second hug from behind.')],
      [t('kill', '💀 {M} got blown up — lap dance for {P}, 15 seconds, at the pause.', [], 'A slow sway together instead.'), t('kill', '💀 {M} lost one — {P} takes one item of {M}’s clothing.', ['strip'], 'Takes a sock.')],
      [t('kill', '💀 {M} got sunk — kisses {P} from collarbone to waistband at the pause.', ['kissing'], 'Kisses their shoulder.'), t('kill', '💀 {M} got sunk — plays the next round shirtless.', ['strip'], 'Plays the next round barefoot.')],
      [t('kill', '💀 {M} got wiped — {P} gets 20 seconds of {M}’s mouth wherever they point, at the pause.', ['oral'], 'Twenty seconds of kisses above the collar.'), t('kill', '💀 {M} got wiped — a blindfold goes on {M} for one turn of {P}’s teasing.', ['restraint'], 'Eyes closed for one turn.')],
      [t('kill', '💀 {M} got wiped — at the pause, 30 seconds of sex in {P}’s favourite position.', ['penetration'], 'Thirty seconds of kissing in that position, clothed.'), t('kill', '💀 {M} got wiped — {P} turns {M}’s toy up one step for the rest of the game.', ['toys'], 'They hold your hand until the game ends.')],
    ],
    flip: [
      [t('flip', '🔄 Big flip! {M} owes the flipper a celebratory kiss.', ['kissing'], 'A celebratory high five.')],
      [t('flip', '🔄 Flip! {M} gives the flipper a 15-second neck rub at the pause.')],
      [t('flip', '🔄 Flip! {M} kisses the flipper anywhere above the waist they point to.', ['kissing'], 'Kisses their hand.')],
      [t('flip', '🔄 Double flip! {M} owes 20 seconds of hands under {P}’s clothes at the pause.', [], 'Twenty seconds of hands over clothes.')],
      [t('flip', '🔄 Triple flip! {M} owes {P} 20 seconds of their mouth anywhere at the pause.', ['oral'], 'Twenty seconds of kisses on the neck.')],
    ],
    combo: [
      [t('combo', '✨ Combo! {M} owes {P} a compliment and a kiss.', ['kissing'], 'Owes just the compliment.')],
      [t('combo', '✨ Line clear! {M} whispers something filthy to {P} at the pause.', [], 'Whispers something sweet.')],
      [t('combo', '✨ Combo! {M} unbuttons or unzips one thing of {P}’s, teeth only.', ['strip'], 'Kisses their shoulder instead.'), t('combo', '✨ Four lines! {M} kisses {P}’s neck for 15 seconds at the pause.', ['kissing'], 'Holds their hand for 15 seconds.')],
      [t('combo', '✨ Mega combo! {M} kisses down {P}’s stomach to the waistband at the pause.', ['kissing'], 'Kisses their shoulder.')],
      [t('combo', '✨ Mega combo! {M} goes down on {P} for 15 seconds at the pause.', ['oral'], 'Fifteen seconds of neck kisses.')],
    ],
    capture: [
      [t('capture', '♟️ Captured! {M} kisses {P}’s hand like royalty.', ['kissing'])],
      [t('capture', '♟️ Captured! {M} gives up a sock — {P} keeps it as a trophy.', ['strip'], 'Gives up a hair tie or ring.')],
      [t('capture', '♟️ Big capture! {M} sits on {P}’s lap for the next two moves.', [], 'Sits pressed to their side.')],
      [t('capture', '♟️ Queen taken! {M} loses one item, then kisses {P} anywhere {P} chooses.', ['strip', 'kissing'], 'A kiss on the cheek.')],
      [t('capture', '♟️ Queen taken! {M} gets on their knees and uses their mouth on {P} for 20 seconds at the pause.', ['oral'], 'Kneels and kisses their hands for 20 seconds.')],
    ],
    score: [
      [t('score', '🏁 Goal! {M} owes {P} a slow kiss.', ['kissing'], 'A slow hug.')],
      [t('score', '🏁 Score! {M} moans {P}’s name out loud, once.', [], 'Says their name sweetly.')],
      [t('score', '🏁 Bullseye! {M} kisses {P} wherever they point — above the waist.', ['kissing'], 'Kisses their hand.'), t('score', '🏁 Strike! {M} owes {P} a ten-second lap grind at the pause.', [], 'A ten-second lap sit.')],
      [t('score', '🏁 Match point! {M} slides a hand inside {P}’s underwear for 15 seconds at the pause.', [], 'A hand on their thigh for 15 seconds.')],
      [t('score', '🏁 Winner’s goal! {M} gives {P} 20 seconds of whatever they ask at the pause.', ['oral', 'penetration', 'self', 'toys'], 'Twenty seconds of whatever they ask, clothes on.')],
    ],
  };
  for (const fam of Object.keys(T)) T[fam].forEach((L, lv) => window.CARDKIT.finish(L, { lv, kind: 'toast', prefix: 'hm-toast-' + fam + lv }));
})();
