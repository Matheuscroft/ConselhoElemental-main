import { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import type { ZodiacModality } from '@/lib/sanctuary/zodiac';
import { FRAGMENT, MOTION, VERTEX } from './aura-shader';
import './aura-elemental.css';

/**
 * The aura around the character: light that belongs to the person, not to the
 * app. Its colour comes from their sign, its reach from their level.
 *
 * Drawn as one shader over a quad rather than as geometry. An aura is a field,
 * not an object — there is nothing to model, and a fragment shader is both the
 * honest way to express it and the one that costs a single draw call on a
 * phone.
 */

export interface AuraElementalProps {
  /** Hex from the person's sign. */
  readonly colour: string;
  /** Reach, from their level. */
  readonly scale: number;
  readonly modality: ZodiacModality;
  /** Still, for anyone who asked for less movement. */
  readonly reducedMotion?: boolean;
  /** Only the gradient, no WebGL: the device already gave up on a heavier scene. */
  readonly soGradiente?: boolean;
  readonly className?: string;
}

export default function AuraElemental({
  colour,
  scale,
  modality,
  reducedMotion = false,
  soGradiente = false,
  className,
}: AuraElementalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const uniformsRef = useRef<ShaderMaterial['uniforms'] | null>(null);

  /**
   * `data-mode` only tells the stylesheet whether the shader is carrying the
   * aura or the gradient is. Nothing in React reads it, so it is written to
   * the node instead of held in state, and the scene never re-renders to
   * announce that WebGL started.
   */
  const setMode = (mode: '3d' | 'simple') => {
    if (wrapRef.current) wrapRef.current.dataset.mode = mode;
  };

  // The shader is built once; colour, reach and motion arrive as uniforms, so
  // changing a sign or gaining a level never rebuilds the scene.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || soGradiente) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch {
      return;
    }

    let disposed = false;
    let lost = false;
    let frame = 0;
    let visible = true;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new PlaneGeometry(2, 2);
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        // Neutral until the effect below writes the person's own values, which
        // happens in the same commit, before anything is painted.
        uTime: { value: 0 },
        uColour: { value: new Color('#ffffff') },
        uScale: { value: 1 },
        uRise: { value: MOTION[modality].rise },
        uTurbulence: { value: MOTION[modality].turbulence },
        uPulse: { value: MOTION[modality].pulse },
      },
    });
    uniformsRef.current = material.uniforms;
    const quad = new Mesh(geometry, material);
    // The quad is written straight to clip space by the vertex shader, so it
    // sits on top of the camera in world terms and three would cull it before
    // ever drawing: no error, a healthy context, and an empty canvas.
    quad.frustumCulled = false;
    scene.add(quad);

    const draw = (seconds: number) => {
      if (disposed || lost) return;
      material.uniforms.uTime.value = seconds;
      renderer.render(scene, camera);
    };

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height || disposed) return;
      renderer.setSize(width, height, false);
      draw(material.uniforms.uTime.value);
    };

    const start = performance.now();
    const loop = (now: number) => {
      draw((now - start) / 1000);
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (!frame) return;
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // A still aura is a lit one, not a missing one: reduced motion draws the
    // field once and leaves it there.
    const play = () => {
      if (frame || disposed || lost || reducedMotion || !visible || document.hidden) return;
      frame = requestAnimationFrame(loop);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      stop();
      setMode('simple');
    };

    const onVisibility = () => (document.hidden ? stop() : play());
    const observer = new ResizeObserver(resize);
    const onScreen = new IntersectionObserver((avisos) => {
      const entry = avisos[avisos.length - 1];
      visible = entry?.isIntersecting ?? true;
      if (visible) play();
      else stop();
    });

    canvas.addEventListener('webglcontextlost', onContextLost);
    document.addEventListener('visibilitychange', onVisibility);
    observer.observe(canvas);
    onScreen.observe(canvas);

    resize();
    setMode('3d');
    if (reducedMotion) draw(0);
    else play();

    return () => {
      disposed = true;
      stop();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      document.removeEventListener('visibilitychange', onVisibility);
      observer.disconnect();
      onScreen.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      uniformsRef.current = null;
    };
  }, [modality, reducedMotion, soGradiente]);

  // Colour and reach change far more often than the scene does.
  useEffect(() => {
    const uniforms = uniformsRef.current;
    if (!uniforms) return;
    (uniforms.uColour.value as Color).set(colour);
    uniforms.uScale.value = scale;
  }, [colour, scale]);

  return (
    <div
      ref={wrapRef}
      className={className ? `aura-elemental ${className}` : 'aura-elemental'}
      data-mode="simple"
      aria-hidden="true"
      style={{ '--aura-cor': colour, '--aura-escala': scale } as React.CSSProperties}
    >
      <canvas ref={canvasRef} className="aura-elemental-tela" />
    </div>
  );
}
