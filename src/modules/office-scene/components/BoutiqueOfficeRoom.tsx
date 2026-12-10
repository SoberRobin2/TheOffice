import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';
import type { OfficeBiomeId } from '../biomes/biome.types';
import { getCozyLightingPreset } from '../lighting/day-night.service';

interface BoutiqueOfficeRoomProps {
  resolvedScheme: ResolvedColorScheme;
  biome?: OfficeBiomeId;
}

function CozyPlant({
  position,
  scale = 1,
}: {
  position: readonly [number, number, number];
  scale?: number;
}) {
  const leavesRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }) => {
    if (!leavesRef.current) return;
    const t = clock.getElapsedTime();
    leavesRef.current.rotation.z = Math.sin(t * 1.1 + position[0]) * 0.04;
  });

  return (
    <group position={[position[0], position[1], position[2]]} scale={scale}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.48, 12]} />
        <meshStandardMaterial color="#C86D4E" roughness={0.85} />
      </mesh>
      <group ref={leavesRef} position={[0, 0.48, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <dodecahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial color="#6D8F63" roughness={0.8} />
        </mesh>
        <mesh position={[0.16, 0.36, 0.08]} castShadow>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#83A578" roughness={0.8} />
        </mesh>
        <mesh position={[-0.14, 0.32, -0.06]} castShadow>
          <dodecahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color="#5A7A51" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function SeeThroughWindowFrame({
  width,
  height,
  isNight,
}: {
  width: number;
  height: number;
  isNight: boolean;
}) {
  const frameWood = '#8E6744';
  const glassTint = isNight ? '#7FA2D8' : '#E6F5FF';

  return (
    <group>
      {/* Repisa inferior de madera */}
      <RoundedBox
        args={[width + 0.16, 0.1, 0.42]}
        radius={0.03}
        smoothness={2}
        position={[0, -height / 2, 0.03]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={frameWood} roughness={0.75} />
      </RoundedBox>
      {/* Marco superior */}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width + 0.08, 0.09, 0.34]} />
        <meshStandardMaterial color={frameWood} roughness={0.75} />
      </mesh>
      {/* Parteluz vertical central */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.07, height, 0.12]} />
        <meshStandardMaterial color={frameWood} roughness={0.75} />
      </mesh>
      {/* Cristal translucido real que permite ver todo el jardin exterior */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color={glassTint}
          transparent
          opacity={isNight ? 0.16 : 0.13}
          roughness={0.12}
          metalness={0.1}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function BoutiqueOfficeRoom({
  resolvedScheme,
  biome = 'garden',
}: BoutiqueOfficeRoomProps) {
  const preset = getCozyLightingPreset(resolvedScheme, undefined, biome);
  const wallColor = preset.isNight ? '#343B54' : '#F4ECE1';
  const trimColor = preset.isNight ? '#4A526E' : '#DFCBB2';
  const floorColor = preset.isNight ? '#5E4B3B' : '#CFA272';
  const rugColor = preset.isNight ? '#3B465E' : '#E7DCCB';

  return (
    <group>
      {/* Losa base del estudio sobre el jardin */}
      <RoundedBox
        args={[14.6, 0.48, 10.6]}
        radius={0.14}
        smoothness={4}
        position={[0, -0.24, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={preset.isNight ? '#2B3147' : '#B98B5E'} roughness={0.85} />
      </RoundedBox>

      {/* Piso principal roble miel */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[14.0, 0.02, 10.0]} />
        <meshStandardMaterial color={floorColor} roughness={0.78} />
      </mesh>

      {/* Tapete calido central */}
      <RoundedBox
        args={[5.6, 0.04, 3.2]}
        radius={0.02}
        smoothness={2}
        position={[0, 0.02, -0.8]}
        receiveShadow
      >
        <meshStandardMaterial color={rugColor} roughness={0.95} />
      </RoundedBox>

      {/* === PARED NORTE CON 2 VENTANALES PANORAMICOS TRANSPARENTES === */}
      {/* Muro bajo continuo Norte (y: 0..0.9) */}
      <mesh position={[0, 0.45, -5.05]} castShadow receiveShadow>
        <boxGeometry args={[14.2, 0.9, 0.32]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      {/* Cerramiento superior Norte (y: 3.3..3.8) */}
      <mesh position={[0, 3.55, -5.05]} castShadow receiveShadow>
        <boxGeometry args={[14.2, 0.5, 0.32]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      {/* Pilares Norte: izquierdo, central (detras del Jefe) y derecho */}
      <mesh position={[-6.15, 2.1, -5.05]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 2.4, 0.32]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.1, -5.05]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 2.4, 0.32]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[6.15, 2.1, -5.05]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 2.4, 0.32]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Ventanal Panoramico Norte Izquierdo y Derecho */}
      <group position={[-3.4, 2.1, -5.05]}>
        <SeeThroughWindowFrame width={3.6} height={2.4} isNight={preset.isNight} />
      </group>
      <group position={[3.4, 2.1, -5.05]}>
        <SeeThroughWindowFrame width={3.6} height={2.4} isNight={preset.isNight} />
      </group>

      {/* === PARED OESTE CON VENTANAL LATERAL SUR-OESTE === */}
      {/* Muro solido tras librero y Pizarra de Misiones (z: -5.2..+1.5) */}
      <mesh position={[-7.05, 1.9, -1.85]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 3.8, 6.7]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      {/* Muro bajo, dintel y esquina Sur en Pared Oeste (z: +1.5..+5.1) */}
      <mesh position={[-7.05, 0.45, 3.3]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.9, 3.6]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[-7.05, 3.55, 3.3]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.5, 3.6]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[-7.05, 2.1, 4.5]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 2.4, 1.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <group position={[-7.05, 2.1, 2.7]} rotation={[0, Math.PI / 2, 0]}>
        <SeeThroughWindowFrame width={2.4} height={2.4} isNight={preset.isNight} />
      </group>

      {/* Zoclos interiores de madera */}
      <mesh position={[0, 0.14, -4.87]} receiveShadow>
        <boxGeometry args={[13.9, 0.28, 0.06]} />
        <meshStandardMaterial color={trimColor} roughness={0.8} />
      </mesh>
      <mesh position={[-6.87, 0.14, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.28, 9.9]} />
        <meshStandardMaterial color={trimColor} roughness={0.8} />
      </mesh>

      {/* Plantas de interior estilizadas */}
      <CozyPlant position={[-6.1, 0, -4.3]} scale={1.12} />
      <CozyPlant position={[6.1, 0, -4.1]} scale={1.02} />
      <CozyPlant position={[-6.2, 0, 4.3]} scale={0.92} />
    </group>
  );
}
