// Photo, video and voice prompts. Always offered as an optional choice beside a non-media card,
// and each one is accepted or skipped per card. Nothing here opens a camera, picker or message.
// Fields: mode 'photo' | 'video' | 'voice', frame 'selfie' | 'directed', who 'one' | 'both',
// tone 'tease' | 'explicit', dur seconds for clips. Every prompt ends with the player's choice line.
(function () {
  const CHOICE = ' You choose how much shows, and whether it is kept, sent or deleted.';
  const SUBJECT = ' {P} chooses how much of them shows, and whether it is kept, sent or deleted.';
  const m = (mode, t, o) => ({
    t: t + (o && o.subject === 'partner' ? SUBJECT : CHOICE), mode, kind: 'media', frame: 'selfie', who: 'one', tone: 'tease', dur: 0,
    alt: 'Skip the camera: describe the shot out loud instead.', ...o,
    tags: ['photos', mode, ...((o && o.tags) || [])],
  });
  const P = (t, o) => m('photo', t, o), V = (t, o) => m('video', t, o), A = (t, o) => m('voice', t, o);
  window.HM_MEDIA = {
    photo: [
      [ // Mild
        P('Take a picture of your hands together, fingers laced.', { who: 'both' }),
        P('Make a two-person shadow portrait on the wall.', { who: 'both', frame: 'directed' }),
      ],
      [ // Flirty
        P('Shoot a playful cover photo for the imaginary album the two of you just made.', { who: 'both' }),
        P('Hold the phone at arm’s length and catch the two of you mid-kiss.', { who: 'both', tags: ['kissing'] }),
        P('Pose for a close-up that describes your first date without words.'),
      ],
      [ // Hot
        P('Choose a detail of your outfit for a teasing close-up. You choose the crop.'),
        P('Make a silhouette portrait in the light that makes you feel best.', { frame: 'directed' }),
        P('Stand behind {P} at the mirror with your hands on their waist and take one photo of the two of you. Faces optional.', { who: 'both' }),
        P('{P} stands against a bright window or lamp; shoot only their outline.', { frame: 'directed', subject: 'partner' }),
      ],
      [ // Wild
        P('Set up a private portrait with low light. Choose the pose and what stays out of frame.'),
        P('Underwear selfie for {P}: one frame, your best angle, shot from across the room.', { tags: ['strip'] }),
        P('Photograph {P}’s hand resting somewhere on you it shouldn’t be.', { who: 'both', frame: 'directed' }),
        P('{P} directs you into a pose from the pose deck and takes three shots. You keep the one you like.', { frame: 'directed' }),
        P('Compose a private photo that would make {P} blush.'),
      ],
      [ // XXX
        P('Direct a private boudoir portrait for {P}. You set every boundary and choose the final frame.', { frame: 'directed' }),
        P('Lie back in nothing but a sheet and shoot straight down your body from above your head. Let the sheet slip as far as you like.', { tone: 'explicit', tags: ['strip'] }),
        P('If you both want to, make a private nude portrait. You choose the angle, pose and crop.', { tone: 'explicit', tags: ['strip'] }),
        P('Take one photo of {P} touching you, from your own point of view.', { who: 'both', tone: 'explicit' }),
        P('Nude selfie in a steamy bathroom mirror. Let the steam hide as much as you like.', { tone: 'explicit', tags: ['strip'] }),
        P('After the next intimacy break, photograph the aftermath: tangled sheets, bare skin, no faces.', { who: 'both', tone: 'explicit', tags: ['strip'] }),
        P('Tell {P} exactly how to lie on the bed for an explicit photo. They can change any instruction before you shoot.', { frame: 'directed', tone: 'explicit', subject: 'partner' }),
        P('Burst mode: hold the shutter while {P} takes off their last item. Keep one frame at most.', { frame: 'directed', tone: 'explicit', subject: 'partner', tags: ['strip'] }),
      ],
    ],
    video: [
      [ // Mild
        V('Record a five-second celebration of your game night.', { who: 'both', dur: 5 }),
        V('Film a tiny movie trailer for the next round.', { who: 'both', dur: 10 }),
      ],
      [ // Flirty
        V('Record a slow-motion entrance for {P} and give it the most ridiculous title you can.', { dur: 5 }),
        V('Film ten seconds of you and {P} dancing close.', { who: 'both', dur: 10 }),
        A('Voice note: fifteen seconds telling {P} what you noticed about them tonight. No video.', { dur: 15 }),
      ],
      [ // Hot
        V('Record a private ten-second clip telling {P} what about them still makes you blush.', { dur: 10 }),
        V('Film a flirty scene in one take. End with a look into the camera.', { dur: 15 }),
        V('From your point of view, film ten seconds of {P} slowly unbuttoning your shirt.', { who: 'both', frame: 'directed', dur: 10, tags: ['strip'] }),
        V('Hold the phone at your shoulder and film ten seconds of {P} kissing down your neck.', { who: 'both', dur: 10, tags: ['kissing'] }),
        A('Voice note: fifteen seconds of exactly what you will do to {P} later. Audio only.', { dur: 15 }),
      ],
      [ // Wild
        V('Record a private close-up invitation for later. Keep the framing and words within your comfort zone.', { dur: 10 }),
        V('Direct a ten-second private scene using silhouettes and eye contact.', { frame: 'directed', who: 'both', dur: 10 }),
        V('Slow motion: film your hand sliding down {P}’s back to their ass. Five seconds.', { who: 'both', frame: 'directed', dur: 5 }),
        V('Striptease clip: twenty seconds, one item, music on. You frame it.', { dur: 20, tags: ['strip'] }),
        A('Ten seconds of sound only, phone face-down, while {P} touches you.', { who: 'both', dur: 10 }),
      ],
      [ // XXX
        V('Fifteen-second clip of you slowly sliding your underwear off for {P}, phone propped at hip height.', { dur: 15, tone: 'explicit', tags: ['strip'] }),
        V('Ten seconds, phone propped on the nightstand: the two of you kissing with your hands moving under each other’s clothes, until one of you reaches over to stop it.', { who: 'both', dur: 10, tags: ['kissing'] }),
        V('Point-of-view clip: ten seconds of {P}’s mouth on you, filmed from above. Delete together unless you both say keep.', { who: 'both', tone: 'explicit', dur: 10, subject: 'partner', tags: ['oral'] }),
        V('Solo clip for {P}: fifteen seconds of you touching yourself. Face in or out is your call.', { tone: 'explicit', dur: 15, tags: ['self'] }),
        V('Prop the phone facing a mirror and film twenty seconds of sex in any position. Watch it once together.', { who: 'both', tone: 'explicit', dur: 20, tags: ['penetration'] }),
        V('Five seconds of slow motion of {P} grinding on you, shot from below.', { who: 'both', tone: 'explicit', dur: 5, frame: 'directed', subject: 'partner' }),
        V('{P} directs: they call “action” and three moves, and you perform them for a thirty-second clip.', { frame: 'directed', tone: 'explicit', dur: 30 }),
        A('Voice note for later: record yourself finishing, audio only, thirty seconds at most.', { tone: 'explicit', dur: 30, tags: ['self'] }),
      ],
    ],
  };
  if (window.CARDKIT) for (const k of ['photo', 'video']) HM_MEDIA[k].forEach((L, lv) => CARDKIT.finish(L, { lv, kind: 'media', prefix: 'hm-' + k + lv }));
})();
