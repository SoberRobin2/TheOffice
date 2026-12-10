import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import type { CozyLightingPreset } from '../lighting/day-night.service';

interface ExteriorWorld3DProps {
  preset: CozyLightingPreset;
}

interface TreeSpec {
  readonly position: readonly [number, number, number];
  readonly scale: number;
  readonly foliageColor: string;
  readonly variant: 'pine' | 'oak';
}

const GARDEN_TREES: readonly TreeSpec[] = [
  { position: [-9.2, -0.48, -7.8], scale: 1.25, foliageColor: '#5F8456', variant: 'oak' },
  { position: [-5.6, -0.48, -10.2], scale: 1.05, foliageColor: '#769A68', variant: 'pine' },
  { position: [-1.8, -0.48, -11.4], scale: 1.32, foliageColor: '#D08356', variant: 'oak' },
  { position: [2.4, -0.48, -11.0], scale: 1.15, foliageColor: '#678C5E', variant: 'pine' },
  { position: [8.8, -0.48, -8.2], scale: 1.28, foliageColor: '#789C6A', variant: 'oak' },
  { position: [10.4, -0.48, -2.5], scale: 1.1, foliageColor: '#5B7F53', variant: 'pine' },
  { position: [-10.2, -0.48, -2.2], scale: 1.18, foliageColor: '#C97B53', variant: 'oak' },
  { position: [9.6, -0.48, 3.8], scale: 0.98, foliageColor: '#6E9464', variant: 'oak' },
];

const PATH_STONES: readonly (readonly [number, number])[] = [
  [-3.4, -7.1],
  [-2.3, -7.9],
  [-1.1, -8.5],
  [0.2, -8.9],
  [1.5, -8.7],
  [2.8, -8.2],
];

const LANTERN_POSITIONS: readonly (readonly [number, number, number])[] = [
  [-4.4, -0.48, -6.5],
  [4.4, -0.48, -6.5],
  [-1.6, -0.48, -9.4],
  [3.6, -0.48, -7.8],
];

const SKYLINE_BUILDINGS: readonly {
  readonly x: number;
  readonly width: number;
  readonly height: number;
  readonly z: number;
}[] = [
  { x: -12.5, width: 2.4, height: 4.8, z: -19.5 },
  { x: -9.2, width: 2.0, height: 6.4, z: -20.5 },
  { x: -5.8, width: 2.8, height: 4.2, z: -21.0 },
  { x: 5.4, width: 2.5, height: 5.6, z: -20.8 },
  { x: 8.8, width: 2.2, height: 7.0, z: -21.4 },
  { x: 12.2, width: 2.6, height: 4.6, z: -19.8 },
];

function SwayingGardenTree({ spec, isNight }: { spec: TreeSpec; isNight: boolean }) {
  const crownRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const t = clock.getElapsedTime();
    crownRef.current.rotation.z = Math.sin(t * 0.95 + spec.position[0]) * 0.04;
    crownRef.current.rotation.x = Math.cos(t * 0.75 + spec.position[2]) * 0.025;
  });

  const foliageTint = isNight ? '#2F4640' : spec.foliageColor;

  return (
    <group
      position={[spec.position[0], spec.position[1], spec.position[2]]}
      scale={spec.scale}
    >
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.2, 1.1, 8]} />
        <meshStandardMaterial color={isNight ? '#4A372B' : '#7C583B'} roughness={0.88} />
      </mesh>

      <group ref={crownRef} position={[0, 1.05, 0]}>
        {spec.variant === 'pine' ? (
          <>
            <mesh position={[0, 0.45, 0]} castShadow>
              <coneGeometry args={[0.85, 1.35, 8]} />
              <meshStandardMaterial color={foliageTint} roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.15, 0]} castShadow>
              <coneGeometry args={[0.64, 1.15, 8]} />
              <meshStandardMaterial color={foliageTint} roughness={0.85} />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[0, 0.55, 0]} castShadow>
              <dodecahedronGeometry args={[0.88, 1]} />
              <meshStandardMaterial color={foliageTint} roughness={0.84} />
            </mesh>
            <mesh position={[0.42, 0.35, 0.22]} castShadow>
              <dodecahedronGeometry args={[0.56, 1]} />
              <meshStandardMaterial color={foliageTint} roughness={0.84} />
            </mesh>
            <mesh position={[-0.38, 0.42, -0.18]} castShadow>
              <dodecahedronGeometry args={[0.52, 1]} />
              <meshStandardMaterial color={foliageTint} roughness={0.84} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

