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
      card('Let {P} give a simple direction: closer, slower, or stay right there. Use it while you kiss.', 45, ['role']),
      card('Hold {P}’s foot in your hand and kiss their ankle, arch, or toes. They choose which.', 35, ['feet']),
      next('During pauses in the next game, rest {P}’s toes in your palm and lightly stroke them. Release before either of you moves on.', ['feet']),
      next('During the next turn-based game, pause once between turns and let {P} rest a clean fingertip at your lips for a slow kiss. Resume when you both have your hands free.', ['oral']),
    ], [
      card('Tell {P} exactly where you want their mouth. They choose whether to do it now, later, or just make you wait for the answer.', 60, ['oral']),
      card('Choose one item to take off. Have {P} narrate the part they are most looking forward to seeing.', 60, ['strip']),
      card('Guide {P}’s hand, over clothing or on bare skin, and demonstrate the pressure that makes you want more.', 60),
      card('Take turns asking for one slow thing with a specific place, pace and duration. Either of you can trade the request for a kiss.', 60),
      card('Ask {P} whether they want your lips, fingertips or breath first. Work from their answer and let them direct the second choice.', 60),
      card('Hold {P}’s foot in both hands. Let them direct where you kiss and when you switch to a massage.', 60, ['feet']),
      next('For the next turn-based game, pause once and ask {P} if they want to rest a clean finger just inside your lips for a moment. They withdraw it before you take your turn.', ['oral']),
      next('For the next game, agree on one place for your hand on {P} between turns. At each score change ask if they want you to keep it there, move it, or take it away.'),
    ], [
      card('Ask {P} to choose a pace, then use your mouth on them for the timer. Check whether they want more pressure, less, or a change of spot.', 75, ['oral']),
      card('Touch yourself while {P} watches. Tell them which detail you want them to notice, then let them ask you to slow down or speed up.', 75, ['self']),
      card('Ask {P} to show you their favorite movement with your hand. Repeat it slowly and let them guide your rhythm.', 75),
      card('Choose one piece to remove. Invite {P} to choose a place for a naked kiss that makes you want to replay the round.', 60, ['strip']),
      card('Ask {P} to guide your hand to the spot that feels best. Switch roles halfway and show them what you like.', 90),
      card('If you both want to, hold {P}’s foot and take a slow kiss from their ankle to their toes. Let them pick where you linger.', 60, ['feet']),
      next('For the next turn-based game, agree on an intimate place where you can hold {P}’s hand between turns. Let them change the spot or pause each time.', [], 2),
      next('Once during a pause in the next game, offer {P} your hand or mouth for a kiss. If you pick mouth, they can briefly rest a fingertip at or just inside your lips while you are both still. Release before play resumes.', ['oral']),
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
  window.EVENING = { dares, truth, choices, wilds };
  for (const [key, label] of [['feet','Foot or toe play'], ['photo','Photo prompts'], ['video','Video prompts']]) {
    if (!TAGS.some(t => t[0] === key)) TAGS.push([key,label]);
  }
})();
