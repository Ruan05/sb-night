// Slow Burn card deck. Levels: 0 Mild, 1 Flirty, 2 Hot, 3 Wild, 4 XXX.
// Optional tags let a player's hard-nos remove cards (see TAGS).
// {P} = the partner's name, {M} = the active player's name.
// c(text, tags, seconds, rule, rounds): a card with a rule leaves a "house rule" badge in the
// header for the next N rounds (default 1). Rule badges are short and use {M}/{P} the same way.
window.LEVELS = [
  { name: 'Mild', emoji: '🕯️', hue: 'mild' },
  { name: 'Flirty', emoji: '💋', hue: 'flirty' },
  { name: 'Hot', emoji: '🔥', hue: 'hot' },
  { name: 'Wild', emoji: '🌶️', hue: 'wild' },
  { name: 'XXX', emoji: '🔞', hue: 'xxx' },
];

window.TAGS = [
  ['public', 'Anything outside the bedroom / semi-public'],
  ['photos', 'Photos, videos, nudes or sexts'],
  ['toys', 'Toys and props'],
  ['role', 'Roleplay'],
  ['restraint', 'Blindfolds, ties, spanking & being in charge'],
  ['food', 'Food play'],
  ['outfits', 'Outfits & lingerie'],
  ['strip', 'Strip rules (playing without clothes)'],
  ['oral', 'Oral'],
  ['self', 'Touching yourself while they watch'],
  ['kissing', 'Kissing'],
  ['feet', 'Foot or toe play'],
  ['penetration', 'Penetrative sex'],
  ['supported-pose', 'Standing or lifted positions'],
];
// v6 setup hints for the engine: food starts excluded; media is never a setup exclusion.
window.TAG_DEFAULT_OFF = ['food'];
window.TAG_SETUP_HIDDEN = ['photos', 'photo', 'video'];