export function ExteriorWorld3D({ preset }: ExteriorWorld3DProps) {
  const pondRef = useRef<THREE.Mesh | null>(null);

  useFrame(({ clock }) => {
    if (!pondRef.current) return;
    pondRef.current.position.y = -0.44 + Math.sin(clock.getElapsedTime() * 1.5) * 0.008;
  });

  const stoneColor = preset.isNight ? '#4D556B' : '#D9CFC1';
  const deckWood = preset.isNight ? '#4C3B2F' : '#B58458';
  const buildingBody = preset.isNight ? '#21293E' : '#B6C4D4';

  return (
    <group>
      {/* Isla principal de pradera Cozy alrededor del estudio */}
      <RoundedBox
        args={[34, 0.55, 28]}
        radius={0.26}
        smoothness={4}
        position={[0, -0.76, -2.5]}
        receiveShadow
      >
        <meshStandardMaterial color={preset.grassColor} roughness={0.92} />
      </RoundedBox>

      {/* Base de tierra calida bajo la isla */}
      <RoundedBox
        args={[32.8, 0.7, 26.8]}
        radius={0.25}
        smoothness={3}
        position={[0, -1.32, -2.5]}
      >
        <meshStandardMaterial color={preset.isNight ? '#24222E' : '#8F6A4B'} roughness={0.95} />
      </RoundedBox>

      {/* Terraza exterior de madera frente a los ventanales norte */}
      <RoundedBox
        args={[11.4, 0.12, 2.1]}
        radius={0.05}
        smoothness={2}
        position={[0, -0.46, -6.15]}
        receiveShadow
      >
        <meshStandardMaterial color={deckWood} roughness={0.82} />
      </RoundedBox>

      {/* Banca de jardin sobre la terraza norte */}
      <group position={[-3.3, -0.4, -6.35]}>
        <RoundedBox args={[1.5, 0.08, 0.48]} radius={0.03} smoothness={2} position={[0, 0.34, 0]} castShadow>
          <meshStandardMaterial color="#8E5E3B" roughness={0.75} />
        </RoundedBox>
        <RoundedBox args={[1.5, 0.36, 0.08]} radius={0.03} smoothness={2} position={[0, 0.56, -0.2]} castShadow>
          <meshStandardMaterial color="#8E5E3B" roughness={0.75} />
        </RoundedBox>
        <mesh position={[-0.6, 0.17, 0]} castShadow>
          <boxGeometry args={[0.08, 0.34, 0.42]} />
          <meshStandardMaterial color="#4A3A30" />
        </mesh>
        <mesh position={[0.6, 0.17, 0]} castShadow>
          <boxGeometry args={[0.08, 0.34, 0.42]} />
          <meshStandardMaterial color="#4A3A30" />
        </mesh>
      </group>

      {/* Sendero de lajas de piedra por el jardin norte */}
      {PATH_STONES.map(([x, z], idx) => (
        <RoundedBox
          key={idx}
          args={[0.78, 0.06, 0.54]}
          radius={0.025}
          smoothness={2}
          position={[x, -0.47, z]}
          rotation={[0, idx * 0.22 - 0.3, 0]}
          receiveShadow
        >
          <meshStandardMaterial color={stoneColor} roughness={0.9} />
        </RoundedBox>
      ))}

      {/* Estanque sereno de agua con nenufares */}
      <group position={[5.2, 0, -9.1]}>
        <mesh position={[0, -0.47, 0]} receiveShadow>
          <cylinderGeometry args={[1.95, 2.05, 0.08, 20]} />
          <meshStandardMaterial color={stoneColor} roughness={0.9} />
        </mesh>
        <mesh ref={pondRef} position={[0, -0.44, 0]}>
          <cylinderGeometry args={[1.75, 1.75, 0.06, 20]} />
          <meshStandardMaterial
            color={preset.waterColor}
            emissive={preset.isNight ? '#1D3352' : '#000000'}
            emissiveIntensity={preset.isNight ? 0.35 : 0}
            roughness={0.22}
            metalness={0.15}
          />
        </mesh>
        <mesh position={[-0.45, -0.4, 0.3]}>
          <cylinderGeometry args={[0.22, 0.22, 0.02, 12]} />
          <meshStandardMaterial color={preset.isNight ? '#35584A' : '#6FA063'} roughness={0.8} />
        </mesh>
        <mesh position={[0.5, -0.4, -0.25]}>
          <cylinderGeometry args={[0.17, 0.17, 0.02, 12]} />
          <meshStandardMaterial color={preset.isNight ? '#35584A' : '#7CB06E'} roughness={0.8} />
        </mesh>
      </group>

      {/* Farolas exteriores calidas en el jardin */}
      {LANTERN_POSITIONS.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.055, 1.1, 8]} />
            <meshStandardMaterial color="#3A3F4D" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial
              color={preset.isNight ? '#FFD28A' : '#F6EFE4'}
              emissive="#FFA94D"
              emissiveIntensity={preset.isNight ? 1.35 : 0.05}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}

      {/* Arboles Low-Poly mecidos por la brisa */}
      {GARDEN_TREES.map((spec, idx) => (
        <SwayingGardenTree key={idx} spec={spec} isNight={preset.isNight} />
      ))}

      {/* Colinas suaves en el horizonte */}
      <mesh position={[-7.5, -1.2, -16.8]} scale={[1.8, 0.85, 1]}>
        <dodecahedronGeometry args={[4.2, 1]} />
        <meshStandardMaterial color={preset.hillColor} roughness={0.95} />
      </mesh>
      <mesh position={[1.5, -1.4, -17.6]} scale={[2.2, 0.9, 1]}>
        <dodecahedronGeometry args={[4.5, 1]} />
        <meshStandardMaterial color={preset.hillColor} roughness={0.95} />
      </mesh>
      <mesh position={[9.5, -1.1, -16.5]} scale={[1.7, 0.8, 1]}>
        <dodecahedronGeometry args={[4.0, 1]} />
        <meshStandardMaterial color={preset.hillColor} roughness={0.95} />
      </mesh>

      {/* Silueta lejana de estudios/edificios con ventanitas iluminadas de noche */}
      {SKYLINE_BUILDINGS.map((b, idx) => (
        <group key={idx} position={[b.x, b.height / 2 - 0.8, b.z]}>
          <RoundedBox args={[b.width, b.height, 1.8]} radius={0.08} smoothness={2}>
            <meshStandardMaterial color={buildingBody} roughness={0.85} />
          </RoundedBox>
          {preset.isNight &&
            [0.24, 0, -0.24].map((rowOffset, rIdx) => (
              <mesh
                key={rIdx}
                position={[0, rowOffset * b.height * 0.7, 0.92]}
              >
                <planeGeometry args={[b.width * 0.58, 0.22]} />
                <meshBasicMaterial color="#FFD084" />
              </mesh>
            ))}
        </group>
      ))}
    </group>
  );
}
