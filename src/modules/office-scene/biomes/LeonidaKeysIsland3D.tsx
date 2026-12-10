import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import type { CozyLightingPreset } from '../lighting/day-night.service';

interface LeonidaKeysIsland3DProps {
  preset: CozyLightingPreset;
}

interface PalmSpec {
  readonly position: readonly [number, number, number];
  readonly leanZ: number;
  readonly leanX: number;
  readonly scale: number;
}

const PALM_TREES: readonly PalmSpec[] = [
  { position: [-8.6, -0.45, -7.2], leanZ: -0.18, leanX: -0.1, scale: 1.2 },
  { position: [-5.8, -0.45, -8.8], leanZ: -0.22, leanX: 0.08, scale: 1.05 },
  { position: [5.4, -0.45, -8.4], leanZ: -0.16, leanX: 0.14, scale: 1.22 },
  { position: [8.9, -0.45, -6.6], leanZ: -0.14, leanX: 0.18, scale: 1.12 },
  { position: [-9.8, -0.45, -1.2], leanZ: 0.06, leanX: -0.2, scale: 1.15 },
  { position: [9.8, -0.45, 1.4], leanZ: 0.08, leanX: 0.18, scale: 1.08 },
  { position: [-8.8, -0.45, 5.2], leanZ: 0.14, leanX: -0.14, scale: 0.98 },
];

const FROND_ANGLES = [0, 1.04, 2.09, 3.14, 4.18, 5.23] as const;

function CoconutPalmTree({ spec, isNight }: { spec: PalmSpec; isNight: boolean }) {
  const crownRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const t = clock.getElapsedTime();
    crownRef.current.rotation.z = Math.sin(t * 1.35 + spec.position[0]) * 0.055;
    crownRef.current.rotation.x = Math.cos(t * 1.05 + spec.position[2]) * 0.04;
  });

  const trunkColor = isNight ? '#5C4A3B' : '#A67E58';
  const frondColor = isNight ? '#2B5B4A' : '#4E9E60';

  return (
    <group
      position={[spec.position[0], spec.position[1], spec.position[2]]}
      rotation={[spec.leanZ, 0, -spec.leanX]}
      scale={spec.scale}
    >
      {/* Tronco segmentado ligeramente curvo de palmera cocotera */}
      {[0, 1, 2, 3, 4].map((seg) => (
        <mesh
          key={seg}
          position={[seg * 0.04, 0.32 + seg * 0.52, -seg * 0.05]}
          rotation={[-seg * 0.03, 0, -seg * 0.025]}
          castShadow
        >
          <cylinderGeometry args={[0.13 - seg * 0.012, 0.15 - seg * 0.012, 0.56, 8]} />
          <meshStandardMaterial color={trunkColor} roughness={0.88} />
        </mesh>
      ))}

      {/* Corona de hojas de palma y cocos */}
      <group ref={crownRef} position={[0.18, 2.78, -0.22]}>
        <mesh position={[0.08, -0.08, 0.06]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color="#6B482B" roughness={0.8} />
        </mesh>
        <mesh position={[-0.08, -0.09, -0.05]}>
          <sphereGeometry args={[0.085, 8, 8]} />
          <meshStandardMaterial color="#6B482B" roughness={0.8} />
        </mesh>

        {FROND_ANGLES.map((angle, idx) => (
          <group key={idx} rotation={[0, angle, 0]}>
            <RoundedBox
              args={[0.26, 0.04, 1.35]}
              radius={0.018}
              smoothness={2}
              position={[0, -0.06, 0.66]}
              rotation={[0.34, 0, 0]}
              castShadow
            >
              <meshStandardMaterial color={frondColor} roughness={0.78} />
            </RoundedBox>
          </group>
        ))}
      </group>
    </group>
  );
}