// v6 card kit. Every adult card can carry:
//   id   stable id (prefix + hash of the text), used for carried rules and the shuffle bag
//   kind 'rule' | 'dare' | 'media' | 'pose' | 'request' | 'wild' | 'tie' | 'toast'
//   both true when two-person, high-intimacy: both players confirm before any timer or rule starts
//   alt  a softer alternative one tap away (an embrace, kissing, touch over clothes)
//   when 'now' | 'pause' | 'next' (next game or turn; carried rules are always 'next')
//   n    games a carried rule lasts (rules only)
//   contact 'talk' | 'touch' | 'kiss' | 'intimate' | 'sex' (shown before Start)
// CARDKIT.finish() fills safe defaults and adds narrow tags from the wording, so an
// exclusion still catches a legacy card whose author forgot its tag.
(function () {
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const RX = {
    kissing: /\bkiss/i,
    oral: /\b(go(es)? down on|oral|69\b|suck|lick|eat (her|him|\{P\}|\{M\}) out|eats? (her|him) out|deepthroat|tongue|face-sitting|sit(s|ting)? on (his|her|your|\{P\}’s|\{M\}’s) face|rides? (his|her|your|\{P\}’s|\{M\}’s) face|mouth (on|between|only|anywhere|is))/i,
    penetration: /\b(fuck|have sex|sex (in|break|for)|seconds of sex|cowgirl|missionary|slide into|slides? in|inside (her|you|him|\{P\}|\{M\})|sitting on (his|\{P\}’s) cock|lower yourself onto|finger (her|\{P\}|\{M\})|fingers? (curl|inside)|rides? you\b|ride (him|\{P\}|\{M\})(?![’']s)|\bsex\b|riding|ridden|quickie|joined|finish inside)/i,
    strip: /\b(naked|nude|topless|bottomless|underwear only|in (your|just your) underwear|item of (your )?clothing|one item|an item|clothes off|undress|strip|commando|pantsless|everything off|bra off|panties off|cock out|top off|shirtless|boxers only|skin to skin|skin-to-skin)/i,
    photos: /\b(photo|video|film|record|nude\b|sext|selfie|clip\b|voice note|camera)/i,
    toys: /\b(toy|vibrator|remote)\b/i,
    food: /\b(feed|something sweet|ice cube|whipped|chocolate|snack|bite or sip)/i,
    feet: /\b(toes?|feet|foot|ankles?|soles)\b/i,
    self: /\b(touch(ing)? yourself|touch yourselves|stroke yourself|make yourself come|on yourself|solo show)/i,
    restraint: /\b(tied?|tying|blindfold|pin(s|ned)?\b|spank|wrists|hands behind your back|commands?|orders|in charge|at their mercy|kneel for)/i,
    role: /\b(roleplay|in character|in role|strangers?\b|fake names|therapist)/i,
    outfits: /\b(lingerie|outfit|costume|wear something)/i,
  };
  const SUPPORTED = /\b(stand(ing)?|against the wall|counter|lift|in the shower)\b/i;
  const ALT = [
    ['penetration', 'Lie together, clothed or skin to skin, and kiss slowly for the timer instead.'],
    ['oral', 'Kiss their neck, wrists and collarbone instead — nothing below the chest.'],
    ['self', 'Hold hands and tell them, in detail, what you would have done.'],
    ['toys', 'Use your fingertips over their clothes instead of the toy.'],
    ['restraint', 'Hold their hands softly instead — no holding down, no orders.'],
    ['strip', 'Clothes stay on: hold each other tightly for the timer instead.'],
    ['photos', 'Skip the camera: describe the shot you would have taken.'],
    ['feet', 'A slow hand massage instead.'],
    ['food', 'A kiss instead of anything to eat.'],
    ['kissing', 'A long hug instead, cheek to cheek.'],
  ];
  const HIGH = ['oral', 'penetration', 'restraint', 'toys', 'self'];
  const auto = t => { const s = String(t).replace(/^(Tie|Wild Card)!\s*/i, ''); const out = Object.keys(RX).filter(k => RX[k].test(s)); if (out.includes('penetration') && SUPPORTED.test(s)) out.push('supported-pose'); return out; };
  const alt = tags => (ALT.find(([k]) => tags.includes(k)) || [0, 'A long embrace instead — 20 seconds, no talking.'])[1];
  function finish(list, o = {}) {
    for (const card of list) {
      if (!card || typeof card !== 'object') continue;
      const t = card.t != null ? card.t : String(card);
      const tags = Array.from(new Set([...(card.tags || []), ...auto(t)]));
      card.tags = tags;
      if (!card.kind) card.kind = card.r ? 'rule' : (o.kind || (tags.includes('photos') && o.media !== false ? 'media' : 'dare'));
      if (card.both == null) card.both = card.kind === 'media' ? card.who === 'both' : (tags.some(k => HIGH.includes(k)) || ((o.lv || 0) >= 3 && ['dare', 'request', 'wild', 'tie'].includes(card.kind)));
      if (!card.alt) card.alt = alt(tags);
      if (!card.when) card.when = card.kind === 'rule' ? 'next' : /\bpause\b/i.test(t) ? 'pause' : 'now';
      if (!card.id) card.id = (o.prefix || card.kind) + '-' + hash(t);
      if (card.kind === 'rule' && !card.n) card.n = 1;
      if (!card.contact) card.contact = tags.includes('penetration') ? 'sex' : tags.some(k => ['oral', 'self', 'toys', 'strip'].includes(k)) ? 'intimate'
        : tags.includes('kissing') ? 'kiss' : /\b(touch|hand|hug|lap|massage|grind|rub|hold|stroke|squeeze|sit)/i.test(t) ? 'touch' : 'talk';
    }
    return list;
  }
  // A text-only card (wild or tie) that still behaves like a string for older code paths.
  const str = (t, extra) => Object.assign(new String(t), extra || {});
  window.CARDKIT = { hash, auto, alt, finish, str, RX };
})();


const c = (t, tags, sec, r, n, o) => ({ t, tags: tags || [], sec: sec || 0, r: r || null, n: n || 1, ...(o || {}) });

window.DECK = {
  truth: [
    [
      c('What was the exact moment you knew you were into {P}?'),
      c('Which of {P}’s outfits do you secretly love most?'),
      c('What’s a small thing {P} does that still gives you butterflies?'),
      c('Describe your perfect lazy Sunday with {P}, hour by hour.'),
      c('When did you last want to kiss {P} but didn’t? Where were you?'),
      c('What compliment from {P} do you replay in your head?'),
      c('Which song makes you think of {P} — and why?'),
      c('What’s your favourite photo of the two of you, and what happened just after it?'),
      c('What did you think the first time you saw {P} naked?'),
      c('Which part of {P}’s body do you stare at when they’re not looking?'),
      c('What’s the most attractive thing {P} has ever worn on a normal day?'),
      c('If you could relive one kiss with {P}, which one?'),
    ],
    [
      c('Where on {P}’s body do you love kissing most?'),
      c('What’s the most attractive thing {P} does without realising it?'),
      c('Tell {P} about a dream you had about them. Edit nothing.'),
      c('Which moment of our first time together do you remember most clearly?'),
      c('What’s something you’d like {P} to whisper to you more often?'),
      c('Rate your mood from 1 to 10 — and tell {P} what would add 2 points.'),
      c('What would you want {P} to wear (or not) tonight?', ['outfits']),
      c('What do you think about when you can’t sleep and {P} is next to you?'),
      c('When did you last get turned on by {P} in public? What set it off?'),
      c('What’s the sexiest text {P} has ever sent you?', ['photos']),
      c('Which of {P}’s moans is your favourite? Imitate it.'),
      c('What’s the first thing you look at when {P} undresses?'),
    ],
    [
      c('Describe, in one sentence, the best night we’ve ever had.'),
      c('What is one thing you want more of — and one thing you want slower?'),
      c('What’s a fantasy you’ve never said out loud? One sentence.'),
      c('Where’s the most daring place you’d want us to fool around?', ['public']),
      c('What turns you on that might surprise {P}?'),
      c('Lead or be led tonight? Explain your answer like a lawyer.'),
      c('What sound does {P} make that drives you crazy?'),
      c('What’s the first thing you want {P} to do to you when this game ends?'),
      c('How do you like to be touched when you’re already turned on? Show with your hand on the table.'),
      c('What’s the hottest thing {P} has ever done with their mouth?', ['oral']),
      c('When did you last touch yourself thinking about {P}? What were you picturing?', ['self']),
      c('Describe {P}’s body, top to bottom, like you’re selling it at an auction.'),
    ],
    [
      c('Tell {P} exactly how you want tonight to end. Be specific.'),
      c('Which fantasy of yours would you most want to try in the next month?'),
      c('Name one rule {P} must follow for the rest of the night.'),
      c('What would you want {P} to call you in bed?', ['role']),
      c('Describe your favourite position like a sports commentator.'),
      c('What have you wanted to ask {P} to try but were too shy to?'),
      c('If {P} were completely at your mercy for 10 minutes, what would you do first?', ['restraint']),
      c('Pick a toy, a prop or a piece of clothing we should add to our nights.', ['toys']),
      c('What’s the filthiest thing you’ve ever wanted {P} to say to you? Say it to them now.'),
      c('What’s your favourite way to make {P} come?'),
      c('Which time with {P} made you come the hardest? Describe it.'),
      c('Fast or slow, rough or gentle, on top or underneath — answer all four for tonight.'),
    ],
    [
      c('Describe, in graphic detail, exactly what you want {P} to do to you in the next hour.'),
      c('What’s the dirtiest fantasy about {P} you’ve never told them? All of it this time.'),
      c('Where do you want {P} to finish tonight?'),
      c('What’s the one position you could do every night with {P} and never get bored?'),
      c('Talk {P} through how you touch yourself when you’re alone — step by step.', ['self']),
      c('What do you want {P} to beg you for tonight? Make them say it.'),
      c('Rate {P}’s oral skills out of 10, then tell them exactly how to get the last point.', ['oral']),
      c('What’s something you want to try with {P} that you’ve never done with anyone?'),
      c('Which nude or video of {P} would you want most? Describe it.', ['photos']),
      c('What’s the most turned on you’ve ever been by {P}? Where were you and what happened next?'),
      c('Tell {P} the three words you most want to hear from them during sex.'),
      c('If tonight had no limits except our hard nos, what would the last 10 minutes look like?'),
    ],
  ],

  dare: [
    [
      c('Hold eye contact with {P} for the whole timer. No laughing.', [], 30),
      c('Slow-dance with {P} until the timer ends — phones down.', [], 60),
      c('Whisper three things you love about how {P} looks right now.', [], 30),
      c('Kiss {P}’s hand like it’s 1890. Make it dramatic.', [], 20),
      c('Give {P} a shoulder massage. Silence required.', [], 60),
      c('Trace a word on {P}’s back. They get three guesses.', [], 45),
      c('Forehead to forehead, breathe in sync until the timer ends.', [], 30),
      c('Give {P} the best hug of their life. Don’t let go first.', [], 30),
      c('Sit on {P}’s lap for the next 2 rounds.', [], 0, '{M} on {P}’s lap 🪑', 2),
      c('Hold {P}’s hand through the next 2 rounds — no letting go.', [], 0, '{M} holds {P}’s hand 🤝', 2),
      c('Kiss {P}’s palm, wrist and inner elbow — slowly.', [], 30),
      c('Lose your socks and jewellery. They stay off for 3 rounds.', ['strip'], 0, '{M} barefoot 🧦', 3),
    ],
    [
      c('Kiss {P}’s neck — and stop the moment they lean in.', [], 30),
      c('Sit on {P}’s lap for the whole timer. They may not use their hands.', [], 60),
      c('Text {P} what you’re planning for later — while sitting next to them.', ['photos'], 45),
      c('Kiss {P} slowly, as if it’s the first time.', [], 30),
      c('Remove one item of {P}’s clothing. Your choice.', ['strip'], 20),
      c('Nibble {P}’s ear and whisper one thing you want later.', [], 20),
      c('Run your fingertips over {P}’s skin wherever you like — above the clothes only.', [], 60),
      c('Feed {P} something sweet, then kiss the taste off their lips.', ['food'], 45),
      c('Top off — you stay topless for the next 2 rounds.', ['strip'], 0, '{M} topless 👀', 2),
      c('Kiss {P} every time it’s their turn — for the next 3 rounds.', [], 0, '{M} kisses {P} every turn 💋', 3),
      c('Give {P} a slow lap dance until the timer ends.', [], 60),
      c('{P} kisses you anywhere above the waist. You may not move.', [], 30),
      c('Pants or skirt off — underwear only below for the next 2 rounds.', ['strip'], 0, '{M} pantsless 🩲', 2),
    ],
    [
      c('Undress {P} by one item using only your teeth and one hand.', ['strip'], 60),
      c('Blindfold {P} and kiss three places they won’t predict.', ['restraint'], 60),
      c('{P} may not touch you for the whole timer. You may touch them.', [], 90),
      c('Choose where {P} lies. You’re in charge until the timer ends.', ['restraint'], 90),
      c('Kiss {P} from their collarbone down — stop when the timer does.', [], 60),
      c('Lose one item of your own clothing, as slowly as possible.', ['strip'], 30),
      c('Give {P} a massage — anywhere except where they want it most.', [], 90),
      c('Ice cube: trace a slow path wherever you like on {P}.', ['food'], 60),
      c('Suck {P}’s toes every round for the next 2 rounds.', [], 0, '{M} sucks {P}’s toes every round 🦶', 2),
      c('Underwear only — for the next 3 rounds.', ['strip'], 0, '{M} in underwear only 👀', 3),
      c('Moan out loud every time {P} speaks — next 2 rounds.', [], 0, '{M} moans when {P} talks 😩', 2),
      c('Grind on {P}’s lap until the timer ends.', [], 45),
      c('Touch {P} between their legs over their underwear. They can’t touch back.', [], 45),
      c('Send {P} an underwear photo — they choose the pose.', ['photos'], 60),
    ],
    [
      c('Command mode: give {P} three instructions. Anything they’d rather not, they skip.', ['restraint'], 90),
      c('Use one toy or prop of your choice on {P}, at their pace.', ['toys'], 90),
      c('Recreate our best night ever, starting from the first kiss.', [], 90),
      c('{P} chooses the room. No talking — only showing.', ['public'], 90),
      c('Pick a role, stay in character until the timer ends.', ['role'], 90),
      c('Put on (or take off) something {P} has been begging to see.', ['outfits'], 60),
      c('Hands tied (gently) — {P} has full control until the timer ends.', ['restraint'], 90),
      c('Ask {P} what they want most right now — then give it to them.', ['oral', 'penetration', 'self', 'toys'], 90),
      c('Naked for the next 3 rounds.', ['strip'], 0, '{M} naked 🔥', 3),
      c('Go down on {P} while they answer the next truth.', ['oral'], 0, '{M} goes down on {P} next round 👅', 1),
      c('Touch yourself while {P} watches. Eye contact the whole time.', ['self'], 60),
      c('Send {P} a nude, your angle. They delete it unless you say keep.', ['photos'], 60),
      c('Hands behind your back. {P} touches you anywhere for the timer.', ['restraint'], 60),
      c('Your hand stays between {P}’s legs for the next 2 rounds.', [], 0, '{M}’s hand between {P}’s legs ✋', 2),
    ],
    [
      c('If you both want to, go down on {P} for up to two minutes.', ['oral'], 120),
      c('Ice and heat: alternate an ice-cold fingertip and your warm mouth down {P}’s body, ten seconds a spot, ending between their legs until they pull you up.', ['oral'], 90, null, 1, { alt: 'Fingertips only, stopping at the waist.' }),
      c('{P} picks a position. Have sex in it until the timer ends.', [], 90),
      c('Edge yourself while {P} watches — say “close” and stop each time. After the second time, {P} decides whether you finish.', ['self'], 120),
      c('Photographer and model: direct {P} through five poses, each a little less dressed. The shoot ends when they are naked and pulling you in.', ['role', 'strip'], 180, null, 1, { alt: 'Five poses, all clothed, then a kiss.' }),
      c('Tie {P}’s wrists. Use your mouth anywhere you like for the timer.', ['restraint', 'oral'], 90),
      c('Use a toy on yourself while {P} watches and gives directions.', ['toys', 'self'], 90),
      c('Naked on {P}’s lap for the next 3 rounds. Their hands go anywhere.', ['strip'], 0, '{M} naked on {P}’s lap 🔥', 3),
      c('Oral on {P} every round for the next 2 rounds — 20 seconds each.', ['oral'], 0, '{M}: 20 s oral on {P} every round 🔞', 2),
      c('Wear a toy that {P} controls for the next 3 rounds.', ['toys'], 0, '{P} has the remote 🎮', 3),
      c('{P} holds an oral voucher for the rest of the game: 60 seconds, cashed in only when you both want it.', ['oral'], 0, '{P}’s oral voucher 🎟️', 6),
      c('Film 15 seconds of us. Delete it together unless you both say keep.', ['photos'], 30),
      c('Touch yourself until {P} says stop. They direct every move.', ['self'], 90),
      c('Climb on {P} and grind skin to skin until the timer ends.', ['strip'], 90),
    ],
  ],

  // Would you rather: [option A, option B, tags?]
  wyr: [
    [
      ['Breakfast in bed', 'Midnight snack in bed'],
      ['Weekend at a beach house', 'Weekend in a snowy cabin'],
      ['Long slow kisses', 'Lots of quick surprise kisses'],
      ['A love letter', 'A love song'],
      ['Cuddle for an hour', 'Dance in the kitchen'],
      ['Hold hands everywhere', 'Steal glances across the room'],
      ['Be big spoon', 'Be little spoon'],
      ['Sunrise together', 'Sunset together'],
      ['A massage', 'A bath drawn for you'],
      ['Kissed on the forehead', 'Kissed on the neck'],
      ['Matching tattoos', 'Matching rings — oh wait 💍'],
      ['Skinny-dipping at night', 'Sleeping under the stars'],
    ],
    [
      ['Be kissed on the neck', 'Be kissed on the lips'],
      ['Shower together', 'Bath together'],
      ['Undress each other', 'Watch each other undress'],
      ['Morning romance', 'Late-night romance'],
      ['Lights on', 'Candles only'],
      ['A flirty text all day long', 'One very explicit text at 4pm', ['photos']],
      ['Lap dance given', 'Lap dance received'],
      ['Sleep naked every night', 'Never wear underwear on date night'],
      ['Make out in the car', 'Make out in the lift'],
      ['Ear nibbled', 'Neck bitten'],
      ['Be undressed slowly', 'Have your clothes torn off'],
      ['Lingerie on them', 'Nothing on them', ['outfits']],
    ],
    [
      ['Be in charge', 'Be at their mercy', ['restraint']],
      ['Slow and teasing', 'Fast and hungry'],
      ['Blindfolded', 'Hands tied', ['restraint']],
      ['Silent and intense', 'Loud and playful'],
      ['Couch', 'Kitchen counter'],
      ['Teased for 20 minutes', 'Surprised with no warning'],
      ['Shower sex', 'Bath sex'],
      ['Give oral', 'Receive oral', ['oral']],
      ['Watch them touch themselves', 'Be watched touching yourself', ['self']],
      ['Spanked', 'Doing the spanking', ['restraint']],
      ['Morning quickie', 'All-night marathon'],
      ['Mirror sex', 'Sex in the dark'],
    ],
    [
      ['Dirty talk', 'Total silence'],
      ['A toy for you', 'A toy for me', ['toys']],
      ['Hotel room', 'Our own bed, all day', ['public']],
      ['Roleplay strangers at a bar', 'Roleplay a boss and new assistant', ['role']],
      ['Mirror in front of us', 'Lights off completely'],
      ['Wake me up with it', 'Keep me up all night'],
      ['From behind', 'Face to face', ['penetration']],
      ['On top', 'Underneath'],
      ['Edged for an hour', 'Three quick ones'],
      ['A nude from them every day', 'A dirty voice note every night', ['photos']],
      ['Tied to the bed', 'Doing the tying', ['restraint']],
      ['Rough', 'Worshipped'],
    ],
    [
      ['69', 'Taking turns', ['oral']],
      ['Come first', 'Make them come first'],
      ['Finish inside', 'Finish on'],
      ['Riding', 'Being ridden'],
      ['Film it together', 'Just a mirror', ['photos']],
      ['Face-sitting', 'Deep and slow on your back', ['oral']],
      ['Begging', 'Being begged'],
      ['A vibrator during sex', 'Fingers during sex', ['toys']],
      ['Pinned down', 'Doing the pinning', ['restraint']],
      ['Quiet so the neighbours can’t hear', 'Loud, who cares'],
      ['Every room in the house tonight', 'One bed, three rounds'],
      ['Watch yourselves in the mirror', 'Blindfold on throughout', ['restraint']],
    ],
  ],

  // Match-up ideas: both vote Yes / Maybe / No; only mutual Yes is revealed.
  match: [
    [
      c('A no-phones date night this week'),
      c('A long bath together'),
      c('Slow-dancing in the living room tonight'),
      c('Giving each other full-body massages'),
      c('A weekend away, just us'),
      c('Making out like teenagers on the couch'),
      c('Sleeping naked tonight', ['strip']),
      c('A picnic that ends in the bedroom'),
    ],
    [
      c('Sexting each other during the day', ['photos']),
      c('Showering together tonight'),
      c('Lingerie / underwear show for each other', ['outfits']),
      c('Making out somewhere slightly risky', ['public']),
      c('A massage that “accidentally” goes further'),
      c('A strip tease (one performs, one watches)', ['strip']),
      c('Leaving love bites'),
      c('A naked dinner at home', ['strip']),
    ],
    [
      c('A blindfold', ['restraint']),
      c('Trying a brand new position'),
      c('One of us is fully in charge for a night', ['restraint']),
      c('Dirty talk'),
      c('Using a mirror'),
      c('Whipped cream or chocolate', ['food']),
      c('Oral as a warm-up every time this week', ['oral']),
      c('Spanking', ['restraint']),
    ],
    [
      c('Light bondage (wrists)', ['restraint']),
      c('A toy we pick together', ['toys']),
      c('A roleplay night with costumes', ['role', 'outfits']),
      c('A hotel night with zero plans', ['public']),
      c('A tasteful photo shoot, just for us', ['photos']),
      c('Edging / tease and denial'),
      c('Watching each other touch ourselves', ['self']),
      c('Sex in the shower'),
    ],
    [
      c('Filming ourselves — kept or deleted together', ['photos']),
      c('A whole night of 69', ['oral']),
      c('Face-sitting', ['oral']),
      c('A remote-control toy worn on a date', ['toys', 'public']),
      c('Finishing on each other'),
      c('Tying one of us to the bed', ['restraint']),
      c('Mutual masturbation, side by side', ['self']),
      c('A “yes day”: one of us says yes to every request (hard nos still apply)'),
      c('Morning sex, every day for a week'),
      c('Sex in every room of the house'),
    ],
  ],

  // Dice: action × place, seconds by level
  dice: {
    act: [
      ['Kiss', 'Hug', 'Stroke', 'Whisper to', 'Breathe on', 'Trace'],
      ['Kiss', 'Nibble', 'Caress', 'Breathe on', 'Lick', 'Massage'],
      ['Kiss', 'Lick', 'Nibble', 'Suck', 'Tease', 'Massage'],
      ['Kiss', 'Lick', 'Tease', 'Suck', 'Worship', 'Your choice on'],
      ['Suck', 'Lick', 'Worship', 'Grind on', 'Stroke', 'Use your tongue on'],
    ],
    place: [
      ['{P}’s hand', '{P}’s cheek', '{P}’s forehead', '{P}’s shoulder', '{P}’s hair', '{P}’s back'],
      ['{P}’s neck', '{P}’s ear', '{P}’s lips', '{P}’s collarbone', '{P}’s wrist', '{P}’s lower back'],
      ['{P}’s neck', '{P}’s chest', '{P}’s stomach', '{P}’s inner thigh', '{P}’s hips', '{P}’s ears'],
      ['{P}’s inner thigh', '{P}’s chest', 'anywhere on {P}', '{P}, below the belt', 'wherever {P} points', 'wherever you like on {P}'],
      ['between {P}’s legs', '{P}’s nipples', '{P}’s inner thigh', 'anywhere on {P}', 'wherever {P} points', '{P}’s ass'],
    ],
    sec: [20, 30, 45, 60, 60],
  },

  // Send-a-dare: the active player ({M}) picks one of three for their partner, who does it to {M}.
  send: [
    [
      c('Tell {M} the best thing about them, slowly.', [], 30),
      c('Give {M} a foot or hand rub.', [], 30),
      c('Serenade {M} with any love song — one verse.', [], 30),
      c('Kiss {M} on the forehead and say goodnight like it’s 1950.', [], 20),
      c('Compliment {M} in your best movie-star voice.', [], 20),
      c('Let {M} pick your next song and dance to it.', [], 45),
      c('Brush {M}’s hair or stroke their head until the timer ends.', [], 45),
      c('Kiss {M} on every knuckle of one hand.', [], 30),
      c('Feed {M} a snack, slowly, like a waiter in love.', ['food'], 30),
      c('Sit on the floor at {M}’s feet for the next 2 rounds.', [], 0, '{P} at {M}’s feet 🐾', 2),
      c('Hug {M} from behind and sway until the timer ends.', [], 30),
      c('Call {M} “my love” every time you speak for the next 2 rounds.', [], 0, '{P} calls {M} “my love” 💛', 2),
    ],
    [
      c('Kiss {M} anywhere above the collar — your choice.', [], 30),
      c('Take off one item of your clothing for {M}.', ['strip'], 20),
      c('Give {M} a lap dance for the whole timer.', [], 45),
      c('Whisper your favourite memory of {M} in their ear.', [], 30),
      c('Kiss {M} — lips only, no hands.', [], 30),
      c('Send {M} a flirty text while sitting next to them.', ['photos'], 45),
      c('Let {M} take off one thing you’re wearing — teeth only.', ['strip'], 45),
      c('Kiss {M}’s neck until they make a sound.', [], 45),
      c('Run your hands under {M}’s top for the whole timer.', [], 45),
      c('Play the next 2 rounds topless for {M}.', ['strip'], 0, '{P} topless for {M} 👀', 2),
      c('Kiss {M} every time they score — next 2 rounds.', [], 0, '{P} kisses {M} per point 💋', 2),
      c('Sit across {M}’s lap, facing them, until the timer ends.', [], 60),
    ],
    [
      c('Undress {M} completely, slowly.', ['strip'], 60),
      c('Kiss your way down {M}’s body.', [], 60),
      c('Do what {M} whispers to you — one request.', ['oral', 'penetration', 'self', 'toys'], 60),
      c('Be blindfolded while {M} does what they like — lift it off any time; “red” stops everything.', ['restraint'], 60),
      c('Massage {M} with oil — full body.', [], 90),
      c('Show {M} exactly how you like to be touched.', [], 60),
      c('Underwear only for the next 3 rounds — {M}’s orders.', ['strip'], 0, '{P} in underwear for {M} 👀', 3),
      c('Suck {M}’s fingers, one by one, slowly.', ['oral'], 45),
      c('Lick a line from {M}’s belly button to their waistband.', ['oral'], 30),
      c('Grind on {M} until they beg you to stop.', [], 60),
      c('Send {M} an underwear photo — {M} picks the pose.', ['photos'], 60),
      c('Kiss {M}’s inner thighs and stop just short, every round for 2 rounds.', [], 0, '{P} teases {M}’s thighs every round 😈', 2),
    ],
    [
      c('Use your hands on {M} exactly the way they show you until the timer ends.', [], 90),
      c('Let {M} tie your wrists for the next 2 rounds.', ['restraint'], 0, '{P}’s wrists tied 🎀', 2),
      c('Use a toy on {M} — they control the speed.', ['toys'], 90),
      c('Let {M} describe a fantasy in one sentence — then act it out, your interpretation.', ['role'], 90),
      c('Get on your knees and let {M} give the orders.', ['restraint'], 90),
      c('Strip for {M} to a song of their choice.', ['strip'], 90),
      c('Go down on {M} until the timer ends.', ['oral'], 60),
      c('Naked for the next 3 rounds, at {M}’s service.', ['strip'], 0, '{P} naked, at {M}’s service 🔥', 3),
      c('Touch yourself for {M}. They watch, you don’t stop until the timer does.', ['self'], 60),
      c('Send {M} a nude of their choosing — kept only if you say so.', ['photos'], 60),
      c('Hands behind your back while {M} uses you for the timer — “yellow” slows them, “red” stops.', ['restraint'], 90),
      c('Use your mouth on {M} while they answer the next truth.', ['oral'], 0, '{P}’s mouth on {M} next round 👅', 1),
    ],
    [
      c('Go down on {M} slowly while they hold your hand and guide you. Stop when they squeeze twice.', ['oral'], 120, null, 1, { alt: 'Kiss their inner wrists and neck while they hold your hand.', both: true }),
      c('Make {M} finish any way they ask.', ['oral', 'penetration', 'self', 'toys'], 0),
      c('Room service: {M} ordered you. Knock, flirt at the door and wait to be invited in — stay in character until the first kiss turns serious.', ['role'], 180, null, 1, { alt: 'Play the doorway flirt, then a goodnight kiss.' }),
      c('{M} picks the position. You do all the work for the timer.', [], 90),
      c('Run a toy over {M} and switch it off each time they say “close”. Twice. The third time, they decide.', ['toys'], 120),
      c('Wear a toy for the next 3 rounds; {M} gets one ten-second buzz at the start of each.', ['toys'], 0, '{M} has {P}’s remote 🎮', 3),
      c('Oral on {M} for 20 seconds every round — next 2 rounds.', ['oral'], 0, '{P}: 20 s oral on {M} every round 🔞', 2),
      c('Film 15 seconds of you pleasing {M}. Delete together unless you both say keep.', ['photos'], 30),
      c('Lie back and touch yourself while {M} lies beside you whispering what to do next. Stop when they kiss you.', ['self'], 90),
      c('Let {M} tie your hands with something you can slip out of and do what they like — “yellow” slows, “red” stops.', ['restraint'], 120),
      c('Naked and on call for {M} for the next 3 rounds — anything they ask, 10 seconds at a time, and you can answer “not that” to any request.', ['strip'], 0, '{P} naked & on call for {M} 🔞', 3),
      c('Use a toy on yourself while {M} watches and directs.', ['toys', 'self'], 90),
    ],
  ],

  // Wild Card events: every 4th round, for BOTH players. No names; badges count rounds.
  wild: [
    [
      c('Wild Card! Swap one item of clothing with each other.', [], 30),
      c('Wild Card! 60-second make-out break — no hands below the neck.', [], 60),
      c('Wild Card! Both whisper your favourite thing about the other.', [], 30),
      c('Wild Card! Play the next 2 rounds holding hands.', [], 0, 'Holding hands 🤝', 2),
      c('Wild Card! Kiss for 10 seconds every time someone scores — next 2 rounds.', [], 0, 'Score = 10 s kiss 💋', 2),
      c('Wild Card! Swap seats — and sit as close as humanly possible.', [], 20),
    ],
    [
      c('Wild Card! Both lose one item of clothing.', ['strip'], 20),
      c('Wild Card! Next 2 rounds are played skin to skin.', [], 0, 'Skin to skin 🔥', 2),
      c('Wild Card! 90-second make-out break, hands anywhere above the waist.', [], 90),
      c('Wild Card! Both topless for the next 2 rounds.', ['strip'], 0, 'Both topless 👀', 2),
      c('Wild Card! Each of you sends the other one flirty text — right now.', ['photos'], 45),
      c('Wild Card! Lap swap: one round on each other’s lap.', [], 0, 'Lap-sitting 🪑', 2),
    ],
    [
      c('Wild Card! Both play the next 3 rounds in underwear only.', ['strip'], 0, 'Underwear only 👀', 3),
      c('Wild Card! Shower break — 3 minutes together, then back to the game.', ['strip'], 180),
      c('Wild Card! Each of you names one rule the other must follow next round.', [], 0, 'Your partner’s rule 📜', 1),
      c('Wild Card! Grind on each other until the timer ends.', [], 60),
      c('Wild Card! Blindfold each other for the next round.', ['restraint'], 0, 'Blindfolds on 🙈', 1),
      c('Wild Card! Kiss each other’s bodies — top to bottom — 30 seconds each.', [], 60),
    ],
    [
      c('Wild Card! Both naked for the next 3 rounds.', ['strip'], 0, 'Both naked 🔥', 3),
      c('Wild Card! 2-minute oral break — the lower roll goes first.', ['oral'], 120),
      c('Wild Card! Hands anywhere, both of you, for the timer.', ['oral', 'penetration', 'self', 'toys'], 90),
      c('Wild Card! Touch yourselves side by side and watch each other.', ['self'], 60),
      c('Wild Card! Every point scored in the next 2 rounds = 10 seconds of mouth, scorer’s choice.', ['oral'], 0, 'Point = 10 s mouth 👅', 2),
      c('Wild Card! Toy break — one toy, both of you, 90 seconds.', ['toys'], 90),
    ],
    [
      c('Wild Card! 3-minute sex break — the higher scorer picks the position.', [], 180),
      c('Wild Card! 69 for 60 seconds, then back to it.', ['oral'], 60),
      c('Wild Card! Both naked for the rest of the game; hands go anywhere, anytime.', ['strip'], 0, 'Naked, hands free 🔞', 6),
      c('Wild Card! Start each of the next 2 rounds with 20 seconds of sex, one of you in the other’s lap — then apart again.', ['penetration'], 0, '20 s of sex to start each round 🔞', 2, { alt: 'Start each round with a 20-second lap kiss.' }),
      c('Wild Card! Edge each other at the same time. First to break loses a point.', [], 120),
      c('Wild Card! Film 20 seconds of the two of you. Delete together unless you both say keep.', ['photos'], 30),
    ],
  ],

  cuddle: 'Cuddle card: lie down together, foreheads touching, and tell each other one thing you loved about tonight. 💛',
};

// Gender-specific explicit layer for a man/woman couple (used only when both players pick a sex and they differ).
// Keys: the doer’s sex. {M} = the doer, {P} = the partner. Card rules work the same as above.
// places are keyed by the TARGET’s sex (the person being touched).
window.SEXED = {
  dare: {
    2: {
      m: [
        c('Unhook {P}’s bra with one hand and kiss every inch you uncover.', ['strip'], 45),
        c('Kiss down {P}’s stomach to her panties and breathe on her through the fabric.', [], 45),
        c('Slide your hand inside {P}’s panties — fingertips only, slow circles.', [], 45),
        c('Suck {P}’s nipples, one each, until the timer ends.', ['oral'], 45),
        c('Press {P} against the wall and grind into her until she moans.', [], 45),
        c('Spank {P}’s bare ass five times — she counts out loud.', ['restraint'], 20),
        c('Boxers only for the next 2 rounds — {P} palms you whenever she likes.', ['strip'], 0, '{M} in boxers, {P}’s hands free 😈', 2),
        c('Kiss {P}’s breasts every time it’s her turn — next 2 rounds.', [], 0, '{M} kisses {P}’s breasts each turn 💋', 2),
      ],
      f: [
        c('Unzip {P} with your teeth and rub him through his underwear until he’s hard.', ['strip'], 45),
        c('Kiss down {P}’s chest to his waistband and breathe on him through the fabric.', [], 45),
        c('Straddle {P} in your underwear and grind on his lap until the timer ends.', ['strip'], 45),
        c('Lick and bite {P}’s nipples while your hand rubs him over his pants.', ['oral'], 30),
        c('Take {P}’s hand and put it exactly where you want it.', [], 30),
        c('Bra off — topless for the next 2 rounds, and he may touch whenever he likes.', ['strip'], 0, '{M} topless, {P}’s hands free 👀', 2),
        c('Bend over in front of {P}, take your panties off slowly, and hand them to him.', ['strip'], 30),
        c('Keep your hand on {P}’s crotch for the next 2 rounds.', [], 0, '{M}’s hand on {P} ✋', 2),
      ],
    },
    3: {
      m: [
        c('Go down on {P} — lick her clit slowly until the timer ends.', ['oral'], 60),
        c('Finger {P} with two fingers while she sets the pace.', [], 60),
        c('Eat {P} out while she holds your head exactly where she wants it.', ['oral'], 60),
        c('Bend {P} over the couch and tease her with your cock — no entry yet.', [], 45),
        c('Send {P} a photo of how hard you are right now.', ['photos'], 60),
        c('Cock out for the next 2 rounds — {P} may stroke it whenever she likes.', ['strip'], 0, '{M}’s cock out, {P}’s toy 🍆', 2),
        c('Use a vibrator on {P}’s clit while you kiss her neck.', ['toys'], 60),
        c('Lick {P} from behind while she’s on all fours.', ['oral'], 60),
        c('Suck {P}’s toes and kiss up her legs every round for the next 2 rounds.', [], 0, '{M} worships {P}’s legs 🦶', 2),
        c('Stroke yourself for {P} while she tells you how.', ['self'], 60),
      ],
      f: [
        c('Suck {P}’s cock for 30 seconds — eye contact the whole time.', ['oral'], 30),
        c('Stroke {P} slowly with lube or spit. Stop if he gets too close.', [], 60),
        c('Lick {P} from base to tip five times, painfully slowly.', ['oral'], 30),
        c('Sit on {P}’s face until the timer ends.', ['oral'], 60),
        c('Send {P} a topless photo — or a 10-second video of you touching yourself.', ['photos'], 60),
        c('Topless on {P}’s lap for the next 2 rounds, his hands on your breasts.', ['strip'], 0, '{M} topless on {P}’s lap 🔥', 2),
        c('Rub your breasts against {P}’s cock — no hands.', [], 45),
        c('Touch yourself in front of {P} with your legs open. He only watches.', ['self'], 60),
        c('Keep a hand on {P}’s cock for the next 2 rounds — slow strokes on his turns.', [], 0, '{M}’s hand on {P}’s cock 🍆', 2),
        c('Take his balls in your mouth while you stroke him.', ['oral'], 45),
      ],
    },
    4: {
      m: [
        c('Take {P} from behind on the bed, starting slow. She calls “harder” or “slower”, and “stop” means stop.', ['penetration'], 60),
        c('Lay {P} back with her knees open and eat her out — slow, then steady once she starts pushing into you. Stop when she comes or the timer ends.', ['oral'], 120),
        c('Missionary, your weight on your forearms and your mouth on her neck. Slow and deep, and faster only if she pulls you in.', ['penetration'], 90),
        c('If she wants it, hold {P}’s wrists above her head with one hand while you fuck her. She can pull free any time; “red” stops.', ['restraint', 'penetration'], 60),
        c('Make {P} come with your fingers and tongue before the next round starts.', ['oral'], 0),
        c('Film 15 seconds of you fucking {P}. Delete it together unless you both say keep.', ['photos'], 30),
        c('Bend {P} over the bed, spank her twice — only as hard as she asks — then fuck her until the timer ends.', ['restraint', 'penetration'], 45),
        c('When you finish tonight, finish exactly where {P} tells you — and she can always say “not yet”.', [], 0),
        c('Next 2 rounds: {P} rides your face for 10 seconds at the start of each.', ['oral'], 0, '{P} sits on {M}’s face every round 🔞', 2),
        c('Next 2 rounds: at the start of each, {P} sits on your lap and rides you for 20 seconds, then back to her seat.', ['penetration'], 0, '{P} rides {M} 20 s each round 🔞', 2, { alt: 'She sits in your lap for a 20-second kiss.' }),
        c('Lie back and pull {P} up to kneel over your mouth, facing the headboard. She rocks at her own pace and lifts off to stop.', ['oral'], 90),
        c('Lift {P} onto the counter and fuck her, her legs around you — she says “down” to stop.', ['penetration', 'supported-pose'], 60),
      ],
      f: [
        c('Take {P} as deep as feels good to you, slowly, for 30 seconds — come up whenever you want.', ['oral'], 30),
        c('Oil your soles and stroke {P} with your feet while he lies back — slow, until he asks you to stop or climb on.', ['feet'], 90, null, 1, { alt: 'Rest your feet on his thighs while he massages them.' }),
        c('Ride {P} cowgirl — grind slow, then bounce hard for the last 20 seconds.', [], 90),
        c('Get on all fours with your chest low and let {P} take you from behind. Reach back to slow him, or say “stop”.', ['penetration'], 60),
        c('Kneel between his legs and kiss, lick and suck his balls while you stroke him slowly, until the timer ends.', ['oral'], 60),
        c('When {P} finishes tonight, he chooses where — anywhere you have said yes to.', [], 0),
        c('Next 2 rounds: suck {P} for 10 seconds at the start of each.', ['oral'], 0, '{M} sucks {P} every round 🔞', 2),
        c('Film 15 seconds of you sucking {P}. Delete it together unless you both say keep.', ['photos', 'oral'], 30),
        c('Tie {P}’s hands loosely above his head and ride his face at your rhythm. He taps your thigh twice if he needs a break.', ['restraint', 'oral'], 90),
        c('Next 2 rounds: at the start of each, sit on {P}’s lap and ride him for 20 seconds, then back to your seat.', ['penetration'], 0, '{M} rides {P} 20 s each round 🔞', 2, { alt: 'Sit in his lap for a 20-second kiss.' }),
        c('Use a vibrator on yourself while you suck him.', ['toys', 'oral'], 90),
        c('Lie back, legs open, and make yourself come while {P} watches.', ['self'], 120),
      ],
    },
  },
  // Send-a-dare, keyed by the DOER’s sex (the partner who receives the pick). {P} = the sender.
  send: {
    2: {
      m: [
        c('Take {P}’s top off and kiss her breasts until the timer ends.', ['strip'], 45),
        c('Rub {P} through her panties while you kiss her.', [], 45),
        c('Boxers only for the next 2 rounds — her orders.', ['strip'], 0, '{M} in boxers for {P} 😈', 2),
        c('Kneel and kiss up {P}’s inner thighs, stopping at her panties.', [], 45),
        c('Let {P} put your hand wherever she wants it.', [], 30),
        c('Spank {P} gently, then kiss where you spanked.', ['restraint'], 30),
      ],
      f: [
        c('Rub {P} over his pants until he’s rock hard.', [], 45),
        c('Bra off for {P} — topless for the next 2 rounds.', ['strip'], 0, '{M} topless for {P} 👀', 2),
        c('Straddle {P} in your underwear and grind slowly.', ['strip'], 45),
        c('Let {P} take your panties off with his teeth.', ['strip'], 45),
        c('Kiss down {P}’s stomach to his waistband — and stay there.', [], 45),
        c('Guide {P}’s hand inside your panties. You set the pace.', [], 45),
      ],
    },
    3: {
      m: [
        c('Eat {P} out until the timer ends — she sets the pace.', ['oral'], 60),
        c('Finger {P} slowly while she tells you faster or slower.', [], 60),
        c('Stroke yourself for {P}. She watches, you stop when she says.', ['self'], 60),
        c('Suck {P}’s nipples while your hand works between her legs.', ['oral'], 60),
        c('Send {P} a photo of your cock — her angle.', ['photos'], 60),
        c('Cock out for the next 2 rounds — {P} plays with it whenever she likes.', ['strip'], 0, '{M}’s cock out for {P} 🍆', 2),
      ],
      f: [
        c('Suck {P}’s cock until the timer ends — he watches you.', ['oral'], 60),
        c('Stroke {P} with oil while he lies back and does nothing.', [], 60),
        c('Touch yourself for {P}, legs open, until he says stop.', ['self'], 60),
        c('Ride {P}’s thigh while he holds your hips, until the timer ends.', [], 60, null, 1, { alt: 'Sit on his lap and kiss him.' }),
        c('Send {P} a nude — he picks the pose.', ['photos'], 60),
        c('Topless on {P}’s lap for the next 2 rounds, his hands wherever he likes.', ['strip'], 0, '{M} topless on {P} 🔥', 2),
      ],
    },
    4: {
      m: [
        c('Fuck {P} in the position she chooses until the timer ends.', [], 90),
        c('Eat {P} out until she comes. No time limit.', ['oral'], 0),
        c('Fuck {P} from behind while she uses a vibrator on her clit.', ['toys'], 90),
        c('Make {P} come with your fingers, then lick them clean.', [], 0),
        c('Next 2 rounds: {P} sits on your face at the start of each round.', ['oral'], 0, '{P} on {M}’s face every round 🔞', 2),
        c('Lie back — {P} rides you however she wants until the timer ends.', [], 90),
      ],
      f: [
        c('Ride {P} until the timer ends — he doesn’t move.', [], 90),
        c('Suck {P} until he comes, unless he tells you to stop and ride him instead.', ['oral'], 0),
        c('Bend over for {P}. He fucks you from behind until the timer ends.', [], 90),
        c('Deepthroat {P} three times, then climb on.', ['oral'], 60),
        c('Next 2 rounds: suck {P} for 10 seconds at the start of each round.', ['oral'], 0, '{M} sucks {P} every round 🔞', 2),
        c('Let {P} finish on you, wherever he likes.', [], 0),
      ],
    },
  },
  // Dice places by the TARGET’s sex
  places: {
    2: { f: ['{P}’s breasts', '{P}’s nipples', '{P}’s ass', '{P}’s inner thigh'], m: ['{P}’s nipples', '{P}’s ass', '{P} through his underwear', '{P}’s inner thigh'] },
    3: { f: ['{P}’s breasts', '{P}’s nipples', '{P}’s ass', '{P}’s clit', '{P}’s pussy', '{P}’s inner thigh'], m: ['{P}’s cock', '{P}’s balls', '{P}’s nipples', '{P}’s ass', 'the tip of {P}’s cock', '{P}’s inner thigh'] },
    4: { f: ['{P}’s clit', '{P}’s pussy', '{P}’s nipples', '{P}’s ass', '{P}’s breasts', 'between {P}’s legs'], m: ['{P}’s cock', '{P}’s balls', 'the tip of {P}’s cock', '{P}’s nipples', '{P}’s ass', 'the base of {P}’s cock'] },
  },
};

// ===================== v6 expansion =====================
// Same families and tags as Hot Moves, worded for rounds. {M} = the active player, {P} = the partner.
(function () {
  const V6_DARE4 = [
    c("69 lying on your sides so nobody carries weight. Whoever stops first to moan gives the next 30 seconds solo.", ["oral"], 120, null, 1, { alt: "Lie head to toe and kiss each other’s ankles and calves instead.", both: true }),
    c("Take turns: 30 seconds of your mouth on {P}, then 30 of theirs on you. Three swaps, then finish with one long kiss.", ["oral","kissing"], 180, null, 1, { alt: "Take turns kissing each other’s neck, 30 seconds each.", both: true }),
    c("{P} lies back and may only say “slower”, “there” or “more”. Use your mouth on them and obey every word until the timer ends.", ["oral","restraint"], 90, null, 1, { alt: "Same three words, but kisses on their neck and chest.", both: true }),
    c("Edge of the bed: {P} lies at the edge, you kneel or stand between their legs. Sex for 60 seconds, then swap places if you both want.", ["penetration","supported-pose"], 120, null, 1, { alt: "Same position, fully clothed: kiss and hold each other.", both: true }),
    c("Draw a card from the pose deck or let {P} name a position. Have sex in it for 60 seconds, then switch to your favourite for the last 30.", ["penetration"], 90, null, 1, { alt: "Hold the pose clothed and kiss for the timer.", both: true }),
    c("Lie face to face on your sides, legs tangled, and have sex slowly — no speeding up allowed. Stop at the timer with a kiss.", ["penetration","kissing"], 90, null, 1, { alt: "Lie face to face, legs tangled, and just kiss.", both: true }),
    c("Intimacy break: put the cards down. Lie skin to skin and have slow sex with no goal — nobody finishes, nobody speeds up — until the timer ends.", ["penetration","strip"], 180, null, 1, { alt: "Pause and lie together under a blanket for the timer.", both: true }),
    c("Put the cards down for five minutes, lights low, anything you both want. At the halfway beep, each says “keep going” or “change”.", [], 300, null, 1, { alt: "Five minutes of cuddling, lights low.", both: true }),
    c("Cards down. Take turns choosing the next 60 seconds: one chooses, the other says yes or offers something else. Two turns each.", [], 240, null, 1, { alt: "Take turns choosing where to be kissed.", both: true }),
    c("Sit facing each other, legs tangled. Touch yourselves at the same time, eyes open. Whoever looks away first describes what they were picturing.", ["self"], 90, null, 1, { alt: "Hold eye contact for 60 seconds, holding hands.", both: true }),
    c("Lie side by side. Each puts the other’s hand on yourself and keeps your hand over theirs to set the rhythm. Swap who leads after 45 seconds.", ["self"], 90, null, 1, { alt: "Guide their hand over your clothes instead.", both: true }),
    c("Solo show: sit across the room and touch yourself while {P} watches and may not touch. They may ask for one change.", ["self"], 60, null, 1, { alt: "Across the room, undo one button slowly while they watch.", both: true }),
    c("Edge {P} three times with your hand. At each “close”, stop, count to ten and kiss their neck. After the third they choose: finish now or save it.", ["kissing"], 0, null, 1, { alt: "Kiss their neck and stop three times before their lips.", both: true }),
    c("With your hand resting on {P}’s thigh, talk them through exactly what you will do to them after this round — every step, slowly.", [], 60, null, 1, { alt: "Tell them the plan for a perfect date instead.", both: true }),
    c("Give {P} three commands, one at a time: where their hands go, where their mouth goes, then where their body goes. They can answer “not that” and you give another.", ["restraint"], 90, null, 1, { alt: "Three requests instead: a kiss, a hug, a slow dance.", both: true }),
    c("{P} narrates and you obey: they tell you what to do to yourself, step by step, until the timer ends. You can say “pass” on any step.", ["self","restraint"], 90, null, 1, { alt: "They narrate a massage you give them instead.", both: true }),
    c("Whisper the dirtiest sentence you can about {P}’s body into their ear. Then do the first thing you described for 30 seconds.", [], 45, null, 1, { alt: "Whisper it, then kiss them instead of doing it.", both: true }),
    c("Worship {P} from the top down: neck, collarbones, chest, stomach, hips — five kisses each. Stop at the hips and look up.", ["kissing"], 120, null, 1, { alt: "Five kisses on the neck and shoulders only.", both: true }),
    c("Rub oil into {P}’s feet, kiss each toe, then slide your mouth slowly up the inside of one leg. Stop at the top of the thigh.", ["feet","kissing"], 120, null, 1, { alt: "A plain foot rub, no kissing.", both: true }),
    c("Hold {P}’s jaw gently and kiss, lick and lightly bite their neck from ear to shoulder, both sides. They say if it is too much.", ["kissing","oral"], 60, null, 1, { alt: "Soft neck kisses only, no biting.", both: true }),
    c("{P} lies face down. Kiss down their spine, squeeze and kiss their ass, and end with your mouth on the backs of their thighs.", ["kissing","oral"], 90, null, 1, { alt: "A back massage over their shirt.", both: true }),
    c("Toy on {P}, your hand, their numbers: they call “one”, “two” or “three” for the speed and you follow it until the timer ends.", ["toys"], 90, null, 1, { alt: "Same numbers, your fingertips over their clothes.", both: true }),
    c("Run a vibrator over {P}’s nipples, inner thighs and between their legs — ten seconds a spot, five spots. They choose the last one.", ["toys"], 60, null, 1, { alt: "Trace the same five spots with a fingertip.", both: true }),
    c("Shower together: soap {P} with your hands only, every inch, slowly, ending between their legs. They keep their hands on the wall rail or your shoulders.", ["strip"], 300, null, 1, { alt: "Wash each other’s hair instead.", both: true }),
    c("Bath: sit behind {P} in the tub and touch them under the water until they finish or ask you to stop. Then lie back together.", ["strip"], 300, null, 1, { alt: "Sit behind them in the bath and just hold them.", both: true }),
    c("Strangers at a bar: give yourselves fake names, flirt for one minute, then “take them home” — kiss and undress them as if it were the first time.", ["role","strip","kissing"], 180, null, 1, { alt: "Play the flirting minute, then a goodnight kiss.", both: true }),
    c("Massage therapist: {P} lies down for a “professional” massage that slowly stops being professional. Stay in character until they break and ask for more.", ["role"], 180, null, 1, { alt: "A real, professional massage — it stays professional.", both: true }),
    c("Long trip apart: act out coming home to {P} — the door, the first kiss, clothes on the floor. Stop when you are both naked.", ["role","strip","kissing"], 120, null, 1, { alt: "Act out the door and the first kiss, then stop.", both: true }),
    c("Take charge: hold {P}’s wrists lightly above their head with one hand and do what you like with the other. “Yellow” slows you down, “red” stops everything.", ["restraint"], 90, null, 1, { alt: "Hold their hands, fingers laced, while you kiss them.", both: true }),
    c("Kneel for {P}. For the timer they decide where your mouth goes; you may only answer “yes” or “red”. Red ends it at once with a hug.", ["restraint","oral"], 90, null, 1, { alt: "Kneel and kiss only their hands, as they direct.", both: true }),
    c("Tie {P}’s wrists with something soft they can slip out of. Tease everywhere except where they want it for 60 seconds, then give them exactly that for 30.", ["restraint"], 90, null, 1, { alt: "No tie: they keep their hands behind their head by choice.", both: true }),
    c("Ask {P} how they want to finish — your hand, your mouth or a toy — do exactly that, then cuddle.", ["oral","toys"], 0, null, 1, { alt: "Ask how they want to be held, and hold them that way.", both: true }),
    c("Race to finish: touch yourselves face to face. The first to finish owes the other their choice of finish afterwards.", ["self"], 0, null, 1, { alt: "Kiss race instead: the first to pull away owes a massage.", both: true }),
  ];
  const V6_SX3m = [
    c("Kneel between {P}’s knees. Kiss up each inner thigh, then lick her clit in slow circles. Ask “softer or firmer?” once. Stop at the timer or when she pulls you up.", ["oral","kissing"], 90, null, 1, { alt: "Kiss up her inner thighs over her clothes and stop at the hip.", both: true }),
  ];
  const V6_SX3f = [
    c("Kneel in front of {P}. Lick him from base to tip three times, then hold just the head in your mouth for a slow count of twenty. Kiss his stomach and stop.", ["oral","kissing"], 75, null, 1, { alt: "Kiss down his stomach to the waistband and stop.", both: true }),
  ];
  const V6_SX4m = [
    c("Put a pillow under {P}’s hips. Alternate ten slow licks with ten seconds of gently sucking her clit. Three rounds, then kiss your way back up to her mouth.", ["oral","kissing"], 90, null, 1, { alt: "Kiss your way from her knees to her hips over clothes.", both: true }),
    c("Go down on {P} while two fingers curl inside her — only if she nods yes to both. She taps your shoulder to stop.", ["oral","penetration"], 90, null, 1, { alt: "Kiss her inner thighs while your hand rests on her hip.", both: true }),
    c("Missionary with her legs over your shoulders, only as deep as {P} wants — she sets it by pulling or pushing your hips. Stop at the timer for a kiss.", ["penetration","kissing"], 90, null, 1, { alt: "Lie on top of her, clothed, and kiss her for the timer.", both: true }),
    c("Spoon {P} from behind and slide into her slowly. One hand on her breast, one between her legs. Hold completely still for the last ten seconds.", ["penetration"], 90, null, 1, { alt: "Spoon her clothed, arms around her.", both: true }),
    c("{P} bends over the bed or the counter. Fuck her slowly for 30 seconds, then as hard as she asks for 30. “Slower” and “stop” work at any time.", ["penetration","supported-pose"], 60, null, 1, { alt: "Stand behind her, arms around her waist, and kiss her neck.", both: true }),
    c("Put a pillow under {P}’s hips and fuck her slowly and deep, eyes on hers. Every 15 seconds stop dead, still inside, and kiss her. Four stops.", ["penetration","kissing"], 75, null, 1, { alt: "Lie together and kiss her every 15 seconds.", both: true }),
    c("Kneel over {P} and stroke yourself slowly for her. She says when to speed up and when to stop. You don’t finish unless she says so.", ["self"], 90, null, 1, { alt: "Kneel beside her and describe what you would do.", both: true }),
    c("Lick {P} until she says “close”, then switch to kissing her thighs for twenty seconds. Twice. The third time, don’t stop unless she asks.", ["oral","kissing"], 0, null, 1, { alt: "Kiss her thighs and stop each time she says “close”.", both: true }),
    c("Worship {P}’s breasts: kiss around them in slow circles, getting closer, then suck each nipple until she pulls you away.", ["oral","kissing"], 75, null, 1, { alt: "Kiss her collarbones and shoulders instead.", both: true }),
    c("Hold a vibrator on {P}’s clit while you fuck her slowly. She controls the toy’s speed; you change nothing until she says.", ["toys","penetration"], 90, null, 1, { alt: "Hold the toy over her underwear while you kiss her.", both: true }),
    c("In the shower, kneel on a folded towel and eat {P} out while the water runs down her. She holds the rail or your shoulders, not the slippery wall.", ["oral","strip"], 120, null, 1, { alt: "Wash her back and kiss her shoulders.", both: true }),
    c("If {P} likes it, hold her hair loosely at the nape and fuck her from behind slowly. She says “harder” or “softer”; “stop” means stop.", ["restraint","penetration"], 75, null, 1, { alt: "Hold her from behind and kiss her neck instead.", both: true }),
    c("Make {P} come first, however she likes. Then she chooses how you finish — or saves it for later.", ["oral"], 0, null, 1, { alt: "Give her a slow full-body massage instead.", both: true }),
  ];
  const V6_SX4f = [
    c("{P} sits on the edge of the bed. Suck him slowly while one hand strokes the base in the same rhythm. He keeps his hands on the mattress until the timer ends.", ["oral"], 90, null, 1, { alt: "Kneel in front of him and kiss his stomach.", both: true }),
    c("Lie between {P}’s legs. Kiss his balls and inner thighs, then suck him slowly — your pace, not his. Stop at the timer or when he says “close”.", ["oral","kissing"], 90, null, 1, { alt: "Kiss his inner thighs over his clothes.", both: true }),
    c("Straddle {P} and lower yourself onto him slowly — a full five seconds. Grind in circles, never bouncing, until the timer ends.", ["penetration"], 90, null, 1, { alt: "Straddle him clothed and kiss him.", both: true }),
    c("Reverse cowgirl, leaning forward so he sees everything. Move slowly for 45 seconds, then let him hold your hips and set the pace.", ["penetration"], 90, null, 1, { alt: "Sit back against his chest and let him hold you.", both: true }),
    c("{P} sits in a sturdy chair. Sit on him facing him, him inside you, and rock — don’t bounce. Kiss the whole time.", ["penetration","kissing"], 90, null, 1, { alt: "Sit in his lap facing him, clothed, and kiss.", both: true }),
    c("Lie on your stomach, legs together, and let {P} slide in from behind — tight and slow. You may only say “deeper” or “stay”.", ["penetration"], 90, null, 1, { alt: "Lie on your stomach while he kisses down your back.", both: true }),
    c("Lie back against {P}’s chest with his arms around you and touch yourself. He whispers what he can see; you choose when to stop.", ["self"], 90, null, 1, { alt: "Lie back against him and let him hold you.", both: true }),
    c("Ride {P} until he says “close”, then freeze completely for ten seconds. Twice. The third time he chooses what happens.", ["penetration"], 0, null, 1, { alt: "Sit on his lap and freeze each time he says “close”.", both: true }),
    c("Drag your hair, breasts and lips slowly down {P}’s chest to his hips — all three, one after another. Stop at his waist.", ["kissing"], 60, null, 1, { alt: "Drag only your hair down his chest.", both: true }),
    c("Hold a vibrator against the base of {P}’s cock while you suck the tip. He tells you when it is too much.", ["toys","oral"], 75, null, 1, { alt: "Run the toy over his thigh while you kiss him.", both: true }),
    c("In the shower, kneel on a folded towel and suck {P} under the water. He keeps one hand on the wall rail for balance.", ["oral","strip"], 120, null, 1, { alt: "Wash his chest and kiss his shoulders.", both: true }),
    c("Push {P} onto his back and sit on his chest. He doesn’t touch until you allow it. Then move up to his mouth — he may only use his tongue when you say “now”. Tap his chest twice to end.", ["oral","restraint"], 90, null, 1, { alt: "Sit on his stomach and pin his hands softly while you kiss him.", both: true }),
    c("Make {P} come — he picks your hand, your mouth or inside you. You pick where he finishes.", ["penetration","oral"], 0, null, 1, { alt: "Give him a slow full-body massage instead.", both: true }),
  ];

  const o = (alt, extra) => ({ alt, ...(extra || {}) });
  const CHOICE = ' You choose how much shows, and whether it is kept, sent or deleted.';
  const media = (t, tags, sec, alt, extra) => c(t + CHOICE, ['photos', ...tags], sec, null, 1, { kind: 'media', alt: alt || 'Skip the camera: describe the shot out loud instead.', ...(extra || {}) });
  const RULES = [
    [c('Kiss {P} on the lips at the start of each of the next 2 rounds — slow, no hands.', ['kissing'], 0, '{M} opens each round with a kiss 💋', 2, o('A hug at the start of each round.'))],
    [c('For the next 2 rounds, {P}’s bare foot rests in your lap. Rub it while they answer.', ['feet'], 0, '{P}’s foot in {M}’s lap 🦶', 2, o('Hold their hand instead.')),
     c('For the next 3 rounds, whoever finishes a card first claims a kiss from the other.', ['kissing'], 0, 'Finish first → claim a kiss 💋', 3, o('Claim a hug instead.', { both: true }))],
    [c('For the next 2 rounds, your hand rests on {P}’s inner thigh and moves an inch higher each card. It stops at the hip.', [], 0, '{M}’s hand climbs {P}’s thigh ✋', 2, o('Your hand rests on their knee.')),
     c('For the next 2 rounds, whisper every answer straight into {P}’s ear.', [], 0, '{M} whispers every answer 🤫', 2, o('Answer softly from your seat.'))],
    [c('For the next 3 rounds, {P} holds your toy’s remote and gets one five-second buzz per card.', ['toys'], 0, '{P} buzzes {M} each card 🎮', 3, o('They trace a line on your thigh each card instead.')),
     c('For the rest of the night, you do not finish until {P} gives permission.', [], 0, '{M} needs permission 🔒', 6, o('{P} picks the last song in bed instead.')),
     c('For the next 2 rounds, suck slowly on two of {P}’s fingers whenever they speak.', ['oral'], 0, '{M} sucks {P}’s fingers 👅', 2, o('Kiss their knuckles instead.'))],
    [c('For the next 2 rounds, {P} keeps a hand inside your underwear. They decide when it moves.', [], 0, '{P}’s hand in {M}’s underwear 🔥', 2, o('Their hand rests on your thigh over clothes.')),
     c('For the next 3 rounds neither of you may finish. Then the one who drew this card chooses who goes first.', [], 0, 'No finishing for 3 rounds 🔒', 3, o('Then a ten-minute massage, your choice who gets it.', { both: true })),
     c('For the next 2 rounds, you wear a toy and keep the remote — turn it up one step every card.', ['toys'], 0, '{M} turns the toy up each card 🎮', 2, o('Lose one piece of jewellery each card instead.'))],
  ];
  const SEND4 = [
    c('Lie back for {M}. They straddle your face or your thighs — their choice — and you may use only your tongue until they tap twice.', ['oral'], 90, null, 1, o('They straddle your lap clothed and you kiss their neck.', { both: true })),
    c('Let {M} draw a pose card. Hold it with them for 60 seconds — clothed or not, their call.', [], 60, null, 1, o('Hold it fully clothed.', { both: true, pose: true })),
    c('Give {M} a yes-minute: they ask for one thing at a time and you say yes or offer something else, until the timer ends.', [], 60, null, 1, o('Same minute, but only kisses and hugs are on the menu.', { both: true })),
    c('Bring {M} close with your mouth, then stop and hold perfectly still for ten seconds. Twice. The third time, finish them if they ask.', ['oral'], 0, null, 1, o('Kiss up their neck and stop twice before their lips.', { both: true })),
    c('Strip for {M} to one song — one item per chorus — and end the song in their lap.', ['strip'], 180, null, 1, o('Dance for them to one song, clothes on.')),
    c('Put on a blindfold. {M} runs a toy over you wherever they like, ten seconds a spot. Say “red” any time and it stops.', ['toys', 'restraint'], 90, null, 1, o('Eyes closed while they trace your skin with a fingertip.', { both: true })),
    c('Finish {M} exactly the way they whisper to you, then hold them for a full minute before the next card.', [], 0, null, 1, o('Hold them for a full minute, nothing more.', { both: true })),
    c('Kiss {M} slowly while your hand works between their legs. They set the speed by squeezing your arm.', ['kissing'], 90, null, 1, o('Kiss them slowly with your hand on their thigh over clothes.', { both: true })),
  ];
  const WILD = [
    [c('Wild Card! One ten-second kiss. Whoever pulls away first answers the next truth.', ['kissing'], 10, null, 1, o('A ten-second hug instead.'))],
    [c('Wild Card! Neck-kiss duel: 30 seconds each. Whoever giggles first loses a sock.', ['kissing'], 60, null, 1, o('Cheek-kiss duel instead.'))],
    [c('Wild Card! Strip to underwear, stand up and grind slowly against each other for 60 seconds.', ['strip'], 60, null, 1, o('Slow dance, clothes on.'))],
    [c('Wild Card! Hands down each other’s underwear for 60 seconds, eyes open.', [], 60, null, 1, o('Hands on each other’s thighs over clothes.')),
     c('Wild Card! Dirty-talk round: each describe your best time together in three sentences.', [], 60, null, 1, o('Each describe your favourite date.'))],
    [c('Wild Card! Intimacy break, cards down: five minutes, no rules except a check-in at the halfway beep.', [], 300, null, 1, o('Five minutes of cuddling, cards down.', { when: 'pause' })),
     c('Wild Card! Edge race: hands on each other. The first to say “close” must stop and watch for 20 seconds.', [], 120, null, 1, o('Kiss race: first to pull away sits back.'))],
  ];
  const MEDIA = [
    [], [media('Hold the phone at arm’s length and catch the two of you mid-kiss.', ['kissing'], 30, null, { who: 'both' })],
    [media('Voice note: fifteen seconds of exactly what you will do to {P} later. Audio only.', [], 30, null, { mode: 'voice' }),
     media('Stand behind {P} at the mirror with your hands on their waist and take one photo of the two of you.', [], 45, null, { who: 'both' })],
    [media('Underwear selfie for {P}: one frame, your best angle, shot from across the room.', ['strip'], 60),
     media('Striptease clip: twenty seconds, one item, music on. You frame it.', ['strip'], 60, null, { mode: 'video' }),
     media('Slow motion: film your hand sliding down {P}’s back to their ass. Five seconds.', [], 30, null, { mode: 'video', who: 'both' })],
    [media('Point-of-view clip: ten seconds of {P}’s mouth on you, filmed from above. Delete together unless you both say keep.', ['oral'], 30, null, { mode: 'video', who: 'both' }),
     media('Prop the phone facing a mirror and film twenty seconds of sex in any position. Watch it once together.', ['penetration'], 45, null, { mode: 'video', who: 'both' }),
     media('Nude selfie in a steamy bathroom mirror. Let the steam hide as much as you like.', ['strip'], 60)],
  ];
  RULES.forEach((L, lv) => DECK.dare[lv].push(...L));
  DECK.dare[4].push(...V6_DARE4);
  MEDIA.forEach((L, lv) => DECK.dare[lv].push(...L));
  DECK.send[4].push(...SEND4);
  WILD.forEach((L, lv) => DECK.wild[lv].push(...L));
  SEXED.dare[3].m.push(...V6_SX3m); SEXED.dare[3].f.push(...V6_SX3f);
  V6_SX4m.push(c('Worship {P}’s feet — kiss, lick and suck each toe — while she rubs her other foot over your cock through your boxers. She sets the pace and ends it.', ['feet', 'oral'], 90, null, 1, { alt: 'A slow foot rub, no kissing.', both: true }));
  SEXED.dare[4].m.push(...V6_SX4m); SEXED.dare[4].f.push(...V6_SX4f);
  // Tag, default and id every card in both apps’ shared shape.
  const K = window.CARDKIT;
  for (const fam of ['truth', 'dare', 'send', 'wild', 'match']) DECK[fam].forEach((L, lv) => K.finish(L, { lv, prefix: 'sb-' + fam + lv, kind: { truth: 'talk', match: 'talk', send: 'request', wild: 'wild', dare: 'dare' }[fam] }));
  for (const fam of ['dare', 'send']) for (const [lv, g] of Object.entries(SEXED[fam])) for (const sx of ['m', 'f']) K.finish(g[sx], { lv: +lv, prefix: 'sb-sx-' + fam + lv + sx });
  // Would-you-rather pairs keep their [a, b, tags] shape; add narrow tags from the wording.
  DECK.wyr.forEach(L => L.forEach(pair => { const extra = K.auto(pair[0] + ' / ' + pair[1]); if (extra.length) pair[2] = Array.from(new Set([...(pair[2] || []), ...extra])); }));
})();
