import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

interface SteamParticlesProps {
  position: readonly [number, number, number];
  active?: boolean;
}

const PUFF_COUNT = 5;

export function SteamParticles({ position, active = true }: SteamParticlesProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: PUFF_COUNT }, (_, idx) => ({
        phase: (idx / PUFF_COUNT) * Math.PI * 2,
        driftX: (idx % 2 === 0 ? 1 : -1) * 0.04,
      })),
    [],
  );

  useFrame(({ clock }) => {
    if (!active || !groupRef.current) return;
    const t = clock.getElapsedTime();

    groupRef.current.children.forEach((child, idx) => {
      const seed = seeds[idx]!;
      const cycle = ((t * 0.45 + seed.phase) % 1 + 1) % 1;
      child.position.set(
        Math.sin(t * 1.4 + seed.phase) * 0.05 + seed.driftX,
        cycle * 0.65,
        Math.cos(t * 1.1 + seed.phase) * 0.04,
      );
      const scale = 0.45 + Math.sin(cycle * Math.PI) * 0.85;
      child.scale.setScalar(scale);

      const mesh = child as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.sin(cycle * Math.PI) * 0.42;
    });
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={[position[0], position[1], position[2]]}>
      {seeds.map((_, idx) => (
        <mesh key={idx}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#FFF9F0" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
