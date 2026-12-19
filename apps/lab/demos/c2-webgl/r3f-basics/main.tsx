import { createRef, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { Canvas, useFrame, type ThreeElements, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Float, Html, Lightformer, MeshDistortMaterial, OrbitControls, RoundedBox, StatsGl } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Leva, useControls } from 'leva';

/**
 * The element drei's <Html> labels are appended to. Without an explicit portal, <Html> appends to
 * the canvas parent first and moves to R3F's event target once events connect. That move unmounts
 * each label's React root during a commit and React logs "Attempted to synchronously unmount a root".
 */
const stage = createRef<HTMLDivElement>();

/** A shape that eases its scale toward a target on hover and changes color on click. */
function Shape({ label, color, children, ...props }: ThreeElements['group'] & { label: string; color: string; children: React.ReactElement }) {
  const group = useRef<THREE.Group>(null!);
  const [hovered, setHovered] = useState(false);
  const [active, setActive] = useState(false);
  const { speed } = useControls('Animation', { speed: { value: 1, min: 0, max: 3, step: 0.05 } });

  // Runs every frame outside React's render cycle. `delta` keeps it frame-rate independent.
  useFrame((_state, delta) => {
    group.current.rotation.y += delta * 0.6 * speed;
    const target = hovered ? 1.25 : 1;
    const s = THREE.MathUtils.damp(group.current.scale.x, target, 8, delta);
    group.current.scale.setScalar(s);
  });

  return (
    <group {...props}>
      <Float speed={2 * speed} rotationIntensity={0.6} floatIntensity={0.8}>
        <group
          ref={group}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHovered(false); document.body.style.cursor = ''; }}
          onClick={() => setActive((a) => !a)}
        >
          <mesh castShadow>
            {children}
            <MeshDistortMaterial color={active ? '#ffd27a' : color} emissive={active ? '#ffb000' : color} emissiveIntensity={hovered ? 0.8 : 0.15} roughness={0.25} metalness={0.4} distort={hovered ? 0.35 : 0.1} speed={3} />
          </mesh>
        </group>
        <Html position={[0, -1.15, 0]} center portal={stage as React.RefObject<HTMLElement>}><div className="label">{label}{active ? ' · active' : ''}</div></Html>
      </Float>
    </group>
  );
}

function Scene() {
  const { bloom, vignette, autoRotate } = useControls('Look', {
    bloom: { value: 0.9, min: 0, max: 3, step: 0.05 },
    vignette: { value: 0.5, min: 0, max: 1, step: 0.01 },
    autoRotate: true,
  });
  return (
    <>
      <color attach="background" args={['#0a0c12']} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[4, 6, 3]} intensity={1.5} castShadow />
      {/* Environment built from local light panels: no HDR file to download. */}
      <Environment resolution={256}>
        <Lightformer intensity={2} position={[0, 4, -6]} scale={[10, 2, 1]} color="#8ab4ff" />
        <Lightformer intensity={1.5} position={[-6, 1, 0]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} color="#ff7ab6" />
        <Lightformer intensity={1} position={[6, 1, 0]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
      </Environment>

      <Shape position={[-2.4, 0.4, 0]} color="#8ab4ff" label="RoundedBox"><RoundedBox args={[1.2, 1.2, 1.2]} radius={0.18} /></Shape>
      <Shape position={[0, 0.6, 0]} color="#ff7ab6" label="TorusKnot"><torusKnotGeometry args={[0.55, 0.2, 160, 24]} /></Shape>
      <Shape position={[2.4, 0.4, 0]} color="#7dffb0" label="Icosahedron"><icosahedronGeometry args={[0.8, 8]} /></Shape>

      <ContactShadows position={[0, -1.2, 0]} opacity={0.6} scale={12} blur={2.4} far={4} />
      <OrbitControls makeDefault autoRotate={autoRotate} autoRotateSpeed={0.6} enablePan={false} minDistance={4} maxDistance={12} />
      <EffectComposer>
        <Bloom intensity={bloom} luminanceThreshold={0.6} mipmapBlur />
        <Vignette darkness={vignette} offset={0.3} />
      </EffectComposer>
    </>
  );
}

function App() {
  return (
    <>
      <div className="gl-stage" ref={stage}>
        <Canvas shadows="percentage" dpr={[1, 2]} camera={{ position: [0, 1.5, 7], fov: 45 }}>
          <Scene />
          <StatsGl className="stats-gl" parent={stage as React.RefObject<HTMLElement>} />
        </Canvas>
      </div>
      {createPortal(<Leva fill titleBar={{ title: 'Leva controls', drag: false }} />, document.getElementById('leva')!)}
    </>
  );
}

// No <StrictMode> here: drei's <Html> renders each label into its own React root and unmounts it in a
// layout-effect cleanup. StrictMode replays effects during the commit, which logs the same React error.
createRoot(document.getElementById('root')!).render(<App />);
