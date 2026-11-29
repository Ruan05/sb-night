// Slow Burn card deck. Levels: 0 Mild, 1 Flirty, 2 Hot, 3 Wild.
// Optional tags let a player's hard-nos remove cards: public, photos, toys, role, restraint, food, outfits.
// {P} = the partner's name, {M} = the active player's name.
window.LEVELS = [
  { name: 'Mild', emoji: '🕯️', hue: 'mild' },
  { name: 'Flirty', emoji: '💋', hue: 'flirty' },
  { name: 'Hot', emoji: '🔥', hue: 'hot' },
  { name: 'Wild', emoji: '🌶️', hue: 'wild' },
];

window.TAGS = [
  ['public', 'Anything outside the bedroom / semi-public'],
  ['photos', 'Photos, videos or sexts'],
  ['toys', 'Toys and props'],
  ['role', 'Roleplay'],
  ['restraint', 'Blindfolds, ties & being in charge'],
  ['food', 'Food play'],
  ['outfits', 'Outfits & lingerie'],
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

const c = (t, tags, sec) => ({ t, tags: tags || [], sec: sec || 0 });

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
      c('What’s your favourite photo of the two of you, and what was happening just after it?'),
    ],
    [
      c('Where on {P}’s body do you love kissing most?'),
      c('What’s the most attractive thing {P} does without realising it?'),
      c('Tell {P} about a dream you had about them. Edit nothing.'),
      c('Which moment of our first time together do you remember most clearly?'),
      c('What’s something you’d like {P} to whisper to you more often?'),
      c('Rate your current mood from 1 to 10 — and tell {P} what would add 2 points.'),
      c('What would you want {P} to wear (or not) tonight?', ['outfits']),
      c('What do you think about when you can’t sleep and {P} is next to you?'),
    ],
    [
      c('Describe, in one sentence, the best night we’ve ever had.'),
      c('What is one thing you want more of — and one thing you want slower?'),
      c('What’s a fantasy you’ve never said out loud? One sentence. Details are earned later.'),
      c('Where’s the most daring place you’d want us to fool around?', ['public']),
      c('What turns you on that might surprise {P}?'),
      c('Lead or be led tonight? Explain your answer like a lawyer.'),
      c('What sound does {P} make that drives you crazy?'),
      c('What’s the first thing you want {P} to do to you when this game ends?'),
    ],
    [
      c('Tell {P} exactly how you want tonight to end. Be specific.'),
      c('Which fantasy of yours would you most want to try in the next month?'),
      c('Name one rule {P} must follow for the rest of the night.'),
      c('What would you want {P} to call you in bed?', ['role']),
      c('Describe your favourite position like a sports commentator.'),
      c('What’s something you’ve wanted to ask {P} to try but were too shy to?'),
      c('If {P} were completely at your mercy for 10 minutes, what would you do first?', ['restraint']),
      c('Pick a toy, a prop or a piece of clothing we should add to our nights.', ['toys']),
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
    ],
    [
      c('Kiss {P}’s neck — and stop the moment they lean in.', [], 30),
      c('Sit on {P}’s lap for the whole timer. They may not use their hands.', [], 60),
      c('Text {P} what you’re planning for later — while sitting next to them.', ['photos'], 45),
      c('Kiss {P} slowly, as if it’s the first time.', [], 30),
      c('Remove one item of {P}’s clothing. Your choice.', [], 20),
      c('Nibble {P}’s ear and whisper one thing you want later.', [], 20),
      c('Run your fingertips along {P}’s skin wherever you like — above the clothes only.', [], 60),
      c('Feed {P} something sweet, then kiss the taste off their lips.', ['food'], 45),
    ],
    [
      c('Undress {P} by one item using only your teeth and one hand.', [], 60),
      c('Blindfold {P} and kiss three places they won’t predict.', ['restraint'], 60),
      c('{P} may not touch you for the whole timer. You may touch them.', [], 90),
      c('Choose where {P} lies. You’re in charge until the timer ends.', ['restraint'], 90),
      c('Kiss {P} from their collarbone down — stop when the timer does.', [], 60),
      c('Lose one item of your own clothing, as slowly as possible.', [], 30),
      c('Give {P} a massage — anywhere except where they want it most.', [], 90),
      c('Ice cube: trace a slow path wherever you like on {P}.', ['food'], 60),
    ],
    [
      c('Command mode: give {P} three instructions. Anything they’d rather not, they simply skip.', ['restraint'], 90),
      c('Use one toy or prop of your choice on {P}, at their pace.', ['toys'], 90),
      c('Recreate our best night ever, starting from the first kiss.', [], 90),
      c('{P} chooses the room. No talking — only showing.', ['public'], 90),
      c('Pick a role, stay in character until the timer ends.', ['role'], 90),
      c('Put on (or take off) something {P} has been begging to see.', ['outfits'], 60),
      c('Hands tied (gently) — {P} has full control until the timer ends.', ['restraint'], 90),
      c('Ask {P} what they want most right now — then give it to them.', [], 90),
    ],
  ],

  // Would you rather: [option A, option B]
  wyr: [
    [
      ['Breakfast in bed', 'Midnight snack in bed'],
      ['Weekend at a beach house', 'Weekend in a snowy cabin'],
      ['Long slow kisses', 'Lots of quick surprise kisses'],
      ['A love letter', 'A love song'],
      ['Cuddle for an hour', 'Dance in the kitchen'],
      ['Hold hands everywhere', 'Steal glances across the room'],
    ],
    [
      ['Be kissed on the neck', 'Be kissed on the lips'],
      ['Shower together', 'Bath together'],
      ['Undress each other', 'Watch each other undress'],
      ['Morning romance', 'Late-night romance'],
      ['Lights on', 'Candles only'],
      ['A flirty text all day long', 'One very explicit text at 4pm', ['photos']],
    ],
    [
      ['Be in charge', 'Be at their mercy', ['restraint']],
      ['Slow and teasing', 'Fast and hungry'],
      ['Blindfolded', 'Hands tied', ['restraint']],
      ['Silent and intense', 'Loud and playful'],
      ['Couch', 'Kitchen counter'],
      ['Teased for 20 minutes', 'Surprised with no warning'],
    ],
    [
      ['Dirty talk', 'Total silence'],
      ['A toy for you', 'A toy for me', ['toys']],
      ['Hotel room', 'Our own bed, all day', ['public']],
      ['Roleplay strangers at a bar', 'Roleplay a boss and new assistant', ['role']],
      ['Mirror in front of us', 'Lights off completely'],
      ['Wake me up with it', 'Keep me up all night'],
    ],
  ],

  // Match-up ideas: both vote Yes / Maybe / No; only mutual Yes (or Yes+Maybe) is revealed.
  match: [
    [
      c('A no-phones date night this week'),
      c('A long bath together'),
      c('Slow-dancing in the living room tonight'),
      c('Giving each other full-body massages'),
      c('A weekend away, just us'),
      c('Making out like teenagers on the couch'),
    ],
    [
      c('Sexting each other during the day', ['photos']),
      c('Showering together tonight'),
      c('Lingerie / underwear show for each other', ['outfits']),
      c('Making out somewhere slightly risky', ['public']),
      c('A massage that “accidentally” goes further'),
      c('A strip tease (one performs, one watches)'),
    ],
    [
      c('A blindfold', ['restraint']),
      c('Trying a brand new position'),
      c('One of us is fully in charge for a night', ['restraint']),
      c('Dirty talk'),
      c('Using a mirror'),
      c('Whipped cream or chocolate', ['food']),
    ],
    [
      c('Light bondage (wrists)', ['restraint']),
      c('A toy we pick together', ['toys']),
      c('A roleplay night with costumes', ['role', 'outfits']),
      c('A hotel night with zero plans', ['public']),
      c('A tasteful photo shoot, just for us', ['photos']),
      c('Edging / tease and denial'),
    ],
  ],

  // Dice: action × place, seconds by level
  dice: {
    act: [
      ['Kiss', 'Hug', 'Stroke', 'Whisper to', 'Breathe on', 'Trace'],
      ['Kiss', 'Nibble', 'Caress', 'Breathe on', 'Lick', 'Massage'],
      ['Kiss', 'Lick', 'Nibble', 'Suck', 'Tease', 'Massage'],
      ['Kiss', 'Lick', 'Tease', 'Suck', 'Worship', 'Your choice on'],
    ],
    place: [
      ['{P}’s hand', '{P}’s cheek', '{P}’s forehead', '{P}’s shoulder', '{P}’s hair', '{P}’s back'],
      ['{P}’s neck', '{P}’s ear', '{P}’s lips', '{P}’s collarbone', '{P}’s wrist', '{P}’s lower back'],
      ['{P}’s neck', '{P}’s chest', '{P}’s stomach', '{P}’s inner thigh', '{P}’s hips', '{P}’s ears'],
      ['{P}’s inner thigh', '{P}’s chest', 'anywhere on {P}', '{P}, below the belt', 'wherever {P} points', 'wherever you like on {P}'],
    ],
    sec: [20, 30, 45, 60],
  },

  // Send-a-dare: the active player picks one of three for their partner (who does it to the sender)
  send: [
    [
      c('Tell {M} the best thing about them, slowly.', [], 30),
      c('Give {M} a 30-second foot or hand rub.', [], 30),
      c('Serenade {M} with any love song — one verse.', [], 30),
      c('Kiss {M} on the forehead and say goodnight like it’s 1950.', [], 20),
      c('Compliment {M} in your best movie-star voice.', [], 20),
      c('Let {M} pick your next song and dance to it.', [], 45),
    ],
    [
      c('Kiss {M} anywhere above the collar — your choice.', [], 30),
      c('Take off one item of your clothing for {M}.', [], 20),
      c('Give {M} a lap dance for the whole timer.', [], 45),
      c('Whisper your favourite memory of {M} in their ear.', [], 30),
      c('Kiss {M} — but only use your lips, no hands.', [], 30),
      c('Send {M} a flirty text while sitting next to them.', ['photos'], 45),
    ],
    [
      c('Undress {M} completely, slowly.', [], 60),
      c('Kiss your way down {M}’s body.', [], 60),
      c('Do what {M} whispers to you — one request.', [], 60),
      c('Be blindfolded while {M} does anything they like.', ['restraint'], 60),
      c('Massage {M} with oil — full body.', [], 90),
      c('Show {M} exactly how you like to be touched.', [], 60),
    ],
    [
      c('Pleasure {M} any way they choose until the timer ends.', [], 90),
      c('Let {M} tie your wrists for the next round.', ['restraint'], 90),
      c('Use a toy on {M} — they control the speed.', ['toys'], 90),
      c('Let {M} describe a fantasy in one sentence — then act it out, your interpretation.', ['role'], 90),
      c('Get on your knees and let {M} give the orders.', ['restraint'], 90),
      c('Strip for {M} to a song of their choice.', ['outfits'], 90),
    ],
  ],

  cuddle: 'Cuddle card: lie down together, foreheads touching, and tell each other one thing you loved about tonight. 💛',
};

// v6: tag and default every card in this file (dice words stay plain strings).
for (const fam of ['truth', 'dare', 'send', 'match']) DECK[fam].forEach((L, lv) => CARDKIT.finish(L, { kind: fam === 'truth' || fam === 'match' ? 'talk' : fam === 'send' ? 'request' : 'dare', lv, prefix: 'hm-' + fam + lv }));
