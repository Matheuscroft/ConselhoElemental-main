import type { ZodiacModality } from '@/lib/sanctuary/zodiac';

/**
 * The aura's field, shared by the standalone aura (AuraElemental) and the
 * Sanctuary's effects scene, which draws the same field in its own context.
 */

/** How the three modalities move. Cardinal drives, fixed holds, mutable shifts. */
export const MOTION: Record<ZodiacModality, { rise: number; turbulence: number; pulse: number }> = {
  cardeal: { rise: 0.34, turbulence: 0.5, pulse: 1.5 },
  fixo: { rise: 0.19, turbulence: 0.3, pulse: 0.9 },
  mutavel: { rise: 0.27, turbulence: 0.85, pulse: 2.1 },
};

export const VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Brightest alpha the aura can reach (0..1). The soft curve saturates here, so
 * this is the one number to nudge by eye: 0.9 is bright, 0.8 is subtler.
 */
export const AURA_PEAK = 0.9;

export const FRAGMENT = `
precision highp float;
#define AURA_PEAK ${AURA_PEAK.toFixed(3)}
varying vec2 vUv;
uniform float uTime;
uniform vec3 uColour;
uniform float uScale;
uniform float uRise;
uniform float uTurbulence;
uniform float uPulse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float total = 0.0;
  float amplitude = 0.5;
  for (int octave = 0; octave < 4; octave++) {
    total += noise(p) * amplitude;
    p *= 2.03;
    amplitude *= 0.5;
  }
  return total;
}

void main() {
  // The quad is twice the body on each axis, so the body's own outline sits
  // at d = 1 and the field has room to burn out before the canvas edge --
  // otherwise the glow is cut off in a straight line and reads as a box.
  // Narrower than tall, like the body: with the same reach on both axes the ring stood far off the shoulders.
  vec2 p = (vUv - vec2(0.5)) / (vec2(0.19, 0.25) * uScale);
  float d = length(p);

  // Tongues of light climbing. The second fbm warps the first, which is what
  // keeps them from reading as stripes scrolling past.
  vec2 q = vec2(vUv.x * 3.6, vUv.y * 2.6 - uTime * uRise);
  float warped = fbm(q + fbm(q * 1.9) * uTurbulence);
  float tongues = smoothstep(0.26, 0.74, warped);

  // The aura lives OUTSIDE the silhouette: anything bright behind the body is
  // light the person's own sprite hides, so the shell starts at the outline.
  // The shell starts inside the outline and a wide soft bloom fills the gap around the body: one continuous
  // glow that fades outward, not a bright ring with a dark hollow between it and the person.
  float shell = smoothstep(0.62, 1.14, d) * (1.0 - smoothstep(1.18, 1.92, d));
  float bloom = (1.0 - smoothstep(0.2, 1.96, d)) * 0.34;

  // Thinner overhead than at the feet, the way heat leaves a body.
  float climb = mix(1.0, 0.32, smoothstep(0.40, 0.92, vUv.y));

  // Gentler contrast in the tongues: the light moves, but it no longer leaves bright and dark patches.
  float field = (shell * (0.55 + 0.95 * tongues) + bloom) * climb;
  float breath = 0.88 + 0.12 * sin(uTime * uPulse);

  // Soft tone-mapping instead of a hard clamp: the raw field reaches ~1.95 and
  // clamping flattened everything above 1 into a plateau of one flat colour.
  // The curve keeps a slope near 1 for the weak parts and saturates at AURA_PEAK.
  float a = AURA_PEAK * (1.0 - exp(-1.2 * field * breath));

  // Fade out before the quad's edge so the glow never ends in a straight line.
  // The fade is round, not one per axis: at higher levels the field is wide
  // enough to fill the quad, and two straight fades turned it into a column.
  vec2 edge = abs(vUv - 0.5) * 2.0;
  a *= 1.0 - smoothstep(0.66, 1.0, length(edge));

  gl_FragColor = vec4(uColour * a, a);
}
`;