export function LeonidaKeysIsland3D({ preset }: LeonidaKeysIsland3DProps) {
  const shallowWaterRef = useRef<THREE.Mesh | null>(null);
  const foamRingRef = useRef<THREE.Mesh | null>(null);
  const boatRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (shallowWaterRef.current) {
      shallowWaterRef.current.position.y = -0.82 + Math.sin(t * 1.2) * 0.025;
    }
    if (foamRingRef.current) {
      const pulse = 1 + Math.sin(t * 1.2) * 0.018;
      foamRingRef.current.scale.set(pulse, 1, pulse);
    }
    if (boatRef.current) {
      boatRef.current.position.y = -0.68 + Math.sin(t * 1.8) * 0.045;
      boatRef.current.rotation.z = Math.sin(t * 1.5) * 0.04;
      boatRef.current.rotation.x = Math.cos(t * 1.2) * 0.025;
    }
  });

  const pierWood = preset.isNight ? '#574333' : '#B78556';
  const deckChairColor = '#E87358';

  return (
    <group>
      {/* Mar abierto infinito del archipielago de Leonida */}
      <mesh position={[0, -0.92, -12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[130, 110]} />
        <meshStandardMaterial
          color={preset.waterColor}
          roughness={0.25}
          metalness={0.12}
        />
      </mesh>

      {/* Banco somero de arrecife turquesa alrededor del cayo */}
      <mesh ref={shallowWaterRef} position={[0, -0.82, -2.5]}>
        <cylinderGeometry args={[18.8, 20.5, 0.14, 32]} />
        <meshStandardMaterial
          color={preset.hillColor}
          transparent
          opacity={preset.isNight ? 0.65 : 0.82}
          roughness={0.22}
        />
      </mesh>

      {/* Anillo sutil de espuma blanca en la orilla */}
      <mesh ref={foamRingRef} position={[0, -0.73, -1.4]}>
        <cylinderGeometry args={[14.3, 14.6, 0.05, 32]} />
        <meshBasicMaterial
          color="#FFFDF8"
          transparent
          opacity={preset.isNight ? 0.18 : 0.42}
        />
      </mesh>

      {/* Cayo privado de arena coralina blanca/dorada */}
      <mesh position={[0, -0.64, -1.2]} receiveShadow>
        <cylinderGeometry args={[12.8, 14.2, 0.36, 32]} />
        <meshStandardMaterial color={preset.grassColor} roughness={0.92} />
      </mesh>

      {/* Jardin tropical costero alrededor del estudio */}
      <RoundedBox
        args={[17.2, 0.14, 13.0]}
        radius={0.4}
        smoothness={3}
        position={[0, -0.49, -0.2]}
        receiveShadow
      >
        <meshStandardMaterial
          color={preset.isNight ? '#2B493F' : '#73A666'}
          roughness={0.9}
        />
      </RoundedBox>

      {/* Muelle de madera (Marina Pier) saliendo hacia el mar turquesa norte */}
      <group position={[1.4, 0, 0]}>
        <RoundedBox
          args={[2.1, 0.12, 7.2]}
          radius={0.04}
          smoothness={2}
          position={[0, -0.44, -8.8]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={pierWood} roughness={0.8} />
        </RoundedBox>

        {/* Pilotes de madera y faroles costeros del muelle */}
        {[-6.2, -8.6, -11.0, -12.1].map((zPos, idx) => (
          <group key={idx}>
            <mesh position={[-0.95, -0.62, zPos]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 0.85, 8]} />
              <meshStandardMaterial color="#6D4C32" roughness={0.85} />
            </mesh>
            <mesh position={[0.95, -0.62, zPos]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 0.85, 8]} />
              <meshStandardMaterial color="#6D4C32" roughness={0.85} />
            </mesh>
            {idx % 2 === 1 && (
              <mesh position={[-0.95, -0.08, zPos]}>
                <sphereGeometry args={[0.1, 10, 10]} />
                <meshStandardMaterial
                  color={preset.isNight ? '#FFD48A' : '#FFF7EA'}
                  emissive="#FFA94D"
                  emissiveIntensity={preset.isNight ? 1.4 : 0.08}
                />
              </mesh>
            )}
          </group>
        ))}

        {/* Lancha / Speedboat estilizada amarrada al muelle */}
        <group ref={boatRef} position={[2.25, -0.68, -10.4]} rotation={[0, 0.18, 0]}>
          <RoundedBox args={[1.15, 0.34, 2.55]} radius={0.12} smoothness={3} castShadow>
            <meshStandardMaterial color="#FAF6EE" roughness={0.45} />
          </RoundedBox>
          {/* Franja turquesa/coral estilo Vice/Keys */}
          <RoundedBox args={[1.18, 0.09, 2.35]} radius={0.03} smoothness={2} position={[0, 0.06, 0]}>
            <meshStandardMaterial color="#25B5B5" roughness={0.4} />
          </RoundedBox>
          {/* Cabina y parabrisas */}
          <RoundedBox args={[0.86, 0.24, 1.05]} radius={0.06} smoothness={2} position={[0, 0.24, -0.1]} castShadow>
            <meshStandardMaterial color="#D97757" roughness={0.6} />
          </RoundedBox>
          <mesh position={[0, 0.36, -0.58]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[0.8, 0.24, 0.04]} />
            <meshStandardMaterial color="#8BD4F2" transparent opacity={0.65} />
          </mesh>
        </group>
      </group>

      {/* Camastros playeros y sombrilla en la arena noroeste */}
      <group position={[-4.2, -0.44, -7.8]} rotation={[0, 0.3, 0]}>
        <RoundedBox args={[0.58, 0.08, 1.25]} radius={0.03} smoothness={2} position={[-0.5, 0.1, 0]} castShadow>
          <meshStandardMaterial color={deckChairColor} roughness={0.8} />
        </RoundedBox>
        <RoundedBox args={[0.58, 0.08, 1.25]} radius={0.03} smoothness={2} position={[0.5, 0.1, 0]} castShadow>
          <meshStandardMaterial color="#3AAFA9" roughness={0.8} />
        </RoundedBox>
        <mesh position={[0, 0.65, -0.2]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 1.3, 8]} />
          <meshStandardMaterial color="#E6D8C3" />
        </mesh>
        <mesh position={[0, 1.32, -0.2]} castShadow>
          <coneGeometry args={[1.05, 0.42, 10]} />
          <meshStandardMaterial color="#F4A261" roughness={0.8} />
        </mesh>
      </group>

      {/* Palmeras cocoteras curvadas al viento */}
      {PALM_TREES.map((spec, idx) => (
        <CoconutPalmTree key={idx} spec={spec} isNight={preset.isNight} />
      ))}
    </group>
  );
}
