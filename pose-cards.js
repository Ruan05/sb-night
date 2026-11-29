// Photo suggestions are local artwork. No camera, file picker or message is opened.
(function () {
  const poses = [
    ['mirror-turn', 'Low mirror turn', 'Turn your back to the mirror, lean forward and look back over one shoulder. Hold the phone low.'],
    ['window-profile', 'Twist by the window', 'Stand with your back angled toward the mirror. Shift your weight to one hip and cross one foot behind the other.'],
    ['side-kneel', 'Side-on bed kneel', 'Sit back on your folded legs, keep your torso tall and turn the phone toward the mirror.'],
    ['angled-kneel', 'Open-knee mirror pose', 'Kneel facing the mirror with your knees angled out. Rest one forearm across your waist and raise the phone with the other.'],
    ['cushion-recline', 'Side recline', 'Lie on your side with both knees bent. Let your legs fill the foreground and hold the phone at shoulder height.'],
    ['over-the-shoulder', 'Seated over-the-shoulder', 'Sit with both legs folded to one side. Turn your shoulders toward the mirror and lift the phone in front of you.'],
    ['arms-raised', 'Low-angle recline', 'Recline with your knees bent and raised. Bring your arms overhead and frame the shot from low in front.'],
    ['chin-on-hands', 'Across the bed', 'Lie on your front and bend both knees so your feet lift behind you. Rest your chin in one hand and hold the phone in the other.'],
    ['seated-mirror', 'Knees-up mirror pose', 'Sit facing the mirror, bring one knee closer to it and let your feet cross loosely below.'],
    ['diagonal-kneel', 'Diagonal bed kneel', 'Fold one leg beneath you and extend the other knee out along the bed. Bring both hands up around the phone.'],
  ];
  const art = new URL('art/poses/', document.currentScript.src);
  window.PoseCards = {
    pick(rnd, previous) {
      return Number.isInteger(previous) && poses[previous]
        ? (previous + 1 + rnd(poses.length - 1)) % poses.length : rnd(poses.length);
    },
    render(index) {
      const pose = Number.isInteger(index) && poses[index];
      if (!pose) return '';
      const [slug, name, description] = pose;
      return `<figure class="pose-card">
        <div class="pose-art"><img src="${new URL(slug + '.webp?v=3', art).href}" width="355" height="443" alt="${description}"></div>
        <figcaption><strong>${name}</strong><span>${description}</span></figcaption>
      </figure>`;
    },
  };
})();
