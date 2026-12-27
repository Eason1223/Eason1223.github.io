// Illustration space is 640 × 480. The runner stays centered while the trail moves.
(() => {
  const scene = document.querySelector('.run-scene');
  const canvas = scene.querySelector('canvas');
  const button = scene.querySelector('button');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = getComputedStyle(scene);
  const ink = theme.getPropertyValue('--ink').trim();
  const paper = theme.getPropertyValue('--paper').trim();
  const blue = '#2d81eb';
  const gold = '#ffc332';
  const rad = Math.PI / 180;
  const ground = 378;
  const paths = new Map();

  function shape(data, fill = null, stroke = ink, width = 3.5) {
    if (!paths.has(data)) paths.set(data, new Path2D(data));
    const path = paths.get(data);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }

  function oval(x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function place(x, y, rotation = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
  }

  // Ankle position along the trail, height above the ground, and shoe angle.
  // The first four poses are the planted phase. The foot travels with the trail.
  const stride = [
    [43, 18, 0], [21, 18, 0], [-1, 18, 0], [-23, 23, 12],
    [-46, 34, 36], [-77, 50, 54], [-106, 75, 69], [-101, 95, 78],
    [-85, 105, 81], [-65, 106, 76], [-46, 96, 65], [-19, 78, 46],
    [16, 68, 21], [49, 64, 1], [80, 56, -13], [67, 35, -9]
  ];

  function footPose(phase) {
    const position = phase * stride.length;
    const index = Math.floor(position);
    const t = position - index;
    const pose = offset => stride[(index + offset + stride.length) % stride.length];
    // Cubic interpolation keeps each joint moving smoothly across pose boundaries.
    return pose(0).map((value, axis) => {
      const a = pose(-1)[axis];
      const b = pose(1)[axis];
      const c = pose(2)[axis];
      return value + 0.5 * t * (b - a + t * (2*a - 5*value + 4*b - c + t * (3*(value - b) + c - a)));
    });
  }

  function sneaker(far) {
    shape('M-12 -7 Q-8 -9 -3 -5 Q4 -2 9 -9 L17 -1 Q20 3 34 6 Q40 8 37 14 Q31 19 -11 17 Q-17 16 -14 6Z', far ? '#efa514' : gold);
    shape('M-14 9 Q-3 7 7 11 Q27 14 37 9 Q41 16 28 17 L-13 17Z', paper, ink, 2.5);
    shape('M-7 6L-1 1L8 6M12 -3L8 1M18 1L14 5M23 4L20 7', null, paper, 2.5);
    shape('M-10 17L2 17M13 17L28 17', null, ink, 3.6);
  }

  function leg(phase, hipHeight, far) {
    const [x, height, shoeAngle] = footPose(phase);
    const y = hipHeight - height;
    // Two equal-length segments meet at the forward solution for the knee.
    const angle = -Math.atan2(x, y);
    const bend = Math.acos(Math.min(1, Math.hypot(x, y) / 134));
    const thigh = angle - bend;
    const kneeX = -67 * Math.sin(thigh);
    const kneeY = 67 * Math.cos(thigh);
    const skin = far ? '#dfe7e5' : paper;
    const upper = 'M-18 3L-10 66Q-9 78 2 77Q11 76 11 66L19 5Z';
    const lower = 'M-9 -3 Q-14 11 -10 24 L-6 67 L6 67 Q6 40 10 12 Q13 -9 2 -10 Q-6 -11 -9 -3Z';

    // Overlapping fills hide the seam at the bend without breaking the silhouette.
    for (const outline of [ink, null]) {
      place(0, 0, thigh);
      shape(upper, skin, outline, 6);
      ctx.restore();
      place(kneeX, kneeY, angle + bend);
      shape(lower, skin, outline, 6);
      ctx.restore();
    }
    place(kneeX, kneeY, angle + bend);
    shape('M-10 35 Q0 38 10 35 L8 69 L-8 69Z', paper, ink, 2.8);
    shape('M-9 41 Q0 44 9 41 M-8 46 Q0 49 9 46', null, ink, 2.8);
    ctx.restore();
    place(x, y, shoeAngle * rad);
    sneaker(far);
    ctx.restore();

    place(0, 0, thigh);
    shape('M-24 -8 Q-26 15 -21 43 Q1 46 21 40 L24 3 Q24 -19 3 -22Z', far ? '#314456' : ink);
    if (!far) shape('M-17 9L-15 36L-7 36', null, paper, 2.2);
    ctx.restore();
  }

  function arm(swing, far) {
    const upper = -(swing * 60 - 16) * rad;
    const forearm = -(swing * 57 + 89) * rad;
    const elbowX = -52 * Math.sin(upper);
    const elbowY = 52 * Math.cos(upper);
    const skin = far ? '#dfe7e5' : paper;
    const bicep = 'M-11 9L-9 52 Q-9 62 1 61 Q10 60 10 52 L12 9Z';
    const forearmAndHand = 'M-9 0 Q-10 11 -6 29 L-5 43 Q-14 52 -8 58 L-4 65 Q1 69 5 65 Q11 64 10 57 L6 43 L9 2 Q10 -10 -1 -9 Q-9 -9 -9 0Z';
    place(10 + 9 * swing, -73);
    for (const outline of [ink, null]) {
      place(0, 0, upper);
      shape(bicep, skin, outline, 6);
      ctx.restore();
      place(elbowX, elbowY, forearm);
      shape(forearmAndHand, skin, outline, 6);
      ctx.restore();
    }
    place(elbowX, elbowY, forearm);
    shape('M-8 56 Q-3 54 -2 49L2 54', null, ink, 2.5);
    ctx.restore();
    place(0, 0, upper);
    shape('M-17 -1Q-14 -19 2 -17 Q16 -15 17 1L20 29 Q0 26 -18 33Z', far ? '#2664b6' : blue);
    shape('M-16 25Q0 19 17 22', null, paper, 3.5);
    ctx.restore();
    ctx.restore();
  }

  function head(bounce) {
    place(20, -93, 0.035 * bounce);
    // Neck, profile, windblown hair and a single white earbud.
    shape('M-10 -23 L16 -24 L17 7 Q9 15 -11 4Z', paper);
    shape('M1 -22L16 -7L16 3Z', ink, null);
    shape('M-14 -32 Q-13 -60 17 -56 Q39 -54 38 -30 L45 -20 Q45 -17 38 -17 Q38 0 27 -2 L15 -5 Q5 -9 -2 -17Z', paper);
    shape('M-8 -11Q-18 -12 -26 -25L-19 -24Q-32 -31 -31 -44 Q-21 -36 -14 -43 Q-26 -44 -26 -57 Q-18 -51 -9 -56 Q-2 -66 11 -63 Q27 -70 34 -61 Q45 -62 44 -51 Q51 -46 41 -39 Q37 -35 31 -39 Q22 -34 18 -42 Q17 -33 10 -30 L10 -21 L3 -23 Q-1 -28 -7 -24Z', ink);
    shape('M-19 -39 Q-14 -38 -9 -42 M-5 -54L1 -56', null, paper, 2.1);
    shape('M5 -22 C0 -33 -13 -27 -7 -17 Q-4 -12 2 -14', paper, ink, 2.8);
    shape('M30 -31L35 -31M30 -12Q32 -10 37 -13', null, ink, 2.6);
    oval(33, -25, 1.9, 3.2, ink);
    shape('M-2 -22 Q3 -24 3 -18 L3 -10', null, ink, 3);
    ctx.restore();
  }

  function runner(phase) {
    const farPhase = (phase + 0.5) % 1;
    const bounce = Math.cos(4 * Math.PI * (phase - 0.125));
    const hipHeight = 139 - bounce * 9;
    const swing = Math.cos(2 * Math.PI * (phase - 0.375));
    oval(314, ground + 4, 68 + 15 * bounce, 4, '#e0d4b9');
    place(311, ground - hipHeight);
    leg(farPhase, hipHeight, true);
    arm(-swing, true);
    oval(0, -1, 26, 25, ink);
    leg(phase, hipHeight, false);
    place(0, -3, 0.022 * swing);
    head(bounce);
    shape('M9 -92Q18 -84 37 -86 Q49 -74 44 -54L31 -26 Q28 -18 35 -8 Q6 -2 -16 -6L-43 -5 L-36 -18 L-41 -21 Q-26 -36 -23 -55Q-16 -84 9 -92Z', blue);
    shape('M4 -89Q16 -79 39 -81 M-36 -18L-16 -25 M-30 -12L-21 -13M21 -17L31 -15', null, ink, 2.6);
    shape('M-21 -54L-8 -57L-21 -40Z', ink, null);
    arm(swing, false);
    ctx.restore();
    ctx.restore();
  }

  // Landscape layers wrap independently, so the panorama has no hard reset.
  function scrollLayer(offset, spacing, draw) {
    for (let x = -(offset % spacing); x < 640; x += spacing) {
      place(x, 0);
      draw();
      ctx.restore();
    }
  }

  function sunshine() {
    place(493, 132);
    oval(0, 0, 66, 66, gold);
    // The lower bands echo the strips of light on the water.
    shape('M-64.5 14H64.5A66 66 0 0 1 -64.5 14Z', '#ffb11b', null);
    shape('M-67 13H67M-64 29H64M-54 44H54M-42 57H42', null, paper, 4);
    ctx.restore();
  }

  function coast() {
    // Distant peaks and a sunlit headland jutting into the Pacific.
    shape('M0 275L28 253L46 251L105 209L122 205L156 176L171 181L191 202L206 209L244 242L255 239L286 254L303 251L348 275Z', '#bfdee1', null);
    shape('M156 176L171 181L191 202L206 209L244 242L207 230L177 207L180 220L162 197L143 202Z M105 209L122 205L99 231L104 220L71 243Z', '#95c5cd', null);
    shape('M0 275L45 268L78 249L108 244L155 225L188 237L218 234L255 253L289 258L327 275Z', '#80b7b3', null);
    shape('M0 275Q40 237 69 242T147 259L169 255L215 275Z', '#f2d392', null);
    shape('M0 275Q40 237 69 242T147 259L169 255L215 275H176L156 266L147 269L119 262L113 268L85 254L69 265L39 264L23 275Z', '#93b995', null);
    shape('M583 275L622 262L647 261L689 237L703 234L731 208L752 211L808 247L818 244L892 275Z', '#bfdee1', null);
    shape('M731 208L752 211L808 247L784 241L751 224L752 235Z', '#95c5cd', null);
    shape('M642 275L685 256L698 257L728 246L746 250L792 233L810 229L847 248L866 252L879 262L923 275Z', '#80b7b3', null);
  }

  function waves() {
    shape('M0 306Q56 298 121 305T249 304T370 306T509 305Q567 300 640 306V351H0Z', '#a4dfdb', null);
    shape('M24 287H57M68 287H82M214 296H265M273 296H285M410 285H449M561 295H578M31 319H66M155 313H195M206 313H215M324 323H351M499 317H568', null, paper, 3);
    shape('M47 300H103M117 300H127M261 286H281M364 293H391M476 303H511M396 316H439M238 323H275M65 327H86M602 315H625', null, '#62babc', 2.5);
  }

  function sailboat() {
    place(438, 294);
    shape('M-27 -2H24L17 4H-22Z', '#3c798b', null);
    shape('M-20 -6L3 -45V-6Z', paper, '#6595a1', 1.4);
    shape('M7 -37L21 -6H7Z', gold, null);
    shape('M-46 6H6M15 6H26', null, paper, 2.6);
    ctx.restore();
  }

  function palm(x, base, scale, lean) {
    const color = '#24615e';
    place(x, base, lean, scale);
    shape('M-6 0 Q-9 -89 16 -167 L19 -167 Q1 -98 6 0Z', color, color, 2);
    place(17, -163);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      for (let i = 0; i < 4; i++) {
        const angle = -0.94 + i * 0.61 + side * 0.095;
        place(0, 0, angle, [0.77, 1, 1.06, 0.76][i]);
        shape('M0 0Q30 -34 70 4 Q57 -3 50 -2L52 -6L45 -2L40 -2L41 -7L35 -2L27 -2L29 -6L22 -1L14 0L16 -4L9 0Z', color, color, 1.4);
        ctx.restore();
      }
      ctx.restore();
    }
    oval(0, 1, 7, 6, color);
    ctx.restore();
    ctx.restore();
  }

  function beach() {
    shape('M0 337Q60 325 119 337T270 336T450 339Q540 357 640 337V358H0Z', '#f6deb0', null);
    shape('M0 337Q60 325 119 337T270 336T450 339Q540 357 640 337', null, paper, 4);
  }

  function trees() {
    palm(486, 357, 1.03, 0.09);
    palm(553, 357, 0.72, -0.19);
    palm(953, 357, 0.83, -0.25);
    palm(116, 357, 0.61, -0.35);
    palm(743, 357, 0.53, 0.11);
    shape('M0 357 L36 356 Q62 339 74 350 Q90 334 112 352Q132 337 169 357 H417 Q440 339 454 351Q472 329 493 350Q510 327 530 348Q559 330 574 350Q590 339 611 357H651Q669 343 696 349Q725 336 754 357H890Q914 336 932 347Q948 338 973 357H1020V360H0Z', '#7eb59c', null);
    shape('M0 357H1020V378H0Z', paper, null);
  }

  function breeze() {
    shape('M0 125H63Q67 115 80 116Q88 102 107 109Q120 108 125 122H153M123 131H174M535 156H570Q578 145 590 148Q600 136 614 142L631 156H720M692 164H766M787 125H800', null, '#a4cbd4', 2.4);
    shape('M193 93Q202 90 210 100Q212 91 225 87 M227 115Q235 112 240 119Q241 112 250 110M170 116Q177 115 182 121Q186 115 193 115', null, '#52768a', 2.7);
  }

  function roadside() {
    shape('M15 357H102M116 357H204 M224 357H290M385 357H460M467 357H580 M9 380H70M82 380H215M247 380H301M361 380H523M543 380H626 M21 399H67 M155 411H228M358 395H391M425 406H550', null, '#8c8c78', 2.6);
    shape('M123 358L117 349 M127 357L128 344 M132 357L138 350 M559 357L554 350 M564 357L567 346', null, '#33796b', 2.6);
  }

  const cycle = 0.79;
  function draw(time) {
    ctx.setTransform(canvas.width / 640, 0, 0, canvas.height / 480, 0, 0);
    ctx.clearRect(0, 0, 640, 480);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    scrollLayer(7 * time, 800, breeze);
    sunshine();
    scrollLayer(18 * time, 1000, coast);
    ctx.fillStyle = '#89cedb';
    ctx.fillRect(0, 275, 640, 75);
    scrollLayer(39 * time, 640, waves);
    scrollLayer(12 * time, 880, sailboat);
    scrollLayer(60 * time, 640, beach);
    scrollLayer(92 * time, 1020, trees);
    scrollLayer(352 * time / cycle, 640, roadside);
    runner((time / cycle + 0.875) % 1);
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  let visible = false;
  let elapsed = 0;
  let lastFrame;
  let frame;

  function tick(now) {
    if (lastFrame !== undefined) elapsed += Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    draw(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    button.classList.toggle('paused', paused);
    button.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    lastFrame = undefined;
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    paused = !paused;
    update();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    if (paused) {
      elapsed = 0;
      draw(elapsed);
    }
    update();
  });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(scene);
  new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio, 3);
    canvas.width = Math.round(scene.clientWidth * scale);
    canvas.height = Math.round(scene.clientHeight * scale);
    draw(elapsed);
  }).observe(scene);
})();
