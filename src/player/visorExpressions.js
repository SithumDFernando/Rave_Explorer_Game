const face = (label, eyes, mouth, accent) => ({ label, eyes, mouth, accent });

export const visorExpressions = [
  face('Neutral', null, null),
  face('Happy', ['arc', 'arc'], 'smile'),
  face('Surprised', ['wide', 'wide'], 'gasp'),
  face('Exhausted', ['low', 'low'], 'pant'),
  face('Angry', ['angry-left', 'angry-right'], 'frown'),
  face('Fight mode', ['focus-left', 'focus-right'], 'flat'),
  face('Victory', ['arc', 'arc'], 'grin', 'sparkles'),
  face('Sad', ['sad-left', 'sad-right'], 'frown'),
  face('Talking', ['dot', 'dot'], 'speech'),
  face('Laughing', ['squeeze-left', 'squeeze-right'], 'laugh'),
  face('Wink', ['dot', 'line'], 'smirk'),
  face('Love', ['heart', 'heart'], 'smile'),
  face('Starstruck', ['star', 'star'], 'grin'),
  face('Puzzled', ['tall', 'low'], 'tilde', 'question'),
  face('Suspicious', ['low', 'tall'], 'smirk'),
  face('Bored', ['low', 'low'], 'flat'),
  face('Embarrassed', ['small', 'small'], 'small', 'blush'),
  face('Scared', ['wide', 'wide'], 'tremble'),
  face('Worried', ['sad-left', 'sad-right'], 'tremble'),
  face('Crying', ['cry', 'cry'], 'frown', 'tears'),
  face('Sleepy', ['closed', 'closed'], 'snore', 'sleep'),
  face('Dizzy', ['spiral', 'spiral'], 'tilde'),
  face('Glitched', ['cross', 'cross'], 'flat', 'glitch'),
  face('Pouting', ['angry-left', 'angry-right'], 'pout', 'blush'),
  face('Playful', ['dot', 'line'], 'tongue'),
  face('Unimpressed', ['line', 'line'], 'tilde'),
  face('Determined', ['focus-left', 'focus-right'], 'smirk', 'sparkles'),
  face('Shocked', ['ring', 'ring'], 'gasp'),
  face('Singing', ['arc', 'arc'], 'sing', 'notes'),
];

const eyePaths = {
  arc: 'M-23 7 Q0 -25 23 7',
  closed: 'M-22 -2 Q0 17 22 -2',
  line: 'M-23 0 H23',
  'squeeze-left': 'M-20 -13 L15 0 -20 13',
  'squeeze-right': 'M20 -13 L-15 0 20 13',
  'sad-left': 'M-22 3 Q-6 9 20 -8',
  'sad-right': 'M22 3 Q6 9 -20 -8',
  cry: 'M-22 -6 Q0 13 22 -6',
  cross: 'M-15 -15 L15 15 M15 -15 L-15 15',
  spiral: 'M0 1 C-12 -15 23 -18 19 4 C15 28 -25 22 -25 -5 C-25 -16 -15 -27 0 -28',
};

const filledEyes = {
  'angry-left': 'M-24 -17 L23 1 Q18 19 0 18 Q-21 17 -24 -17 Z',
  'angry-right': 'M24 -17 L-23 1 Q-18 19 0 18 Q21 17 24 -17 Z',
  'focus-left': 'M-24 -8 L23 0 L17 12 -21 9 Z',
  'focus-right': 'M24 -8 L-23 0 L-17 12 21 9 Z',
  heart: 'M0 23 C-8 14 -27 3 -27 -10 C-27 -22 -10 -26 0 -13 C10 -26 27 -22 27 -10 C27 3 8 14 0 23 Z',
  star: 'M0 -26 L7 -9 27 -8 12 5 16 25 0 14 -16 25 -12 5 -27 -8 -7 -9 Z',
};

