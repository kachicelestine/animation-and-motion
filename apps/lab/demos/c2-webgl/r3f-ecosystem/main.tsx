import { StrictMode, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { Container, Text, withOpacity } from '@react-three/uikit';
import { XR, createXRStore } from '@react-three/xr';
import { signal } from '@preact/signals-core';

const supported = () => Promise.all([
  navigator.xr?.isSessionSupported('immersive-vr').catch(() => false) ?? false,
  navigator.xr?.isSessionSupported('immersive-ar').catch(() => false) ?? false,
]);

// Without a real headset on localhost, install an emulated Quest 3 (Meta's IWER) with its control panel.
// createXRStore can do this itself (`emulate` option), but desktop Chrome always has navigator.xr, and
// IWER 2.9 then skips installing unless given forceInstall, which @react-three/xr 6.6 doesn't pass.
let emulated = false;
const [nativeVR, nativeAR] = await supported();
if (location.hostname === 'localhost' && !nativeVR && !nativeAR) {
  const [{ XRDevice, metaQuest3 }, { DevUI }] = await Promise.all([import('iwer'), import('@iwer/devui')]);
  const device = new XRDevice(metaQuest3);
  device.installRuntime({ forceInstall: true });
  device.installDevUI(DevUI);
  emulated = true;
}
const store = createXRStore({ emulate: false });

const status = document.getElementById('xr-status')!;
supported().then(([vr, ar]) => {
  status.textContent = navigator.xr
    ? `immersive-vr: ${vr ? 'yes' : 'no'} · immersive-ar: ${ar ? 'yes' : 'no'}${emulated ? ' (emulated Quest 3: use the emulator panel to move the headset and controllers)' : ''}`
    : 'WebXR is not available in this browser';
});
document.getElementById('enter-vr')!.addEventListener('click', () => store.enterVR().catch((e) => { status.textContent = `Could not start VR: ${e.message}`; }));
document.getElementById('enter-ar')!.addEventListener('click', () => store.enterAR().catch((e) => { status.textContent = `Could not start AR: ${e.message}`; }));

const COLORS = ['#8ab4ff', '#ff7ab6', '#7dffb0', '#ffd27a', '#b07bff'];
type Body = { id: number; position: [number, number, number]; color: string; sphere: boolean };
let nextId = 0;
const makeBodies = (n: number): Body[] => Array.from({ length: n }, () => ({
  id: nextId++,
  position: [(Math.random() - 0.5) * 2, 3 + Math.random() * 4, -2 + (Math.random() - 0.5) * 2],
  color: COLORS[nextId % COLORS.length],
  sphere: Math.random() < 0.4,
}));

/** A uikit button: a Container with hover/active styles. */
function Button({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Container onClick={onClick} backgroundColor="#2b4a86" hover={{ backgroundColor: '#3d63ad' }} active={{ backgroundColor: '#5b84d6' }} borderRadius={10} paddingX={16} paddingY={8} cursor="pointer">
      <Text color="white" fontSize={16} fontWeight="semi-bold">{label}</Text>
    </Container>
  );
}

function Scene() {
  const [bodies, setBodies] = useState<Body[]>(() => makeBodies(25));
  const refs = useRef(new Map<number, RapierRigidBody>());
  // A signal updates the uikit text every frame without re-rendering React.
  const awake = useMemo(() => signal('0 moving'), []);

  useFrame(() => {
    let moving = 0;
    for (const body of refs.current.values()) if (!body.isSleeping()) moving++;
    awake.value = `${moving} moving`;
  });

  const shake = () => {
    for (const body of refs.current.values()) body.applyImpulse({ x: (Math.random() - 0.5) * 2, y: 4 + Math.random() * 2, z: (Math.random() - 0.5) * 2 }, true);
  };

  return (
    <>
      <color attach="background" args={['#0a0c12']} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 6, 2]} intensity={2} castShadow />
      <Physics gravity={[0, -9.81, 0]}>
        {/* Floor and low walls */}
        <RigidBody type="fixed">
          <CuboidCollider args={[3, 0.1, 3]} position={[0, -0.1, -2]} />
          <CuboidCollider args={[3, 0.5, 0.1]} position={[0, 0.5, -5]} />
          <CuboidCollider args={[3, 0.5, 0.1]} position={[0, 0.5, 1]} />
          <CuboidCollider args={[0.1, 0.5, 3]} position={[-3, 0.5, -2]} />
          <CuboidCollider args={[0.1, 0.5, 3]} position={[3, 0.5, -2]} />
          <mesh position={[0, -0.1, -2]} receiveShadow><boxGeometry args={[6, 0.2, 6]} /><meshStandardMaterial color="#1c2230" /></mesh>
        </RigidBody>
        {bodies.map((b) => (
          <RigidBody
            key={b.id}
            position={b.position}
            colliders={b.sphere ? 'ball' : 'cuboid'}
            restitution={0.3}
            ref={(api) => { if (api) refs.current.set(b.id, api); else refs.current.delete(b.id); }}
          >
            <mesh castShadow>
              {b.sphere ? <sphereGeometry args={[0.2, 20, 14]} /> : <boxGeometry args={[0.35, 0.35, 0.35]} />}
              <meshStandardMaterial color={b.color} roughness={0.4} />
            </mesh>
          </RigidBody>
        ))}
      </Physics>

      {/* uikit: a flexbox panel placed in the world with a wrapping group (uikit ignores position props). */}
      <group position={[0, 1.6, -5.2]}>
        <Container sizeX={2.6} sizeY={1.3} flexDirection="column" alignItems="center" justifyContent="center" gap={14} padding={20} backgroundColor={withOpacity("#13161d", 0.9)} borderRadius={20} borderWidth={2} borderColor="#262b36">
          <Text color="#e7e9ee" fontSize={26} fontWeight="bold">uikit panel</Text>
          <Text color="#7dffb0" fontSize={18}>{bodies.length} bodies</Text>
          <Text color="#9aa3b2" fontSize={16}>{awake}</Text>
          <Container flexDirection="row" gap={10}>
            <Button label="Spawn 10" onClick={() => setBodies((bs) => [...bs, ...makeBodies(10)])} />
            <Button label="Shake" onClick={shake} />
            <Button label="Reset" onClick={() => setBodies(makeBodies(25))} />
          </Container>
        </Container>
      </group>
    </>
  );
}

function App() {
  return (
    <div className="gl-stage">
      <Canvas shadows="percentage" dpr={[1, 2]} camera={{ position: [0, 2.6, 4.5], fov: 55 }} style={{ touchAction: 'none' }}>
        <XR store={store}>
          <Scene />
        </XR>
        <OrbitControls target={[0, 1, -2.5]} enablePan={false} />
      </Canvas>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
