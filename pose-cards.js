// Pose cards: local artwork only. No camera, file picker or message is opened.
// 10 solo mirror poses (photo prompts, .webp) + 17 two-person poses (original line art, .svg).
// Each pose: slug, name, kind ('photo' | 'couple'), family, energy ('slow' | 'medium' | 'intense'),
// steps (3 short steps), clothed (a clothed or touch-only version), hotter (a "make it hotter" twist),
// alt (image description), tags (for exclusions). Nothing here claims a pose suits every body:
// change anything that does not feel good and stop whenever either of you wants.
(function () {
  const P = (slug, name, kind, family, energy, steps, clothed, hotter, alt, tags, ext) =>
    ({ slug, name, kind, family, energy, steps, clothed, hotter, alt, tags: tags || [], ext: ext || (kind === 'photo' ? 'webp' : 'svg') });
  const photo = ['photos', 'photo'];
  const poses = [
    // ---- Solo mirror poses (photo prompts)
    P('mirror-turn', 'Low mirror turn', 'photo', 'standing', 'slow',
      ['Turn your back to the mirror.', 'Lean forward and look back over one shoulder.', 'Hold the phone low and take the shot.'],
      'Do it fully dressed — a fitted outfit works best.', 'Send it with one line about what happens next.',
      'Line drawing of a woman leaning forward with her back to a mirror, looking over her shoulder, phone held low.', photo),
    P('window-profile', 'Twist by the window', 'photo', 'standing', 'slow',
      ['Stand with your back angled toward the mirror.', 'Shift your weight onto one hip.', 'Cross one foot behind the other and shoot.'],
      'Clothed, in window light, as a silhouette.', 'Lose one more layer before the second shot.',
      'Line drawing of a woman standing in profile by a window, weight on one hip, one foot crossed behind.', photo),
    P('side-kneel', 'Side-on bed kneel', 'photo', 'kneeling', 'slow',
      ['Sit back on your folded legs.', 'Keep your torso tall.', 'Turn the phone toward the mirror.'],
      'In a T-shirt and underwear, or fully dressed.', 'Arch your back a little more and let your hair fall forward.',
      'Line drawing of a woman kneeling side-on on a bed, sitting back on her heels, phone raised to a mirror.', photo),
    P('angled-kneel', 'Open-knee mirror pose', 'photo', 'kneeling', 'medium',
      ['Kneel facing the mirror.', 'Angle your knees out.', 'Rest one forearm across your waist; raise the phone with the other.'],
      'Clothed, knees together, as a portrait.', 'Hook a thumb into your waistband for the second frame.',
      'Line drawing of a woman kneeling toward a mirror with knees angled out, one arm across her waist.', photo),
    P('cushion-recline', 'Side recline', 'photo', 'lying', 'slow',
      ['Lie on your side with both knees bent.', 'Let your legs fill the foreground.', 'Hold the phone at shoulder height.'],
      'Under a sheet, showing only legs and shoulders.', 'Let the sheet slip for the last frame — your call how far.',
      'Line drawing of a woman reclining on her side with knees bent, phone at shoulder height.', photo),
    P('over-the-shoulder', 'Seated over-the-shoulder', 'photo', 'seated', 'slow',
      ['Sit with both legs folded to one side.', 'Turn your shoulders toward the mirror.', 'Lift the phone in front of you.'],
      'In a loose shirt, shoulders turned.', 'Let the shirt fall off one shoulder.',
      'Line drawing of a woman seated with legs folded to one side, turning her shoulders toward a mirror.', photo),
    P('arms-raised', 'Low-angle recline', 'photo', 'lying', 'medium',
      ['Recline with your knees bent and raised.', 'Bring your arms overhead.', 'Frame the shot from low in front.'],
      'Clothed, as a playful stretch.', 'Shoot it in underwear, arms overhead.',
      'Line drawing of a woman reclining with knees raised and arms overhead, seen from a low angle.', photo),
    P('chin-on-hands', 'Across the bed', 'photo', 'lying', 'slow',
      ['Lie on your front across the bed.', 'Bend both knees so your feet lift behind you.', 'Rest your chin in one hand; shoot with the other.'],
      'Fully dressed, like a magazine cover.', 'Feet up, and nothing on but the sheet.',
      'Line drawing of a woman lying on her front across a bed, feet raised behind her, chin in one hand.', photo),
    P('seated-mirror', 'Knees-up mirror pose', 'photo', 'seated', 'medium',
      ['Sit facing the mirror.', 'Bring one knee closer to it.', 'Let your feet cross loosely below.'],
      'Clothed, hugging one knee.', 'Let the raised knee drop open slightly for the last frame.',
      'Line drawing of a woman seated facing a mirror with one knee raised and feet loosely crossed.', photo),
    P('diagonal-kneel', 'Diagonal bed kneel', 'photo', 'kneeling', 'medium',
      ['Fold one leg beneath you.', 'Extend the other knee out along the bed.', 'Bring both hands up around the phone.'],
      'In pyjamas, as a morning selfie.', 'Take it in just your underwear.',
      'Line drawing of a woman kneeling diagonally on a bed, one leg folded under, both hands around the phone.', photo),
    // ---- Two-person poses (Ruan in amber, Anna in rose)
    P('lotus-knot', 'Lotus knot', 'couple', 'seated, face to face', 'slow',
      ['He sits cross-legged or with legs loose.', 'She sits in his lap facing him and wraps her legs around him.', 'Rock slowly, foreheads together.'],
      'Fully clothed: sit wrapped together and kiss.', 'Hold still for ten breaths, then rock faster only when she says.',
      'Line drawing: a man seated on a bed with a woman in his lap facing him, her legs around him and arms around his neck.', ['penetration']),
    P('open-book', 'Open book', 'couple', 'side by side, face to face', 'slow',
      ['Lie on your sides facing each other.', 'She lays her top leg over his hip.', 'Pull close and move slowly together.'],
      'Clothed, legs tangled, kissing.', 'His hand moves down her back and holds her tight on every slow push.',
      'Line drawing from above: a man and woman lying on their sides face to face, her top leg draped over his hip.', ['penetration']),
    P('crescent-spoon', 'Crescent spoon', 'couple', 'spooning', 'slow',
      ['Both lie on your sides, him behind her.', 'Curl together, knees bent the same way.', 'His arm goes over her waist; move slowly.'],
      'Clothed spooning, his hand on her stomach.', 'His hand slides between her legs while you move.',
      'Line drawing from above: a man curled behind a woman as they lie on their sides, his arm over her waist.', ['penetration']),
    P('kneeling-tide', 'Kneeling tide', 'couple', 'kneeling', 'medium',
      ['Both kneel upright, him behind her.', 'She leans back against his chest and reaches up around his neck.', 'His hands roam her front while you move.'],
      'Clothed: kneel together and let his hands wander over her clothes.', 'He kisses her neck and she sets the pace by rocking back.',
      'Line drawing: a man and woman both kneeling upright, him behind her, her arm reaching back around his neck, his arm around her waist.', ['penetration']),
    P('bridge-of-hands', 'Bridge of hands', 'couple', 'standing, supported', 'intense',
      ['She stands and leans forward, hands flat on a counter or sturdy table.', 'He stands close behind her, hands on her hips.', 'She sets the depth by leaning back into him.'],
      'Clothed: he hugs her from behind at the counter and kisses her neck.', 'He reaches round with one hand; she decides when it speeds up.',
      'Line drawing: a woman standing and leaning forward with her hands on a counter, a man standing behind her holding her hips.', ['penetration', 'supported-pose']),
    P('edge-of-bed', 'Edge of the bed', 'couple', 'lying and standing', 'intense',
      ['She lies back with her hips at the edge of the bed.', 'He stands between her legs.', 'She rests her legs on his shoulders or chest, as high as feels good.'],
      'Clothed: she lies back, he leans over her and kisses her.', 'He holds her ankles and slows right down whenever she squeezes his arm.',
      'Line drawing: a woman lying back on the edge of a bed with her legs raised to a standing man’s shoulders.', ['penetration', 'supported-pose']),
    P('throne', 'The throne', 'couple', 'seated', 'medium',
      ['He sits in a sturdy chair without arms.', 'She sits back on his lap, facing away.', 'She reaches back around his neck; his hands hold her waist.'],
      'Clothed lap sit, his arms around her.', 'She grinds slowly while his hands move up to her breasts.',
      'Line drawing: a man sitting in a chair with a woman seated on his lap facing away, her arm reaching back around his neck.', ['penetration']),
    P('high-tide', 'High tide', 'couple', 'lying, she on top', 'medium',
      ['He lies on his back.', 'She sits upright astride his hips, knees on the bed.', 'She sets the rhythm; his hands rest on her thighs.'],
      'Clothed: she straddles him and leans down to kiss him.', 'She leans back on her hands and moves slowly in circles.',
      'Line drawing: a man lying on his back and a woman sitting upright astride his hips, her hands on his chest.', ['penetration']),
    P('butterfly-press', 'Butterfly press', 'couple', 'lying, face to face', 'intense',
      ['She lies on her back.', 'He kneels between her knees.', 'She raises her legs onto his shoulders only as far as is comfortable.'],
      'Clothed: he kneels over her and kisses down her legs.', 'He leans forward slowly so she can pull him deeper with her legs.',
      'Line drawing: a woman lying on her back with her legs raised against a man kneeling between her knees.', ['penetration']),
    P('twin-vines', 'Twin vines', 'couple', 'standing, supported', 'intense',
      ['She stands with her back against a wall.', 'He stands facing her, close.', 'She hooks one leg around his hip; he supports it under the knee.'],
      'Clothed: up against the wall, kissing, her leg around him.', 'He lifts her other leg too — only if you both feel steady.',
      'Line drawing: a woman with her back to a wall, one leg hooked around a standing man’s hip, arms around his shoulders.', ['penetration', 'supported-pose']),
    P('lazy-sunday', 'Lazy Sunday', 'couple', 'lying', 'slow',
      ['She lies face down, a pillow under her hips if it helps.', 'He lies along her back, propped on his elbows.', 'Move slowly; he kisses her shoulders.'],
      'Clothed: he lies on her back like a warm blanket and kisses her neck.', 'She lifts her hips to meet him while his hands slide under her.',
      'Line drawing: a woman lying face down on a bed with a man lying along her back, propped on his elbows.', ['penetration']),
    P('the-arch', 'The arch', 'couple', 'kneeling', 'intense',
      ['She kneels and lowers her chest toward the bed, back arched.', 'He kneels upright behind her.', 'His hands hold her hips; she rocks back to set the pace.'],
      'Clothed: she arches back into him and he hugs her hips.', 'She reaches back to pull him closer when she wants more.',
      'Line drawing: a woman kneeling with her chest low and back arched, a man kneeling upright behind her with his hands on her hips.', ['penetration']),
    P('devotion', 'Devotion', 'couple', 'kneeling and standing', 'medium',
      ['She stands with her back to the wall or bed.', 'He kneels in front of her and wraps his arms around her hips.', 'She guides him with a hand in his hair.'],
      'Clothed: he kneels and kisses her stomach through her shirt.', 'She lifts one leg over his shoulder.',
      'Line drawing: a woman standing with a hand in the hair of a man kneeling before her, his arms around her hips.', ['oral', 'kissing', 'supported-pose']),
    P('crowned', 'Crowned', 'couple', 'lying and kneeling', 'medium',
      ['He lies on his back, a pillow under his head.', 'She kneels upright astride his face, facing his feet or the headboard.', 'She sets the height and the rhythm; his hands hold her hips.'],
      'Clothed: she kneels astride his chest while he strokes her thighs.', 'She leans forward onto her hands and he slides his up her body.',
      'Line drawing: a man lying on his back with a woman kneeling upright over his head, his hands at her hips.', ['oral']),
    P('kneeling-offer', 'Kneeling offer', 'couple', 'kneeling and standing', 'medium',
      ['He stands, back to the wall or bed if he wants support.', 'She kneels in front of him on a cushion, hands on his thighs.', 'His hand rests in her hair; she sets the pace and the depth.'],
      'Clothed: she kneels and kisses his stomach above the waistband.', 'She looks up at him and slows right down whenever he says her name.',
      'Line drawing: a man standing and a woman kneeling in front of him with her hands on his thighs, his hand in her hair.', ['oral', 'supported-pose']),
    P('chair-kneel', 'Chair kneel', 'couple', 'seated and kneeling', 'slow',
      ['He sits back in a sturdy chair, knees apart.', 'She kneels between his knees on a cushion.', 'She uses her mouth and hands at her own pace; his hand rests in her hair.'],
      'Clothed: she kneels between his knees and kisses up his thighs over his jeans.', 'She stops whenever he gets close, then starts again — twice.',
      'Line drawing: a man seated in a chair and a woman kneeling between his knees, his hand resting in her hair.', ['oral']),
    P('tangled-recline', 'Tangled recline', 'couple', 'seated, reclined', 'slow',
      ['He sits back against the headboard, legs out.', 'She lies back between his legs against his chest.', 'His hands explore her front while she guides them.'],
      'Clothed: lie back together and let his hands stay over her clothes.', 'She moves his hand exactly where she wants it and sets the rhythm.',
      'Line drawing: a man reclining against a headboard with a woman lying back between his legs against his chest, his arms around her.', []),
  ];
  const art = new URL('art/poses/', document.currentScript.src);
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  // If an image fails to load, show its description instead (no inline handlers: CSP blocks them).
  document.addEventListener('error', event => {
    const img = event.target;
    if (img && img.tagName === 'IMG' && img.closest && img.closest('.pose-art')) img.closest('.pose-art').classList.add('pose-missing');
  }, true);
  window.PoseCards = {
    get count() { return poses.length; },
    all() { return poses.map((p, i) => ({ i, ...p })); },
    // allow(pose) can drop poses, e.g. by kind or by excluded tags. Never repeats the previous pose.
    pick(rnd, previous, allow) {
      const ids = poses.map((p, i) => i).filter(i => !allow || allow(poses[i]));
      if (!ids.length) return null;
      const pool = ids.length > 1 && Number.isInteger(previous) ? ids.filter(i => i !== previous) : ids;
      return pool[rnd(pool.length)];
    },
    render(index) {
      const pose = Number.isInteger(index) && poses[index];
      if (!pose) return '';
      const src = new URL(`${pose.slug}.${pose.ext}?v=6.1`, art).href;
      return `<figure class="pose-card pose-${pose.kind}">
        <div class="pose-art"><img src="${src}" width="355" height="443" decoding="async" alt="${esc(pose.alt)}"><span class="pose-fallback">${esc(pose.alt)}</span></div>
        <figcaption><strong>${esc(pose.name)}</strong>
          <span class="pose-meta"><em class="pose-energy pose-${pose.energy}">${esc(pose.energy)}</em> · ${esc(pose.family)}</span>
          <ol class="pose-steps">${pose.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
          <span class="pose-alt"><b>Softer:</b> ${esc(pose.clothed)}</span>
          <span class="pose-hot"><b>Hotter:</b> ${esc(pose.hotter)}</span>
        </figcaption>
      </figure>`;
    },
  };
})();