const eyeSizes = { dot: [17, 19], wide: [23, 27], tall: [16, 25], low: [22, 6], small: [11, 12], ring: [22, 27] };

const mouthPaths = {
  smile: 'M-28 -5 Q0 22 28 -5',
  frown: 'M-22 7 Q0 -15 22 7',
  flat: 'M-22 0 H22',
  smirk: 'M-25 5 Q5 13 26 -9',
  tilde: 'M-23 3 Q-12 -9 0 1 T23 -2',
  tremble: 'M-26 2 L-15 -5 -5 3 5 -5 15 3 26 -2',
  pout: 'M-18 -2 Q0 8 18 -2 M-10 9 Q0 16 10 9',
};

const accents = {
  sparkles: 'M37 122 v14 m-7 -7 h14 M283 122 v14 m-7 -7 h14',
  question: 'M258 43 Q245 25 271 23 Q291 22 284 36 L273 45 M273 55 v1',
  tears: 'M82 101 Q67 128 82 134 Q98 130 82 101 M238 101 Q223 128 238 134 Q254 130 238 101',
  blush: 'M48 113 l-7 9 M62 113 l-7 9 M272 113 l-7 9 M286 113 l-7 9',
  sleep: 'M259 45 h17 l-17 15 h17 M282 22 h13 l-13 13 h13',
  glitch: 'M37 128 h17 m-11 10 h12 M267 125 h18 m-11 10 h14',
  notes: 'M46 126 V106 l14 -4 M40 128 h6 M272 131 v-14 l15 -4 M266 132 h6',
};

export function drawVisorExpression(ctx, expression, frame = 0) {
  ctx.clearRect(0, 0, 320, 180);
  ctx.fillStyle = ctx.strokeStyle = '#ffd16b';
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  for (const [i, eye] of expression.eyes.entries()) {
    ctx.save();
    ctx.translate(i === 0 ? 82 : 238, 78);
    if (eyePaths[eye]) ctx.stroke(new Path2D(eyePaths[eye]));
    else if (filledEyes[eye]) ctx.fill(new Path2D(filledEyes[eye]));
    else {
      ctx.beginPath();
      ctx.ellipse(0, 0, ...eyeSizes[eye], 0, 0, Math.PI * 2);
      if (eye === 'ring') ctx.stroke();
      else ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(160, 136);
  const mouth = expression.mouth;
  if (mouthPaths[mouth]) ctx.stroke(new Path2D(mouthPaths[mouth]));
  else if (mouth === 'grin' || mouth === 'laugh' || mouth === 'tongue') {
    const shape = {
      grin: 'M-35 -9 H35 Q25 21 0 21 Q-25 21 -35 -9 Z',
      laugh: 'M-32 -11 H32 Q25 33 0 29 Q-24 33 -32 -11 Z',
      tongue: 'M-27 -4 Q1 14 28 -7 L21 10 Q16 13 15 23 Q5 32 -2 17 L-4 12 Q-20 9 -27 -4 Z',
    };
    ctx.fill(new Path2D(shape[mouth]));
    if (mouth === 'grin' || mouth === 'laugh') {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#4f2f08';
      ctx.stroke(new Path2D('M-24 -2 H24'));
    }
  } else {
    const sizes = {
      gasp: [13, 19], small: [7, 5],
      pant: [19, [5, 8, 11, 8][frame % 4]],
      snore: [[7, 8, 10, 8][frame % 4], 6],
      sing: [[12, 17, 14, 19][frame % 4], 14],
      speech: [[15, 2], [23, 9], [12, 14], [20, 7], [12, 3], [10, 11]][frame % 6],
    };
    ctx.beginPath();
    ctx.ellipse(0, 0, ...sizes[mouth], 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (expression.accent) {
    ctx.lineWidth = 4;
    ctx.globalAlpha = .8;
    ctx.stroke(new Path2D(accents[expression.accent]));
    ctx.globalAlpha = 1;
  }
}
