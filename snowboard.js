function setupSnowboard() {
  const board = document.querySelector('.snowboard');
  const poster = board.querySelector('img');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let turn = 0;
  let roll = 0;
  let pitch = 0;
  let frame = 0;
  let drag;
  let dragged = false;
  let moveTo;

  function showSide(nextTurn) {
    turn = nextTurn;
    const back = Math.abs(turn % 2) === 1;
    board.setAttribute('aria-pressed', String(back));
    poster.src = 'assets/img/snowboard/' + (back ? 'back' : 'front') + '.webp';
    poster.alt = back ? 'Black snowboard base with Eason Feng lettering' : 'Eason’s custom snowboard with a mountain print and black bindings';
    moveTo?.(turn * Math.PI, 0);
  }

  board.addEventListener('click', event => {
    if (event.detail && dragged) return;
    showSide(turn + 1);
  });

  function controls(draw) {
    roll = turn * Math.PI;
    let targetRoll = roll;
    let targetPitch = 0;

    function render() {
      const ease = reduceMotion.matches || drag ? 1 : 0.14;
      roll += (targetRoll - roll) * ease;
      pitch += (targetPitch - pitch) * ease;
      draw(roll, pitch);
      const remaining = Math.abs(targetRoll - roll) + Math.abs(targetPitch - pitch);
      frame = remaining > 0.001 ? requestAnimationFrame(render) : 0;
    }

    moveTo = (horizontal, vertical) => {
      targetRoll = horizontal;
      targetPitch = vertical;
      if (!frame) frame = requestAnimationFrame(render);
    };

    board.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      dragged = false;
      drag = { x: event.clientX, roll, id: event.pointerId };
      board.setPointerCapture(event.pointerId);
    });
    board.addEventListener('pointermove', event => {
      if (drag && event.pointerId === drag.id) {
        const delta = event.clientX - drag.x;
        if (Math.abs(delta) > 4) dragged = true;
        if (dragged) moveTo(drag.roll + delta / board.clientWidth * Math.PI * 2, 0);
      } else if (event.pointerType === 'mouse' && !reduceMotion.matches) {
        const rect = board.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        moveTo(turn * Math.PI + x * 0.65, y * 0.36);
      }
    });

    function release(event) {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      if (dragged) showSide(Math.round(targetRoll / Math.PI));
    }

    board.addEventListener('pointerup', release);
    board.addEventListener('lostpointercapture', release);
    board.addEventListener('pointerleave', () => {
      if (!drag) moveTo(turn * Math.PI, 0);
    });
    const resize = new ResizeObserver(() => draw(roll, pitch));
    resize.observe(board);
    moveTo(turn * Math.PI, 0);
  }

  async function initialize() {
    if (location.protocol === 'file:') return;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) return;
    const { createBoard } = await import('./board-model.js');
    const draw = await createBoard(canvas, gl);
    board.append(canvas);
    board.title = 'Drag to rotate or click to flip';
    draw(turn * Math.PI, 0);
    poster.hidden = true;
    canvas.addEventListener('webglcontextlost', () => {
      poster.hidden = false;
      canvas.hidden = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      canvas.hidden = false;
      draw(roll, pitch);
      poster.hidden = true;
    });
    controls(draw);
  }

  initialize().catch(() => {
    // Static front and back renders keep the flip button usable without WebGL.
    poster.hidden = false;
  });
}

setupSnowboard();
