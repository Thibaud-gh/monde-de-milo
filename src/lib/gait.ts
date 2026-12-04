// How Milo and the mouse walk and run, seen from the side and facing left.
//
// A walk always has a foot on the ground: the foot lands on its heel, stays flat while the
// body passes over it, and pushes off from the toes while the other foot is already down.
// The hips are lowest just after a foot lands and highest as the legs pass each other.
// A run is not a fast walk: each foot is down for less than half the cycle, so between
// two steps nothing touches the ground. The body leans forward, the back foot kicks up
// towards the bottom, the knee drives forward, and the hips are highest in mid-air.
//
// Lengths are counted in leg segments (hip to knee, and knee to ankle, are 1 each), so
// the same angles serve Milo's legs and the mouse's short ones.

export type Gait = {
  // Seconds for two steps.
  seconds: number;
  // Share of the cycle a foot spends on the ground.
  stance: number;
  // How far ahead of the hip the foot lands, and how far behind it leaves.
  front: number;
  back: number;
  // Height of the hip above the ankle of a flat foot; 2 would be a straight leg.
  hip: number;
  // How much the hips rise and sink, and when in the cycle they are highest.
  bob: number;
  high: number;
  // How high the swinging foot is carried, and where in the swing it peaks (1 = middle).
  lift: number;
  liftSkew: number;
  // The foot's tilt in degrees through the cycle: toes up is positive, heel up negative.
  foot: [number, number][];
  // Arm swing in degrees, how late it peaks after the foot lands, and the body's lean.
  arm: number;
  armLate: number;
  lean: number;
};

export const gaits = {
  walk: {
    seconds: 1.3,
    stance: 0.6,
    front: 0.7,
    back: 0.7,
    hip: 1.86,
    bob: 0.05,
    high: 0.3,
    lift: 0.28,
    liftSkew: 1,
    foot: [
      [0, 18],
      [0.08, 0],
      [0.38, 0],
      [0.6, -30],
      [0.75, -15],
      [0.9, 10],
      [1, 18],
    ],
    arm: 22,
    armLate: 0,
    lean: 0,
  },
  run: {
    seconds: 0.6,
    stance: 0.32,
    front: 0.5,
    back: 1,
    hip: 1.72,
    bob: 0.14,
    high: 0.41,
    lift: 1,
    liftSkew: 0.75,
    foot: [
      [0, 6],
      [0.05, 0],
      [0.15, 0],
      [0.32, -45],
      [0.52, -60],
      [0.8, -20],
      [1, 6],
    ],
    arm: 40,
    armLate: 0.09,
    lean: 10,
  },
} satisfies Record<string, Gait>;
export type GaitName = keyof typeof gaits;

