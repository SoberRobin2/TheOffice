import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type * as THREE from 'three';
import type { OfficeBiomeId } from '../biomes/biome.types';
import type { CozyLightingPreset } from '../lighting/day-night.service';

interface SkyAtmosphere3DProps {
  preset: CozyLightingPreset;
  biome: OfficeBiomeId;
}

interface CloudSpec {
  readonly baseX: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly speed: number;
}

const CLOUDS: readonly CloudSpec[] = [
  { baseX: -14, y: 7.4, z: -15.5, scale: 1.15, speed: 0.28 },
  { baseX: -4, y: 8.6, z: -18.0, scale: 1.35, speed: 0.22 },
  { baseX: 7, y: 7.1, z: -14.8, scale: 1.0, speed: 0.31 },
  { baseX: 16, y: 9.0, z: -19.2, scale: 1.25, speed: 0.24 },
  { baseX: -18, y: 8.2, z: -11.5, scale: 0.9, speed: 0.26 },
  { baseX: 12, y: 7.8, z: -10.5, scale: 0.95, speed: 0.29 },
];

export function SkyAtmosphere3D({ preset, biome }: SkyAtmosphere3DProps) {
  const cloudsGroupRef = useRef<THREE.Group | null>(null);
  const birdsGroupRef = useRef<THREE.Group | null>(null);
  const firefliesGroupRef = useRef<THREE.Group | null>(null);
  const seaplaneRef = useRef<THREE.Group | null>(null);
  const propRef = useRef<THREE.Mesh | null>(null);

  const stars = useMemo(
    () =>
      Array.from({ length: 34 }, (_, idx) => {
        const angle = (idx / 34) * Math.PI * 1.35 - Math.PI * 0.68;
        const radius = 22 + (idx % 5) * 2.2;
        return {
          x: Math.sin(angle) * radius,
          y: 6.5 + (idx % 7) * 1.45,
          z: -Math.cos(angle) * radius * 0.85 - 4,
          size: idx % 3 === 0 ? 0.11 : 0.07,
        };
      }),
    [],
  );

  const fireflies = useMemo(
    () =>
      Array.from({ length: 14 }, (_, idx) => ({
        x: -10 + (idx * 1.55) % 20,
        y: 0.4 + (idx % 4) * 0.45,
        z: -6.8 - (idx % 5) * 1.4,
        phase: idx * 0.9,
      })),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (cloudsGroupRef.current) {
      cloudsGroupRef.current.children.forEach((cloud, idx) => {
        const spec = CLOUDS[idx]!;
        const span = 44;
        const wrappedX = ((((spec.baseX + t * spec.speed) + 22) % span) + span) % span - 22;
        cloud.position.x = wrappedX;
        cloud.position.y = spec.y + Math.sin(t * 0.5 + idx) * 0.12;
      });
    }

    if (birdsGroupRef.current && preset.showDayBirds) {
      birdsGroupRef.current.children.forEach((bird, idx) => {
        const span = 38;
        const speed = 1.35 + idx * 0.2;
        const x = ((((t * speed + idx * 9) % span) + span) % span) - 19;
        bird.position.set(x, 6.2 + idx * 0.7 + Math.sin(t * 2 + idx) * 0.18, -13.5 - idx * 1.6);
        const leftWing = bird.children[0];
        const rightWing = bird.children[1];
        const flap = Math.sin(t * 7.5 + idx * 1.4) * 0.42;
        if (leftWing) leftWing.rotation.z = flap;
        if (rightWing) rightWing.rotation.z = -flap;
      });
    }

    if (firefliesGroupRef.current && preset.showFireflies) {
      firefliesGroupRef.current.children.forEach((fly, idx) => {
        const seed = fireflies[idx]!;
        fly.position.set(
          seed.x + Math.sin(t * 0.9 + seed.phase) * 0.55,
          seed.y + Math.sin(t * 1.6 + seed.phase) * 0.25,
          seed.z + Math.cos(t * 0.8 + seed.phase) * 0.45,
        );
        const pulse = 0.65 + Math.sin(t * 3.2 + seed.phase) * 0.35;
        fly.scale.setScalar(pulse);
      });
    }

    if (seaplaneRef.current && biome === 'leonida_keys' && !preset.isNight) {
      const span = 64;
      const x = (((t * 2.1 + 12) % span) + span) % span - 32;
      seaplaneRef.current.position.set(x, 8.8 + Math.sin(t * 1.1) * 0.16, -21.5);
      if (propRef.current) {
        propRef.current.rotation.x = t * 26;
      }
    }
  });

  const cloudColor = preset.isNight
    ? '#34405E'
    : biome === 'leonida_keys' && preset.period === 'afternoon'
      ? '#FFE8D8'
      : '#FFFDF8';
  const birdColor = biome === 'leonida_keys' ? '#F8FAFC' : '#4A5568';

  return (
    <group>
      {/* Sol calido de dia o Luna luminosa de noche */}
      {preset.isNight ? (
        <group position={[-9.5, 10.2, -21]}>
          <mesh>
            <sphereGeometry args={[1.35, 20, 20]} />
            <meshBasicMaterial color="#FFF4D4" />
          </mesh>
          <mesh scale={1.38}>
            <sphereGeometry args={[1.35, 16, 16]} />
            <meshBasicMaterial color="#9BB8F2" transparent opacity={0.18} />
          </mesh>
        </group>
      ) : (
        <group
          position={[
            preset.period === 'afternoon' ? 10.5 : 8.5,
            preset.period === 'afternoon' ? 9.2 : 11.2,
            -22,
          ]}
        >
          <mesh>
            <sphereGeometry args={[1.65, 20, 20]} />
            <meshBasicMaterial color={preset.period === 'afternoon' ? '#FFD089' : '#FFF3C4'} />
          </mesh>
          <mesh scale={1.42}>
            <sphereGeometry args={[1.65, 16, 16]} />
            <meshBasicMaterial color="#FFE3A8" transparent opacity={0.24} />
          </mesh>
        </group>
      )}

      {/* Estrellas nocturnas */}
      {preset.isNight && (
        <group>
          {stars.map((star, idx) => (
            <mesh key={idx} position={[star.x, star.y, star.z]}>
              <octahedronGeometry args={[star.size, 0]} />
              <meshBasicMaterial color="#FFF6DE" />
            </mesh>
          ))}
        </group>
      )}

      {/* Nubes esponjosas Low-Poly en movimiento */}
      <group ref={cloudsGroupRef}>
        {CLOUDS.map((cloud, idx) => (
          <group key={idx} position={[cloud.baseX, cloud.y, cloud.z]} scale={cloud.scale}>
            <mesh position={[0, 0, 0]}>
              <dodecahedronGeometry args={[0.95, 1]} />
              <meshStandardMaterial color={cloudColor} roughness={0.95} />
            </mesh>
            <mesh position={[-0.85, -0.18, 0.1]}>
              <dodecahedronGeometry args={[0.72, 1]} />
              <meshStandardMaterial color={cloudColor} roughness={0.95} />
            </mesh>
            <mesh position={[0.88, -0.15, -0.08]}>
              <dodecahedronGeometry args={[0.76, 1]} />
              <meshStandardMaterial color={cloudColor} roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Aves / Gaviotas costeras planeando de dia */}
      {preset.showDayBirds && (
        <group ref={birdsGroupRef}>
          {[0, 1, 2].map((idx) => (
            <group key={idx}>
              <mesh position={[-0.12, 0, 0]}>
                <boxGeometry args={[0.24, 0.03, 0.08]} />
                <meshBasicMaterial color={birdColor} />
              </mesh>
              <mesh position={[0.12, 0, 0]}>
                <boxGeometry args={[0.24, 0.03, 0.08]} />
                <meshBasicMaterial color={birdColor} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Hidroavion (Seaplane) cruzando el horizonte de Leonida Keys de dia */}
      {biome === 'leonida_keys' && !preset.isNight && (
        <group ref={seaplaneRef} position={[-18, 8.8, -21.5]}>
          <mesh>
            <boxGeometry args={[1.15, 0.28, 0.26]} />
            <meshStandardMaterial color="#FFF9F0" roughness={0.5} />
          </mesh>
          {/* Ala superior */}
          <mesh position={[0.05, 0.2, 0]}>
            <boxGeometry args={[0.36, 0.04, 1.75]} />
            <meshStandardMaterial color="#E87358" roughness={0.6} />
          </mesh>
          {/* Cola */}
          <mesh position={[-0.54, 0.18, 0]}>
            <boxGeometry args={[0.22, 0.26, 0.05]} />
            <meshStandardMaterial color="#E87358" roughness={0.6} />
          </mesh>
          {/* Flotadores (pontoons) */}
          <mesh position={[0.05, -0.24, 0.22]}>
            <boxGeometry args={[0.72, 0.09, 0.1]} />
            <meshStandardMaterial color="#2CC5C5" />
          </mesh>
          <mesh position={[0.05, -0.24, -0.22]}>
            <boxGeometry args={[0.72, 0.09, 0.1]} />
            <meshStandardMaterial color="#2CC5C5" />
          </mesh>
          {/* Helice frontal */}
          <mesh ref={propRef} position={[0.62, 0, 0]}>
            <boxGeometry args={[0.03, 0.42, 0.06]} />
            <meshBasicMaterial color="#334155" />
          </mesh>
        </group>
      )}

      {/* Luciernagas calidas en el jardin exterior durante la noche */}
      {preset.showFireflies && (
        <group ref={firefliesGroupRef}>
          {fireflies.map((fly, idx) => (
            <mesh key={idx} position={[fly.x, fly.y, fly.z]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshBasicMaterial color="#FFD57E" />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
