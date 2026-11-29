// Shared adults-only prompts. The text and any carryover rule use the same exclusions.
(function () {
  const card = (t, sec = 0, tags = [], r = null, n = 1) => ({ t, sec, tags, r, n });
  const next = (t, tags = [], n = 1) => card(t, 0, tags, t, n);
  const dares = [
    [
      card('Tell {P} the first detail of theirs you noticed and the one you notice now.'),
      card('Make {P} laugh with a ridiculously overconfident invitation to kiss you.'),
      card('Close your eyes and guess where {P} will draw a tiny shape on the back of your hand.', 20),
      card('Give {P} three compliments. Make the last one quiet enough that they have to lean in.'),
      card('Let {P} choose between a forehead kiss, a cheek kiss, or a long hug.'),
      card('Show {P} your best slow-dance move in one square of floor.', 20),
      next('Between turns in the next game, keep one of {P}’s fingers in your hand. Let go when either of you needs a free hand.'),
      next('For the next game, the first score earns a whispered compliment. The scorer chooses who gives it.'),
    ], [
      card('Tell {P} exactly how you would ask for a second first kiss. Then let them answer.'),
      card('Trace three slow lines over {P}’s sleeve. Let them choose which one you repeat.', 25),
      card('Put your lips close to {P}’s ear and whisper one thing they do that gets your attention.'),
      card('Give {P} three kisses in different places above the collarbone. Let them pick the places.', 30),
      card('Take turns giving one slow kiss, one playful kiss, and one kiss that lasts just a little too long.', 40),
      card('Let {P} rest a bare foot in your hand while you slowly trace their arch.', 25, ['feet']),
      next('Play the next turn-based game with one hand resting in {P}’s lap between turns. They choose the spot.'),
      next('For the next game, every change of lead earns the new leader a slow kiss during the next pause.'),
    ], [
      card('Ask {P} to choose your mouth at their neck, your hand at their waist, or your voice in their ear. Stay with their choice for the timer.', 40),
      card('Guide {P}’s hand to a place you want them to touch. Show them the pace you like.', 40),
      card('Unbutton or remove one item slowly while {P} watches. They choose where to look and you control the reveal.', 40, ['strip']),
      card('Ask {P} to pick two spots that make them shiver and one they want you to avoid. Kiss the first two slowly.', 45),
      card('Let {P} give a simple direction: closer, slower, or stay right there. Use it while you kiss.', 45, ['kissing']),
      card('Hold {P}’s foot in your hand and kiss their ankle, arch, or toes. They choose which.', 35, ['feet']),
      next('During pauses in the next game, rest {P}’s toes in your palm and lightly stroke them. Release before either of you moves on.', ['feet']),
      next('During the next turn-based game, pause once between turns and let {P} rest a clean fingertip at your lips for a slow kiss. Resume when you both have your hands free.', ['oral']),
    ], [
      card('Tell {P} exactly where you want their mouth, then guide them there with a hand on the back of their head. They choose how long to stay.', 60, ['oral']),
      card('Take off one item while {P} watches, then sit in their lap and make them tell you what comes off next.', 60, ['strip']),
      card('Put {P}’s hand inside your underwear and move it the way you like until the timer ends.', 60),
      card('Take turns: each asks for one specific thing — place, pace and how long. Do it, then swap. Two turns each.', 120),
      card('Kiss {P} with your hands under their clothes, working down from their neck to their waistband. Stop there and make them ask for more.', 60, ['kissing']),
      card('Hold {P}’s foot in both hands, kiss up from the ankle and slowly suck one toe while you hold their eyes.', 60, ['feet', 'oral']),
      next('For the next turn-based game, keep one hand high on {P}’s inner thigh between turns. They can move it higher — or away.'),
      next('At each pause in the next game, kiss {P}’s neck for five seconds and whisper one thing you want later.', ['kissing']),
    ], [
      card('Ask {P} how they like it, then use your mouth on them exactly that way. Check in once: more, less, or somewhere else.', 90, ['oral']),
      card('Touch yourself while {P} watches from close enough to kiss you. Tell them what you are thinking about; they can ask you to slow down.', 75, ['self']),
      card('Put {P}’s hand where you want it and move it the way you touch yourself. When they have it right, let go and let them take over.', 75),
      card('Undress completely, then point to the spot where you want {P}’s mouth first. They stay there until you point to the next one.', 90, ['strip', 'kissing']),
      card('{P} lies back while you climb on and move exactly how you like for 60 seconds. Their hands stay on your hips and nowhere else.', 60, ['penetration']),
      card('Kiss slowly from {P}’s ankle up the inside of their leg and finish with your mouth between their thighs until they pull you up.', 60, ['feet', 'oral']),
      next('For the next turn-based game, keep your hand between {P}’s legs between turns. They choose: still, slow, or off.', [], 2),
      next('Once during a pause in the next game, go down on {P} for 15 seconds, then straight back to your seat.', ['oral']),
    ],
  ];

  const truth = [
    ['Which little thing I do makes you want to move closer?', 'What did you notice about me before I noticed you?'],
    ['Which moment between us still gives you a ridiculous grin?', 'Which kind of kiss makes you forget what you were saying?'],
    ['Where would you put my hand if you could give me one exact instruction?', 'What pace makes you want me to keep going?'],
    ['What would you ask for if you could say it in my ear and then immediately make me forget what I was doing?', 'What do you want me to tease you with for longer?'],
    ['Tell me what you would want from my hands, mouth, or voice if you were directing the next two minutes.', 'What would you like me to ask before trying the thing you have been thinking about?'],
  ];
  const choices = [
    ['A long hug from behind', 'A slow hand squeeze under the table'],
    ['A whispered compliment in public', 'A stolen kiss in private', ['public']],
    ['One very slow neck kiss', 'Three quick kisses where you choose'],
    ['Direct your partner’s hands with words', 'Show them the pace with your own hand'],
    ['Give one precise instruction and follow their reply', 'Swap roles halfway through a slow, guided touch'],
  ];
  const wilds = [
    card('Hold hands and name one thing you both want to make time for.'),
    card('Each choose your favorite place for a kiss. Exchange one of each.', 25),
    card('Choose one place for a slow touch, then trade. Whoever laughs first gets to ask for another.', 40),
    card('Each make one specific request. Pick one to try together first and keep the other for later.', 60),
    card('Decide whether you want hands, lips, or words next. Give the other person a precise place and pace. You can swap your answer anytime.', 75),
  ];
  const heatRules = [
    [],
    [
      { t: 'The first person to score or finish a turn picks who gives the first compliment at the next break.' },
      { t: 'At the first break, ask for a cheek kiss or a hand squeeze. Your partner chooses.', tags: ['kissing'] },
      { t: 'At the first break, lean close and whisper one thing about your partner that makes you smile.' },
      { t: 'At the first break, spend ten seconds holding hands and keeping eye contact.' },
    ],
    [
      { t: 'The next completed turn earns a slow kiss at the break if you both want it. Take turns choosing the pace.', tags: ['kissing'] },
      { t: 'At the first break, each name a place above the collarbone you’d enjoy being kissed.', tags: ['kissing'] },
      { t: 'At the first break, sit close and show your partner how you like their hand to rest on your waist.' },
      { t: 'At the first break, whisper one thing you’d like to try together. Pick one idea you both like.' },
    ],
    [
      { t: 'The first person to score or finish a turn chooses who leads at the next break. Take turns guiding your partner’s hand for up to 20 seconds each.' },
      { t: 'At the first break, act like strangers who have been flirting all night. Ask each other for one thing in character.', tags: ['role'] },
      { t: 'At the first break, offer a slow kiss somewhere you each choose. Agree on the spot first.', tags: ['kissing'] },
      { t: 'At the first break, pick one item of your own clothing to remove slowly, or choose to keep it on.', tags: ['strip'] },
    ],
    [
      { t: 'At the first break, take 60 seconds for an intimate position you both choose. Switch who leads halfway if you both want to.' },
      { t: 'At the first break, each say what you want more of, where you want their hands, and when to stop. Try one shared idea for up to 60 seconds.' },
      { t: 'At the first break, take turns setting the pace for a 60-second make-out. The other person can ask for slower or stop at any time.', tags: ['kissing'] },
      { t: 'At the first break, choose a shared fantasy and act out its opening for up to a minute. Agree on one boundary before you begin.', tags: ['role'] },
    ],
  ];
  window.EVENING = { dares, truth, choices, wilds, heatRules };
  if (window.CARDKIT) { dares.forEach((L, lv) => CARDKIT.finish(L, { lv, prefix: 'ev-dare' + lv })); CARDKIT.finish(wilds, { kind: 'wild', prefix: 'ev-wild' }); }

  // v6 partner requests & intermissions. {M} asks, {P} is asked. One clear stopping point each.
  // voucher: true = saved for later; the holder cashes it in once tonight.
  const q = (t, tags, sec, alt, o) => ({ t, tags: tags || [], sec: sec || 0, kind: 'request', alt, ...(o || {}) });
  window.HM_REQUESTS = [
    [ // Mild
      q('Ask {P} for a ten-second kiss. Count it out loud against their lips and stop at ten.', ['kissing'], 10, 'A ten-second hug, counted out loud.'),
      q('Ask {P} to hold you from behind for one whole song. Let go when the song ends.', [], 180),
      q('Ask for a hand massage: {P} works each finger, then your palm. Stop after both hands.', [], 90),
      q('Ask {P} to say one thing they want to do with you this week. You only listen — no replies until they finish.', [], 30),
      q('Voucher: one 20-second kiss you can claim once, any time tonight. Show this card to cash it in.', ['kissing'], 20, 'Voucher for one 20-second hug.', { voucher: true }),
    ],
    [ // Flirty
      q('Ask {P} to undress you to the waist, one button or item at a time, kissing each bit of new skin. Stop at the waist.', ['strip', 'kissing'], 60, 'They unbutton only your cuffs and kiss your wrists.'),
      q('Ask {P} for three kisses: soft, deep, then teasing — ten seconds each. Stop after the third.', ['kissing'], 30, 'Three hugs: gentle, tight, swaying.'),
      q('Swap who leads: for 60 seconds {P} decides exactly where your hands go. Then you lead again.', [], 60),
      q('Ask for a scalp and neck massage, fingertips only, for 90 seconds.', [], 90),
      q('Ask {P} to whisper the last time they pictured you naked. Kiss them to end it.', ['kissing'], 30, 'Ask them to whisper their favourite memory of you.'),
      q('Ask {P} to lead a slow dance while you keep your eyes closed. One song.', [], 180),
    ],
    [ // Hot
      q('Slow undress: {P} removes one item of yours every 15 seconds while you stand still. Stop at your underwear.', ['strip'], 60, 'They take off your shoes and socks only.'),
      q('Ask for an oil back massage that ends with 30 seconds on your ass and thighs.', [], 120, 'An oil back massage that stays on your back.'),
      q('Ask {P} to kiss down your stomach and stop at the waistband — ten seconds of breath only, then back up.', ['kissing'], 45, 'They kiss your stomach over your shirt.'),
      q('Make three requests, one at a time — {P} answers yes, no, or “instead…”.', [], 90),
      q('Ask {P} for three soft bites on your neck and shoulder. They choose the spots.', [], 30, 'Three soft kisses instead of bites.'),
    ],
    [ // Wild
      q('Ask {P} to undress completely and stand still while you look for 20 seconds. Then they choose: dress again or stay that way.', ['strip'], 20, 'They take their top off and stand still for 20 seconds.'),
      q('Ask for 60 seconds of {P}’s hand exactly where you place it, at exactly the pace you show them.', [], 60, 'Their hand where you place it, over your clothes.'),
      q('Ask {P} to lie back and let you kiss anywhere for 60 seconds. They may steer you away from any spot.', ['kissing'], 60, 'Kiss anywhere above the collar.'),
      q('Ask {P} to describe what they would do with five minutes alone with you. Pick one part to do right now.', [], 60),
      q('Ask {P} to massage your feet and kiss your ankles for 60 seconds.', ['feet', 'kissing'], 60, 'A calf massage instead.'),
      q('Hand over the lead: {P} directs the next 90 seconds — anything you both like. Then it comes back to you.', [], 90),
    ],
    [ // XXX
      q('Ask for exactly what you want from {P}’s mouth: where, how fast and how long, two minutes at most. They may counter-offer.', ['oral'], 120, 'Ask for two minutes of kisses wherever you choose above the waist.', { both: true }),
      q('Ask {P} to watch you touch yourself for 60 seconds, close enough to touch you but not allowed to.', ['self'], 60, 'Ask them to watch you undress instead.'),
      q('Ask {P} for 90 seconds of sex in one named position. They may propose a different position.', ['penetration'], 90, 'Ninety seconds of kissing in that position, clothed.', { both: true }),
      q('Voucher: one finish, your way. You choose when tonight; {P} chooses yes or another time.', [], 0, 'Voucher for a ten-minute massage, your way.', { voucher: true, both: true }),
      q('Ask {P} to bring you to the edge with their hand, stop, and hold you for 30 seconds before going on.', [], 120, 'Ask them to hold you for 30 seconds, no hands roaming.', { both: true }),
      q('Ask {P} to talk dirty in your ear for 60 seconds while you touch yourself.', ['self'], 60, 'Ask them to whisper what they love about you.'),
      q('Voucher: two minutes of {P}’s mouth wherever you choose, at a time you both want tonight.', ['oral'], 120, 'Voucher for two minutes of kisses above the waist.', { voucher: true, both: true }),
      q('Ask {P} to shower with you: five minutes, soap and hands only.', ['strip'], 300, 'Ask them to wash your hair at the sink.', { both: true }),
    ],
  ];
  if (window.CARDKIT) HM_REQUESTS.forEach((L, lv) => CARDKIT.finish(L, { lv, kind: 'request', prefix: 'hm-req' + lv }));
  for (const [key, label] of [['feet','Foot or toe play'], ['photo','Photo prompts'], ['video','Video prompts']]) {
    if (!TAGS.some(t => t[0] === key)) TAGS.push([key,label]);
  }
})();
