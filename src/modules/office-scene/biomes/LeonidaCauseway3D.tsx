import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import type { CozyLightingPreset } from '../lighting/day-night.service';

interface LeonidaCauseway3DProps {
  preset: CozyLightingPreset;
}

interface BridgeCarSpec {
  readonly color: string;
  readonly speed: number;
  readonly direction: 1 | -1;
  readonly offset: number;
  readonly laneZ: number;
}

const BRIDGE_CARS: readonly BridgeCarSpec[] = [
  { color: '#F06C5B', speed: 2.6, direction: 1, offset: 0, laneZ: 0.32 },
  { color: '#3EC1C1', speed: 2.2, direction: -1, offset: 16, laneZ: -0.32 },
  { color: '#F5C453', speed: 2.9, direction: 1, offset: 29, laneZ: 0.32 },
  { color: '#FAF2E6', speed: 2.4, direction: -1, offset: 41, laneZ: -0.32 },
];

const PIER_COLUMNS_X = [-24, -20, -16, -12, -8, -4, 0, 4, 8, 12, 16, 20, 24] as const;

export function LeonidaCauseway3D({ preset }: LeonidaCauseway3DProps) {
  const carsGroupRef = useRef<THREE.Group | null>(null);
  const sailboatRef = useRef<THREE.Group | null>(null);
  const beaconBeamRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (carsGroupRef.current) {
      const span = 54;
      carsGroupRef.current.children.forEach((car, idx) => {
        const spec = BRIDGE_CARS[idx]!;
        const raw = ((t * spec.speed + spec.offset) % span + span) % span - span / 2;
        const x = raw * spec.direction;
        // Sube suavemente en la joroba central del puente sobre el canal de botes
        const archLift = Math.max(0, Math.cos((x / 10) * (Math.PI / 2))) * 0.45;
        car.position.set(x, 1.18 + archLift, spec.laneZ);
      });
    }

    if (sailboatRef.current) {
      const span = 34;
      const x = (((t * 0.55 + 6) % span) + span) % span - 17;
      sailboatRef.current.position.set(x, -0.76 + Math.sin(t * 1.4) * 0.03, -15.2);
      sailboatRef.current.rotation.z = Math.sin(t * 1.1) * 0.04;
    }

    if (beaconBeamRef.current && preset.isNight) {
      beaconBeamRef.current.rotation.y = t * 0.85;
    }
  });

  const concreteColor = preset.isNight ? '#444F68' : '#E5DDD0';
  const roadColor = preset.isNight ? '#283044' : '#586070';
  const distantSand = preset.isNight ? '#6F685B' : '#EFE1C4';
  const distantPalm = preset.isNight ? '#284C3F' : '#4E945B';

  return (
    <group>
      {/* === ICONICO PUENTE OVERSEAS CAUSEWAY DE LEONIDA KEYS === */}
      <group position={[0, -0.85, -20.5]}>
        {/* Pilotes sobre el mar */}
        {PIER_COLUMNS_X.map((xPos) => {
          const archLift = Math.max(0, Math.cos((xPos / 10) * (Math.PI / 2))) * 0.45;
          return (
            <group key={xPos} position={[xPos, 0, 0]}>
              <mesh position={[0, (0.95 + archLift) / 2, -0.45]}>
                <cylinderGeometry args={[0.18, 0.24, 1.05 + archLift, 8]} />
                <meshStandardMaterial color={concreteColor} roughness={0.85} />
              </mesh>
              <mesh position={[0, (0.95 + archLift) / 2, 0.45]}>
                <cylinderGeometry args={[0.18, 0.24, 1.05 + archLift, 8]} />
                <meshStandardMaterial color={concreteColor} roughness={0.85} />
              </mesh>
            </group>
          );
        })}

        {/* Tablero segmentado del puente con arco central */}
        {Array.from({ length: 27 }, (_, idx) => {
          const xPos = -26 + idx * 2;
          const archLift = Math.max(0, Math.cos((xPos / 10) * (Math.PI / 2))) * 0.45;
          return (
            <group key={idx} position={[xPos, 0.98 + archLift, 0]}>
              <mesh>
                <boxGeometry args={[2.08, 0.16, 1.45]} />
                <meshStandardMaterial color={roadColor} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.12, -0.68]}>
                <boxGeometry args={[2.08, 0.12, 0.08]} />
                <meshStandardMaterial color={concreteColor} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.12, 0.68]}>
                <boxGeometry args={[2.08, 0.12, 0.08]} />
                <meshStandardMaterial color={concreteColor} roughness={0.8} />
              </mesh>
              {/* Luminarias calidas nocturnas a lo largo del puente */}
              {preset.isNight && idx % 3 === 0 && (
                <mesh position={[0, 0.62, -0.65]}>
                  <sphereGeometry args={[0.09, 8, 8]} />
                  <meshBasicMaterial color="#FFD488" />
                </mesh>
              )}
            </group>
          );
        })}

        {/* Trafico de vehiculos cruzando el puente sobre el oceano */}
        <group ref={carsGroupRef}>
          {BRIDGE_CARS.map((car, idx) => (
            <group
              key={idx}
              rotation={[0, car.direction === 1 ? 0 : Math.PI, 0]}
            >
              <RoundedBox args={[0.68, 0.22, 0.34]} radius={0.05} smoothness={2}>
                <meshStandardMaterial color={car.color} roughness={0.5} />
              </RoundedBox>
              <RoundedBox args={[0.36, 0.16, 0.3]} radius={0.04} smoothness={2} position={[-0.04, 0.16, 0]}>
                <meshStandardMaterial color={car.color} roughness={0.5} />
              </RoundedBox>
              {preset.isNight && (
                <>
                  {/* Faros delanteros */}
                  <mesh position={[0.36, 0, 0.11]}>
                    <sphereGeometry args={[0.045, 6, 6]} />
                    <meshBasicMaterial color="#FFF3B8" />
                  </mesh>
                  <mesh position={[0.36, 0, -0.11]}>
                    <sphereGeometry args={[0.045, 6, 6]} />
                    <meshBasicMaterial color="#FFF3B8" />
                  </mesh>
                  {/* Calaveras traseras rojas */}
                  <mesh position={[-0.36, 0, 0.11]}>
                    <sphereGeometry args={[0.04, 6, 6]} />
                    <meshBasicMaterial color="#FF5959" />
                  </mesh>
                </>
              )}
            </group>
          ))}
        </group>
      </group>

      {/* === CAYO VECINO OESTE (Cabanitas pastel de marina) === */}
      <group position={[-17.5, -0.78, -17.5]}>
        <mesh>
          <cylinderGeometry args={[4.6, 5.4, 0.3, 20]} />
          <meshStandardMaterial color={distantSand} roughness={0.92} />
        </mesh>
        {/* Cabana tropical pastel */}
        <RoundedBox args={[1.6, 1.1, 1.3]} radius={0.06} smoothness={2} position={[-0.8, 0.68, 0.3]}>
          <meshStandardMaterial color={preset.isNight ? '#3B4F6B' : '#95D5D2'} roughness={0.8} />
        </RoundedBox>
        <mesh position={[-0.8, 1.48, 0.3]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[1.35, 0.65, 4]} />
          <meshStandardMaterial color="#E07A5F" roughness={0.8} />
        </mesh>
        {preset.isNight && (
          <mesh position={[-0.8, 0.68, 0.96]}>
            <planeGeometry args={[0.65, 0.36]} />
            <meshBasicMaterial color="#FFD384" />
          </mesh>
        )}
        <mesh position={[1.4, 1.2, -0.5]}>
          <dodecahedronGeometry args={[0.85, 1]} />
          <meshStandardMaterial color={distantPalm} roughness={0.85} />
        </mesh>
      </group>

      {/* === CAYO VECINO ESTE CON FARO COSTERO GIRATORIO === */}
      <group position={[17.2, -0.78, -16.8]}>
        <mesh>
          <cylinderGeometry args={[4.2, 5.0, 0.3, 20]} />
          <meshStandardMaterial color={distantSand} roughness={0.92} />
        </mesh>
        {/* Torre del faro */}
        <mesh position={[0.4, 1.65, 0]}>
          <cylinderGeometry args={[0.36, 0.58, 3.1, 12]} />
          <meshStandardMaterial color={preset.isNight ? '#CBD5E1' : '#FFFDF9'} roughness={0.7} />
        </mesh>
        <mesh position={[0.4, 2.2, 0]}>
          <cylinderGeometry args={[0.45, 0.49, 0.55, 12]} />
          <meshStandardMaterial color="#D95D4E" roughness={0.7} />
        </mesh>
        <mesh position={[0.4, 3.4, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.45, 10]} />
          <meshBasicMaterial color={preset.isNight ? '#FFE79E' : '#E2E8F0'} />
        </mesh>
        <mesh position={[0.4, 3.82, 0]}>
          <coneGeometry args={[0.42, 0.45, 10]} />
          <meshStandardMaterial color="#D95D4E" />
        </mesh>

        {/* Haz luminoso giratorio nocturno del faro */}
        {preset.isNight && (
          <group ref={beaconBeamRef} position={[0.4, 3.4, 0]}>
            <mesh position={[0, 0, 4.2]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[1.35, 8.4, 14, 1, true]} />
              <meshBasicMaterial
                color="#FFE9A3"
                transparent
                opacity={0.13}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* Velero navegando serenamente por el canal turquesa */}
      <group ref={sailboatRef} position={[0, -0.76, -15.2]}>
        <RoundedBox args={[1.45, 0.24, 0.48]} radius={0.08} smoothness={2}>
          <meshStandardMaterial color="#FFF9F0" roughness={0.5} />
        </RoundedBox>
        <mesh position={[0.1, 0.95, 0]}>
          <boxGeometry args={[0.04, 1.7, 0.04]} />
          <meshStandardMaterial color="#8C6239" />
        </mesh>
        <mesh position={[-0.18, 1.0, 0]}>
          <coneGeometry args={[0.58, 1.45, 3]} />
          <meshStandardMaterial color={preset.isNight ? '#CBD5E1' : '#FFFDF8'} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