// The foot is a thick rounded bar from the ankle to the toes: `sole` is half its
// thickness, so the ground is that far under the ankle of a flat foot.
export const sole = 0.3;
export const footLength = 0.65;
const toe = { x: -footLength, y: 0 };
const heel = { x: 0, y: 0 };

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (angle: number) => (angle * 180) / Math.PI;
// Turn a point the way CSS does: clockwise on screen, where y points down.
function turn(point: { x: number; y: number }, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

function footTilt({ foot }: Gait, t: number) {
  const next = foot.findIndex(([at]) => at > t);
  const [from, a] = foot[next - 1];
  const [to, b] = foot[next];
  const u = (t - from) / (to - from);
  return a + (b - a) * u * u * (3 - 2 * u);
}

// One leg at a moment of the cycle (0 is the foot landing). The angles are the ones each
// joint turns by, on top of the joint above it, starting from a leg hanging straight down.
export function legPose(gait: Gait, time: number) {
  const t = ((time % 1) + 1) % 1;
  const swing = t < gait.stance ? undefined : (t - gait.stance) / (1 - gait.stance);
  // Where a flat foot would be: carried back by the ground, then swung forward.
  const forward =
    swing === undefined
      ? gait.front - (gait.front + gait.back) * (t / gait.stance)
      : -gait.back + ((gait.front + gait.back) * (1 - Math.cos(Math.PI * swing))) / 2;
  const raised = swing === undefined ? 0 : gait.lift * Math.sin(Math.PI * swing ** gait.liftSkew);
  const tilt = radians(footTilt(gait, t));
  // The foot rests on its toes when the heel is up, and on its heel otherwise.
  const rest = tilt < 0 ? toe : heel;
  const turned = turn(rest, tilt);
  const ankle = { x: -forward + rest.x - turned.x, y: -raised - sole - turned.y };
  const hipHeight = sole + gait.hip + gait.bob * Math.cos(4 * Math.PI * (t - gait.high));
  const reach = Math.min(Math.hypot(ankle.x, ankle.y + hipHeight), 1.995);
  const towards = Math.atan2(-ankle.x, ankle.y + hipHeight);
  const bend = Math.acos(reach / 2);
  const thigh = towards + bend;
  const shin = towards - bend;
  return {
    hip: degrees(thigh),
    knee: degrees(shin - thigh),
    ankle: degrees(tilt - shin),
    // How far the hips sit below where straight legs would hold them.
    drop: 2 + sole - hipHeight,
    onGround: swing === undefined,
  };
}

// Where that leg's foot ends up, joint by joint as the browser turns it: the height of
// its lowest point above the ground.
export function footHeight(gait: Gait, time: number) {
  const pose = legPose(gait, time);
  const about = (point: { x: number; y: number }, y: number, angle: number) => {
    const turned = turn({ x: point.x, y: point.y - y }, radians(angle));
    return { x: turned.x, y: turned.y + y };
  };
  const lowest = [toe, heel].map(point => {
    let at = about({ x: point.x, y: point.y + 2 }, 2, pose.ankle);
    at = about(at, 1, pose.knee);
    at = about(at, 0, pose.hip);
    return at.y + pose.drop + sole;
  });
  return 2 + sole - Math.max(...lowest);
}

// How high a run's flight carries the body, from 0 to 1: nothing while a foot is on the
// ground, and an arc between two steps. A figure with short legs sets `--air` to be seen
// leaving the ground: the mouse's own legs would lift her by a few pixels only.
export function flight(gait: Gait, time: number) {
  const half = (((time % 0.5) + 0.5) % 0.5) * 2;
  const stance = gait.stance * 2;
  if (stance >= 1 || half <= stance) return 0;
  const through = (half - stance) / (1 - stance);
  return 4 * through * (1 - through);
}

// How long a tuft of grass takes to slide past under the feet, so that a foot on the
// ground does not slip on it.
export function groundSeconds(gait: Gait, leg: number, distance: number) {
  return (distance * gait.stance * gait.seconds) / ((gait.front + gait.back) * leg);
}

const frames = 30;
const round = (value: number) => Number(value.toFixed(2));

// The stylesheet for both gaits. Written to src/garden-gait.css by gait.test.ts.
export function gaitCss() {
  const lines = ['/* Written from src/lib/gait.ts by its test. Change the numbers there, not here. */'];
  for (const [name, gait] of Object.entries(gaits) as [GaitName, Gait][]) {
    const steps = Array.from({ length: frames + 1 }, (_, i) => ({
      at: round((i / frames) * 100),
      ...legPose(gait, i / frames),
      air: round(flight(gait, i / frames)),
    }));
    const keyframes = (part: string, value: (step: (typeof steps)[number]) => string) => {
      lines.push(`@keyframes gait-${name}-${part} {`);
      for (const step of steps) lines.push(`  ${step.at}% {`, `    transform: ${value(step)};`, '  }');
      lines.push('}');
    };
    lines.push(
      `.gait-${name} {`,
      `  --gait: ${gait.seconds}s;`,
      '}',
      `.gait-${name} .gait-torso {`,
      `  transform: rotate(${-gait.lean}deg);`,
      '}',
    );
    for (const part of ['bob', 'hip', 'knee', 'ankle'])
      lines.push(
        `.gait-${name} .gait-${part} {`,
        `  animation: gait-${name}-${part} var(--gait) linear infinite;`,
        '}',
      );
    // The far leg is half a cycle behind the near one.
    for (const part of ['hip', 'knee', 'ankle'])
      lines.push(
        `.gait-${name} .gait-far .gait-${part} {`,
        '  animation-delay: calc(var(--gait) / -2);',
        '}',
      );
    // The arm on the side we see swings back as its leg comes forward.
    lines.push(
      `.gait-${name} .gait-arm {`,
      `  animation: gait-${name}-arm calc(var(--gait) / 2) ease-in-out infinite alternate;`,
      `  animation-delay: calc(var(--gait) * ${round(-gait.armLate)});`,
      '}',
      `.gait-${name} .gait-arm.gait-far {`,
      `  animation-delay: calc(var(--gait) * ${round(-gait.armLate - 0.5)});`,
      '}',
      `@keyframes gait-${name}-arm {`,
      '  from {',
      `    transform: rotate(${-gait.arm}deg);`,
      '  }',
      '  to {',
      `    transform: rotate(${gait.arm}deg);`,
      '  }',
      '}',
    );
    keyframes(
      'bob',
      step =>
        `translateY(calc(var(--leg) * ${round(step.drop)}${step.air ? ` - var(--air, 0px) * ${step.air}` : ''}))`,
    );
    keyframes('hip', step => `rotate(${round(step.hip)}deg)`);
    keyframes('knee', step => `rotate(${round(step.knee)}deg)`);
    keyframes('ankle', step => `rotate(${round(step.ankle)}deg)`);
  }
  return `${lines.join('\n')}\n`;
}
