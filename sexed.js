// Gender-specific explicit layer for a man/woman couple (used only when both players pick a gender and they differ).
// Keys: the doer's sex. {M} = the doer, {P} = the partner. Same tags and rules as FORFEITS: a card with r is a house-rule badge.
(function () {
  const f = (t, tags, sec, r, n, o) => ({ t, tags: tags || [], sec: sec || 0, r: r || null, n: n || 1, ...(o || {}) });
  const d = (t, tags, sec, alt, o) => ({ t, tags: tags || [], sec: sec || 0, r: null, n: 1, kind: 'dare', alt, v6: true, ...(o || {}) });
  const rule = (t, r, tags, n, alt, o) => ({ t, tags: tags || [], sec: 0, r, n: n || 1, kind: 'rule', alt, v6: true, ...(o || {}) });
  window.SEXED = {
    forfeits: {
      2: {
        m: [
          f('Unhook {P}’s bra with one hand and kiss every inch you uncover.', ['strip'], 45),
          f('Kiss down {P}’s stomach to her panties and breathe on her through the fabric.', [], 45),
          f('Slide your hand inside {P}’s panties — fingertips only, slow circles.', [], 45),
          f('Suck {P}’s nipples, one each, until the timer ends.', ['oral'], 45),
          f('Press {P} against the wall and grind into her until she moans.', [], 45),
          f('Spank {P}’s bare ass five times — she counts out loud.', ['restraint'], 20),
          f('Play the next game in just your boxers, and she gets to palm you whenever she likes.', ['strip'], 0, '{M} in boxers, {P}’s hands free 😈'),
        ],
        f: [
          f('Unzip {P} with your teeth and rub him through his underwear until he’s rock hard.', ['strip'], 45),
          f('Kiss down {P}’s chest to his waistband and breathe on him through the fabric.', [], 45),
          f('Straddle {P} in your underwear and grind on his lap until the timer ends.', ['strip'], 45),
          f('Lick and bite {P}’s nipples while your hand rubs him over his pants.', ['oral'], 30),
          f('Take {P}’s hand and put it exactly where you want it.', [], 30),
          f('Bra off — play the next game topless, and he may touch whenever he likes.', ['strip'], 0, '{M} topless, {P}’s hands free 👀'),
          f('Bend over in front of {P}, take your panties off slowly, and hand them to him.', ['strip'], 30),
        ],
      },
      3: {
        m: [
          f('Go down on {P} — lick her clit slowly until the timer ends.', ['oral'], 60),
          f('Finger {P} with two fingers while she sets the pace.', [], 60),
          f('Eat {P} out while she holds your head exactly where she wants it.', ['oral'], 60),
          f('Bend {P} over the couch and tease her with your cock — no entry yet.', [], 45),
          f('Send {P} a photo of how hard you are right now.', ['photos'], 60),
          f('Play the next game with your cock out — {P} may stroke it whenever she likes.', ['strip'], 0, '{M}’s cock out, {P}’s toy 🍆'),
          f('Use a vibrator on {P}’s clit while you kiss her neck.', ['toys'], 60),
          f('Lick {P} from behind while she’s on all fours.', ['oral'], 60),
          f('Suck {P}’s toes and kiss up her legs during the whole next game.', [], 0, '{M} worships {P}’s legs all game 🦶', 1),
        ],
        f: [
          f('Suck {P}’s cock for 30 seconds — eye contact the whole time.', ['oral'], 30),
          f('Stroke {P} slowly with lube or spit. Stop if he gets too close.', [], 60),
          f('Lick {P} from base to tip five times, painfully slowly.', ['oral'], 30),
          f('Sit on {P}’s face until the timer ends.', ['oral'], 60),
          f('Send {P} a topless photo — or a 10-second video of you touching yourself.', ['photos'], 60),
          f('Play the next game topless on {P}’s lap, his hands on your breasts.', ['strip'], 0, '{M} topless on {P}’s lap 🔥'),
          f('Rub your breasts against {P}’s cock — no hands.', [], 45),
          f('Touch yourself in front of {P} with your legs open. He only watches.', ['self'], 60),
          f('Keep a hand on {P}’s cock for the next 2 games — slow strokes when he scores.', [], 0, '{M}’s hand on {P} 2 games 🍆', 2),
        ],
      },
      4: {
        m: [
          f('Take {P} from behind on the bed for 60 seconds, starting slow. She calls “harder” or “slower”, and “stop” means stop.', ['penetration'], 60),
          f('Lay {P} back with her knees open and eat her out — slow, then steady once she starts pushing into you. Stop when she comes or the timer ends.', ['oral'], 120),
          f('Missionary, your weight on your forearms and your mouth on her neck. Slow and deep, and faster only if she pulls you in.', ['penetration'], 90),
          f('If she wants it, hold {P}’s wrists above her head with one hand while you fuck her for 60 seconds. She can pull free any time; “red” stops.', ['restraint', 'penetration'], 60),
          f('Use your fingers and tongue together until {P} comes — or until she says “that’s enough”. Then the next game starts.', ['oral'], 0),
          f('Prop the phone and film 15 seconds of you fucking {P}. She chooses the angle and how much of her shows; delete it together unless you both say keep.', ['photos'], 30),
          f('Bend {P} over the bed, spank her twice — only as hard as she asks — then fuck her for 45 seconds.', ['restraint', 'penetration'], 45),
          f('When you finish tonight, finish exactly where {P} tells you — and she can always say “not yet”.', [], 0),
          f('Next 2 games: for each point you lose, {P} sits on your face for 10 seconds at the next pause.', ['oral'], 0, '{M} lost point = {P} on his face at the pause 🔞', 2),
          f('Next game: at each pause, {P} sits on your lap and rides you for 20 seconds, then back to her seat.', ['penetration'], 0, '{P} rides {M} 20 s at each pause 🔞', 1, { alt: 'At each pause she sits in your lap for a 20-second kiss.' }),
        ],
        f: [
          f('Take {P} as deep as feels good to you, slowly, for 30 seconds — come up whenever you want.', ['oral'], 30),
          f('Oil your soles and stroke {P} with your feet while he lies back — slow, until he asks you to stop or climb on.', ['feet'], 90, null, 1, { alt: 'Rest your feet on his thighs while he massages them.' }),
          f('Ride {P} cowgirl with your hands on his chest: grind slowly for a minute, then bounce for the last 20 seconds — or stay slow, your call.', ['penetration'], 90),
          f('Get on all fours with your chest low and let {P} take you from behind for 60 seconds. Reach back to slow him, or say “stop”.', ['penetration'], 60),
          f('Kneel between his legs and kiss, lick and suck his balls while you stroke him slowly, until the timer ends.', ['oral'], 60),
          f('When {P} finishes tonight, he chooses where — anywhere you have said yes to.', [], 0),
          f('Next 2 games: for each point you lose, suck {P} for 10 seconds at the next pause.', ['oral'], 0, '{M} lost point = 10 s on {P} at the pause 🔞', 2),
          f('Film 15 seconds of you sucking {P}, from his point of view. You choose the angle and how much shows; delete it together unless you both say keep.', ['photos', 'oral'], 30),
          f('Tie {P}’s hands loosely above his head and ride his face at your rhythm. He taps your thigh twice if he needs a break.', ['restraint', 'oral'], 90),
          f('Next game: at each pause, sit on {P}’s lap and ride him for 20 seconds, then back to your seat.', ['penetration'], 0, '{M} rides {P} 20 s at each pause 🔞', 1, { alt: 'At each pause, sit in his lap for a 20-second kiss.' }),
        ],
      },
    },
    // Body parts by the TARGET’s sex (Wild and XXX dice/Memory moments)
    places: {
      3: { f: ['{P}’s breasts', '{P}’s nipples', '{P}’s inner thigh', '{P}’s ass', '{P}’s clit', '{P}’s neck'], m: ['{P}’s cock', '{P}’s balls', '{P}’s nipples', '{P}’s inner thigh', '{P}’s ass', '{P}’s neck'] },
      4: { f: ['{P}’s clit', '{P}’s pussy', '{P}’s nipples', '{P}’s ass', '{P}’s breasts', 'between {P}’s legs'], m: ['{P}’s cock', '{P}’s balls', 'the tip of {P}’s cock', '{P}’s nipples', '{P}’s ass', '{P}’s inner thigh'] },
    },
    // Triggers by the doer’s sex: [text, tags]
    bust: {
      3: { m: ['{M} goes down on {P} for 20 seconds 🔥', ['oral']], f: ['{M} sucks {P}’s cock for 20 seconds 🔥', ['oral']] },
      4: { m: ['{M} fucks {P} for 30 seconds — her choice of position 🔞', []], f: ['{M} rides {P} for 30 seconds 🔞', []] },
    },
    sunk: {
      2: { m: ['{M} loses his shirt and {P} gets 20 seconds of hands down his pants 🔥', ['strip']], f: ['{M} loses her top and {P} gets 20 seconds on her breasts 🔥', ['strip']] },
      3: { m: ['{M} strips and eats {P} out for 15 seconds 🔥', ['strip', 'oral']], f: ['{M} strips and sucks {P} for 15 seconds 🔥', ['strip', 'oral']] },
      4: { m: ['{M}: 45 seconds fucking {P} however she orders 🔞', []], f: ['{M}: 45 seconds riding {P} 🔞', []] },
    },
  };

  // ===================== v6 gendered expansion =====================
  // Only acts that differ by anatomy live here. m = Ruan does it, f = Anna does it.
  const X = SEXED.forfeits;
  X[2].m.push(
    rule('Next game: shirtless, and {P} may run her nails down your back every time she scores.', '{M} shirtless, {P}’s nails 😈', ['strip'], 1, 'Shirt on; she may stroke your back.'),
  );
  X[2].f.push(
    rule('Next game: sit on {P}’s lap in your underwear and rock slowly every time he scores.', '{M} in {P}’s lap, rocks when he scores 🔥', ['strip'], 1, 'Sit on his lap clothed, no rocking.'),
  );
  X[3].m.push(
    rule('Next game: your fingertips rest inside {P}’s panties. She says “move” or “still” whenever she likes.', '{M}’s fingers in {P}’s panties ✋', [], 1, 'Your hand rests on her thigh over clothes.'),
    d('Kneel between {P}’s knees. Kiss up each inner thigh, then lick her clit in slow circles. Ask “softer or firmer?” once. Stop at the timer or when she pulls you up.', ['oral'], 90, 'Kiss up her inner thighs over her clothes and stop at the hip.', { both: true }),
  );
  X[3].f.push(
    rule('Next game: no bra, and {P} may kiss your breasts every time it is his turn.', '{M} braless, {P} kisses each turn 👀', ['strip', 'kissing'], 1, 'Bra stays on; he kisses your shoulder each turn.'),
    d('Kneel in front of {P}. Lick him from base to tip three times, then hold just the head in your mouth for a slow count of twenty. Kiss his stomach and stop.', ['oral'], 75, 'Kiss down his stomach to the waistband and stop.', { both: true }),
  );
  X[4].m.push(
    // oral
    d('Put a pillow under {P}’s hips. Alternate ten slow licks with ten seconds of gently sucking her clit. Three rounds, then kiss your way back up to her mouth.', ['oral'], 90, 'Kiss your way from her knees to her hips over clothes.', { both: true }),
    d('Go down on {P} while two fingers curl inside her — only if she nods yes to both. She taps your shoulder to stop.', ['oral', 'penetration'], 90, 'Kiss her inner thighs while your hand rests on her hip.', { both: true }),
    // positions
    d('Missionary with her legs over your shoulders, only as deep as {P} wants — she sets it by pulling or pushing your hips. Stop at the timer for a kiss.', ['penetration'], 90, 'Lie on top of her, clothed, and kiss her for the timer.', { both: true }),
    d('Spoon {P} from behind and slide into her slowly. One hand on her breast, one between her legs. Hold completely still for the last ten seconds.', ['penetration'], 90, 'Spoon her clothed, arms around her.', { both: true }),
    d('{P} bends over the bed or the counter. Fuck her slowly for 30 seconds, then as hard as she asks for 30. “Slower” and “stop” work at any time.', ['penetration', 'supported-pose'], 60, 'Stand behind her, arms around her waist, and kiss her neck.', { both: true }),
    d('Put a pillow under {P}’s hips and fuck her slowly and deep, eyes on hers. Every 15 seconds stop dead, still inside, and kiss her. Four stops.', ['penetration'], 75, 'Lie together and kiss her every 15 seconds.', { both: true }),
    // mutual and solo
    d('Kneel over {P} and stroke yourself slowly for her. She says when to speed up and when to stop. You don’t finish unless she says so.', ['self'], 90, 'Kneel beside her and describe what you would do.'),
    // edging
    d('Lick {P} until she says “close”, then switch to kissing her thighs for twenty seconds. Twice. The third time, don’t stop unless she asks.', ['oral'], 0, 'Kiss her thighs and stop each time she says “close”.', { both: true }),
    // worship
    d('Worship {P}’s breasts: kiss around them in slow circles, getting closer, then suck each nipple until she pulls you away.', ['oral', 'kissing'], 75, 'Kiss her collarbones and shoulders instead.', { both: true }),
    // toys
    d('Hold a vibrator on {P}’s clit while you fuck her slowly. She controls the toy’s speed; you change nothing until she says.', ['toys', 'penetration'], 90, 'Hold the toy over her underwear while you kiss her.', { both: true }),
    // shower
    d('In the shower, kneel on a folded towel and eat {P} out while the water runs down her. She holds the rail or your shoulders, not the slippery wall.', ['oral', 'strip'], 120, 'Wash her back and kiss her shoulders.', { both: true }),
    // dominance
    d('If {P} likes it, hold her hair loosely at the nape and fuck her from behind slowly. She says “harder” or “softer”; “stop” means stop.', ['restraint', 'penetration'], 75, 'Hold her from behind and kiss her neck instead.', { both: true }),
    // finish
    d('Make {P} come first, however she likes. Then she chooses how you finish — or saves it for later.', ['oral'], 0, 'Give her a slow full-body massage instead.', { both: true }),
    d('Worship {P}’s feet — kiss, lick and suck each toe — while she rubs her other foot over your cock through your boxers. She sets the pace and ends it.', ['feet', 'oral'], 90, 'A slow foot rub, no kissing.', { both: true }),
    rule('Next game: kneel between {P}’s legs between turns and lick her once for every point she is ahead.', '{M} licks {P} per point she leads 👅', ['oral'], 1, 'Kiss her knee once per point instead.'),
  );
  X[4].f.push(
    // oral
    d('{P} sits on the edge of the bed. Suck him slowly while one hand strokes the base in the same rhythm. He keeps his hands on the mattress until the timer ends.', ['oral'], 90, 'Kneel in front of him and kiss his stomach.', { both: true }),
    d('Lie between {P}’s legs. Kiss his balls and inner thighs, then suck him slowly — your pace, not his. Stop at the timer or when he says “close”.', ['oral'], 90, 'Kiss his inner thighs over his clothes.', { both: true }),
    // positions
    d('Straddle {P} and lower yourself onto him slowly — a full five seconds. Grind in circles, never bouncing, until the timer ends.', ['penetration'], 90, 'Straddle him clothed and kiss him.', { both: true }),
    d('Reverse cowgirl, leaning forward so he sees everything. Move slowly for 45 seconds, then let him hold your hips and set the pace.', ['penetration'], 90, 'Sit back against his chest and let him hold you.', { both: true }),
    d('{P} sits in a sturdy chair. Sit on him facing him, him inside you, and rock — don’t bounce. Kiss the whole time.', ['penetration'], 90, 'Sit in his lap facing him, clothed, and kiss.', { both: true }),
    d('Lie on your stomach, legs together, and let {P} slide in from behind — tight and slow. You may only say “deeper” or “stay”.', ['penetration'], 90, 'Lie on your stomach while he kisses down your back.', { both: true }),
    // mutual and solo
    d('Lie back against {P}’s chest with his arms around you and touch yourself. He whispers what he can see; you choose when to stop.', ['self'], 90, 'Lie back against him and let him hold you.'),
    // edging
    d('Ride {P} until he says “close”, then freeze completely for ten seconds. Twice. The third time he chooses what happens.', ['penetration'], 0, 'Sit on his lap and freeze each time he says “close”.', { both: true }),
    // worship
    d('Drag your hair, breasts and lips slowly down {P}’s chest to his hips — all three, one after another. Stop at his waist.', ['kissing'], 60, 'Drag only your hair down his chest.'),
    // toys
    d('Hold a vibrator against the base of {P}’s cock while you suck the tip. He tells you when it is too much.', ['toys', 'oral'], 75, 'Run the toy over his thigh while you kiss him.', { both: true }),
    // shower
    d('In the shower, kneel on a folded towel and suck {P} under the water. He keeps one hand on the wall rail for balance.', ['oral', 'strip'], 120, 'Wash his chest and kiss his shoulders.', { both: true }),
    // dominance
    d('Push {P} onto his back and sit on his chest. He doesn’t touch until you allow it. Then move up to his mouth — he may only use his tongue when you say “now”. Tap his chest twice to end.', ['oral', 'restraint'], 90, 'Sit on his stomach and pin his hands softly while you kiss him.', { both: true }),
    // finish
    d('Make {P} come — he picks your hand, your mouth or inside you. You pick where he finishes.', ['penetration', 'oral'], 0, 'Give him a slow full-body massage instead.', { both: true }),
    rule('Next game: whenever {P} scores, kneel and take him in your mouth for a slow count of five.', '{M} takes {P} in her mouth when he scores 👅', ['oral'], 1, 'Kiss his stomach when he scores.'),
  );
  // v6 tags/defaults for every gendered card and trigger.
  for (const [lv, g] of Object.entries(X)) for (const sx of ['m', 'f']) window.CARDKIT.finish(g[sx], { lv: +lv, prefix: 'hm-sx' + lv + sx });
  for (const kind of ['bust', 'sunk']) for (const g of Object.values(SEXED[kind])) for (const sx of ['m', 'f']) if (g[sx]) g[sx][1] = Array.from(new Set([...g[sx][1], ...window.CARDKIT.auto(g[sx][0])]));
})();
