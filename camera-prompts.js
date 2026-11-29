// Photo and video requests are separate, mutual opt-ins. Prompts intentionally stay off the random deck.
window.HM_MEDIA = {
  photo: [
    [{ t: 'If you both agree, take a picture of your hands together.' }, { t: 'Make a two-person shadow portrait.' }],
    [{ t: 'Take a playful cover photo for the imaginary album you and {P} just made.' }, { t: 'Pose for a close-up that describes our first date without words.' }],
    [{ t: 'Choose a detail of your outfit for a teasing close-up. You choose the crop.' }, { t: 'Make a silhouette portrait in the light that makes you feel best.' }],
    [{ t: 'Set up a private portrait with low lighting. Choose the pose and what stays out of frame.' }, { t: 'Compose a private photo that would make {P} blush. You choose what to show.' }],
    [{ t: 'Direct a private boudoir portrait for {P}. You set every boundary and choose the final frame.' }, { t: 'Design a daring photo in three crops. Pick just one frame you both feel good keeping.' }, { t: 'If you both want to, make a private nude portrait. You choose the angle, pose and crop.', tags: ['strip'] }],
  ],
  video: [
    [{ t: 'Record a five-second celebration of our game night.' }, { t: 'Film a tiny movie trailer for the next round.' }],
    [{ t: 'Record a slow-motion entrance for {P}. Give it the most ridiculous title you can.' }, { t: 'Film ten seconds of you and {P} dancing in place.' }],
    [{ t: 'Record a private ten-second clip telling {P} what about them still makes you blush.' }, { t: 'Film a flirty scene in one take. End with a look into the camera.' }],
    [{ t: 'Record a private close-up invitation for later. Keep the framing and words within your comfort zone.' }, { t: 'Direct a ten-second private scene using silhouettes and eye contact.' }],
    [{ t: 'Create a private late-night teaser for {P}. Agree on the scene and framing before you record.' }, { t: 'Make a short private clip that leaves the ending to your imagination. Agree on the boundaries first.' }],
  ],
};
