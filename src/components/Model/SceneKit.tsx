'use client';

/** Shared pieces of a model scene: studio light, the ready signal, motion preference. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Tier } from '@/lib/three/materials';

/**
 * A soft room to reflect, a key light that casts the shadow, and a floor that
 * shows only the shadow. The room is built in the browser (no HDR download).
 */
export function Studio({ tier, floorY, reach = 6 }: { tier: Tier; floorY: number; reach?: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    gl.localClippingEnabled = true;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  const size = tier === 'high' ? 2048 : 1024;
  return (
    <>
      <hemisphereLight args={['#ffffff', '#d9d6cf', 0.35]} />
      <directionalLight position={[reach * 0.6, reach * 1.2, reach * 0.9]} intensity={1.6} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={6}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 0.1, reach * 6]} />
      </directionalLight>
      <directionalLight position={[-reach, reach * 0.4, -reach * 0.5]} intensity={0.35} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]} receiveShadow>
        <planeGeometry args={[reach * 8, reach * 8]} />
        <shadowMaterial transparent opacity={0.16} />
      </mesh>
    </>
  );
}

/**
 * Production renderer settings for every model. three.js reads back each
 * shader's log after linking to report errors; that read blocks until the GPU
 * has finished compiling, which on a phone stalls the page for hundreds of ms.
 * Keep the check in development, where the errors are wanted.
 */
export function tuneRenderer(gl: THREE.WebGLRenderer) {
  gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
}

/** Tells the frame the model is on screen, after two drawn frames. */
export function FirstFrames({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    if (n.current < 3 && ++n.current === 2) onReady();
  });
  return null;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(q.matches);
    const on = () => setReduced(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Dispose materials made for a component when it goes. */
export function useOwned<T extends { dispose: () => void }>(make: () => T, deps: unknown[]): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const v = useMemo(make, deps);
  useEffect(() => () => v.dispose(), [v]);
  return v;
}
