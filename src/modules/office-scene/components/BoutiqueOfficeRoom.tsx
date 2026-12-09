import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';
import { getCozyLightingPreset } from '../lighting/day-night.service';

interface BoutiqueOfficeRoomProps {
  resolvedScheme: ResolvedColorScheme;
}

function CozyPlant({ position, scale = 1 }: { position: readonly [number, number, number]; scale?: number }) {
  const leavesRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }) => {
    if (!leavesRef.current) return;
    const t = clock.getElapsedTime();
    leavesRef.current.rotation.z = Math.sin(t * 1.1 + position[0]) * 0.035;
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

export function BoutiqueOfficeRoom({ resolvedScheme }: BoutiqueOfficeRoomProps) {
  const preset = getCozyLightingPreset(resolvedScheme);
  const wallColor = preset.isNight ? '#343B54' : '#F4ECE1';
  const trimColor = preset.isNight ? '#4A526E' : '#DFCBB2';
  const floorColor = preset.isNight ? '#5E4B3B' : '#CFA272';
  const rugColor = preset.isNight ? '#3B465E' : '#E7DCCB';

  return (
    <group>
      {/* Losa base del diorama flotante */}
      <RoundedBox
        args={[14.6, 0.48, 10.6]}
        radius={0.14}
        smoothness={4}
        position={[0, -0.24, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={preset.isNight ? '#262C3F' : '#B98B5E'} roughness={0.85} />
      </RoundedBox>

      {/* Piso principal roble miel */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[14.0, 0.02, 10.0]} />
        <meshStandardMaterial color={floorColor} roughness={0.78} />
      </mesh>

      {/* Tapete calido central bajo la zona de circulacion */}
      <RoundedBox
        args={[5.6, 0.04, 3.2]}
        radius={0.02}
        smoothness={2}
        position={[0, 0.02, -0.8]}
        receiveShadow
      >
        <meshStandardMaterial color={rugColor} roughness={0.95} />
      </RoundedBox>

      {/* Pared Norte (detras del Escritorio del Jefe) */}
      <RoundedBox
        args={[14.2, 3.8, 0.32]}
        radius={0.06}
        smoothness={3}
        position={[0, 1.9, -5.05]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </RoundedBox>

      {/* Pared Oeste (sostiene la Pizarra de Misiones) */}
      <RoundedBox
        args={[0.32, 3.8, 10.2]}
        radius={0.06}
        smoothness={3}
        position={[-7.05, 1.9, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </RoundedBox>

      {/* Zoclos de madera calida */}
      <mesh position={[0, 0.14, -4.87]} receiveShadow>
        <boxGeometry args={[13.9, 0.28, 0.06]} />
        <meshStandardMaterial color={trimColor} roughness={0.8} />
      </mesh>
      <mesh position={[-6.87, 0.14, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.28, 9.9]} />
        <meshStandardMaterial color={trimColor} roughness={0.8} />
      </mesh>

      {/* Ventanal panoramico Cozy en Pared Norte */}
      <group position={[3.6, 2.05, -4.88]}>
        <RoundedBox args={[3.4, 2.0, 0.14]} radius={0.05} smoothness={2}>
          <meshStandardMaterial color="#8E6744" roughness={0.75} />
        </RoundedBox>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[3.08, 1.68]} />
          <meshStandardMaterial
            color={preset.windowGlowHex}
            emissive={preset.windowGlowHex}
            emissiveIntensity={preset.isNight ? 0.55 : 0.7}
            roughness={0.2}
          />
        </mesh>
        {/* Parteluces de la ventana */}
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[0.08, 1.72, 0.04]} />
          <meshStandardMaterial color="#8E6744" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[3.12, 0.08, 0.04]} />
          <meshStandardMaterial color="#8E6744" roughness={0.75} />
        </mesh>
      </group>

      {/* Plantas de interior estilizadas en las esquinas */}
      <CozyPlant position={[-6.1, 0, -4.1]} scale={1.15} />
      <CozyPlant position={[6.1, 0, -4.1]} scale={1.0} />
      <CozyPlant position={[-6.2, 0, 4.1]} scale={0.92} />
    </group>
  );
}
