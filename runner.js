// Illustration space is 640 × 480. The runner stays centered while the trail moves.
(() => {
  const scene = document.querySelector('.run-scene');
  const canvas = scene.querySelector('canvas');
  const button = scene.querySelector('button');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const ink = '#181919';
  const paper = '#fafaf8';
  const orange = '#f35a29';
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
    shape('M-12 -7 Q-8 -9 -3 -5 Q4 -2 9 -9 L17 -1 Q20 3 34 6 Q40 8 37 14 Q31 19 -11 17 Q-17 16 -14 6Z', far ? '#ce4521' : orange);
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
    const skin = far ? '#deded9' : paper;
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
    shape('M-24 -8 Q-26 15 -21 43 Q1 46 21 40 L24 3 Q24 -19 3 -22Z', far ? '#343432' : ink);
    if (!far) shape('M-17 9L-15 36L-7 36', null, paper, 2.2);
    ctx.restore();
  }

  function arm(swing, far) {
    const upper = -(swing * 60 - 16) * rad;
    const forearm = -(swing * 57 + 89) * rad;
    const elbowX = -52 * Math.sin(upper);
    const elbowY = 52 * Math.cos(upper);
    const skin = far ? '#deded9' : paper;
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
    shape('M-17 -1Q-14 -19 2 -17 Q16 -15 17 1L20 29 Q0 26 -18 33Z', far ? '#d44a23' : orange);
    shape('M-16 27Q0 21 18 24', null, ink, 2.2);
    if (!far) {
      // Miniature version of the header monogram on the sleeve.
      shape('M-7 1H1L0 4H-5L-5.5 6H-1L-1.5 8H-6L-6.5 10H-2L-2.5 12H-10ZM2 1H10L9 4H4L3.5 6H8L7 9H3L2 12H-1Z', paper, null);
    }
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
    oval(314, ground + 4, 68 + 15 * bounce, 4, '#d9d9d4');
    place(311, ground - hipHeight);
    leg(farPhase, hipHeight, true);
    arm(-swing, true);
    oval(0, -1, 26, 25, ink);
    leg(phase, hipHeight, false);
    place(0, -3, 0.022 * swing);
    head(bounce);
    shape('M9 -92Q18 -84 37 -86 Q49 -74 44 -54L31 -26 Q28 -18 35 -8 Q6 -2 -16 -6L-43 -5 L-36 -18 L-41 -21 Q-26 -36 -23 -55Q-16 -84 9 -92Z', orange);
    shape('M4 -89Q16 -79 39 -81 M-36 -18L-16 -25 M-30 -12L-21 -13M21 -17L31 -15', null, ink, 2.6);
    shape('M-21 -54L-8 -57L-21 -40Z', ink, null);
    arm(swing, false);
    ctx.restore();
    ctx.restore();
  }

  // Landscape layers wrap independently, so the panorama has no hard reset.
  function scrollLayer(offset, spacing, draw) {
    // Start the next tile early to include the mountain that extends past its edge.
    for (let x = -(offset % spacing); x < 720; x += spacing) {
      place(x, 0);
      draw();
      ctx.restore();
    }
  }

  function mountain() {
    shape('M-216 0L-158 -42L-136 -51L-114 -83L-93 -76L-71 -92L-63 -89L-29 -141L-17 -143L2 -172L19 -148L32 -140L59 -99L75 -93L91 -70L105 -81L135 -52L143 -53L161 -28L214 0',
      paper, '#969893', 2.4);
    shape('M2 -170L22 -111L15 -114L32 -69L26 -75L45 -43L70 -26L58 -49L100 -29L79 -49L92 -68L74 -91L58 -98L32 -139L18 -147Z', '#d8d9d5', null);
    shape('M-29 -140L-26 -111L-19 -117L-42 -69L-40 -83L-66 -58L-50 -90L-68 -81L-59 -94Z M-114 -81L-110 -58L-94 -42L-102 -59L-70 -38L-86 -64Z M106 -80L122 -50L143 -30L141 -51L135 -50Z', '#e2e3de', null);
    shape('M-32 -137L-19 -142L-23 -128L-13 -134L-14 -120L3 -140L13 -120L20 -126L38 -106M-71 -90L-79 -71 M-38 -95L-60 -64L-56 -64L-69 -49 M-7 -108L-22 -74 M-102 -76L-94 -71L-92 -75 M83 -57L104 -80 M29 -137L42 -105L47 -97', null, '#a2a49e', 2);
  }

  function ridges() {
    place(165, 339, 0, 1.09);
    mountain();
    ctx.restore();
    place(525, 346, 0, 0.62);
    mountain();
    ctx.restore();
    place(799, 343, 0, 0.9);
    ctx.scale(-1, 1);
    mountain();
    ctx.restore();
    shape('M0 289Q56 258 134 292T261 302Q352 258 460 293T666 284T829 293Q918 333 1000 289V366H0Z', '#efefeb', null);
    shape('M0 322 Q71 348 163 312T360 326Q474 337 547 311T765 317Q863 287 1000 322L1000 367H0Z', paper, '#c3c5be', 2);
  }

  function palm(x, base, scale, lean) {
    const color = '#646963';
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

  function trees() {
    palm(486, 357, 1.03, 0.09);
    palm(545, 357, 0.7, -0.23);
    palm(936, 357, 0.78, -0.25);
    palm(116, 357, 0.5, -0.35);
    for (const [x, size] of [[51, 0.65], [75, 0.9], [146, 0.38], [685, 0.76], [716, 1.1], [748, 0.54]]) {
      place(x, 356, 0, size);
      shape('M-2 0V-10L-20 -7L-10 -26L-16 -24L-4 -45L-11 -42L0 -70L10 -42L5 -45L16 -24L9 -27L21 -7L2 -11V0Z', '#92968e', null);
      ctx.restore();
    }
    shape('M0 357 L36 356 Q62 339 74 350 Q90 334 112 352Q132 337 169 357 H417 Q440 339 454 351Q472 329 493 350Q510 327 530 348Q559 330 574 350Q590 339 611 357H651Q669 343 696 349Q725 336 754 357H890Q914 336 932 347Q948 338 973 357H1020V370H0Z', '#b0b4ab', null);
    shape('M0 357H1020V378H0Z', paper, null);
  }

  function breeze() {
    shape('M-15 125H63Q67 115 80 116Q88 102 107 109Q120 108 125 122H153M123 131H174M467 175H510Q518 165 528 168Q538 156 550 162L567 174H620M710 137H789', null, '#c5c7c1', 2.4);
    shape('M193 93Q202 90 210 100Q212 91 225 87 M227 115Q235 112 240 119Q241 112 250 110M170 116Q177 115 182 121Q186 115 193 115', null, '#767a75', 2.7);
  }

  function roadside() {
    shape('M15 357H102M116 357H204 M224 357H290M385 357H460M467 357H580 M9 380H70M82 380H215M247 380H301M361 380H523M543 380H626 M21 399H67 M155 411H228M358 395H391M425 406H550', null, '#747973', 2.6);
    shape('M123 358L117 349 M127 357L128 344 M132 357L138 350 M559 357L554 350 M564 357L567 346', null, '#646963', 2.6);
  }

  const cycle = 0.79;
  function draw(time) {
    ctx.setTransform(canvas.width / 640, 0, 0, canvas.height / 480, 0, 0);
    ctx.clearRect(0, 0, 640, 480);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    oval(460, 133, 38, 38, orange);
    scrollLayer(7 * time, 800, breeze);
    scrollLayer(18 * time, 1000, ridges);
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
