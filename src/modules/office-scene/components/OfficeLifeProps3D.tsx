import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import {
  computeAnalogClockAngles,
  type CozyLightingPreset,
} from '../lighting/day-night.service';

interface OfficeLifeProps3DProps {
  preset: CozyLightingPreset;
}

const BOOK_COLORS = ['#D97757', '#62855C', '#4B7EA8', '#D48A29', '#8E6B94', '#C96A6A'] as const;

function LiveWallClock() {
  const hourPivotRef = useRef<THREE.Group | null>(null);
  const minutePivotRef = useRef<THREE.Group | null>(null);
  const secondPivotRef = useRef<THREE.Group | null>(null);

  useFrame(() => {
    const angles = computeAnalogClockAngles(new Date());
    if (hourPivotRef.current) hourPivotRef.current.rotation.z = angles.hourRad;
    if (minutePivotRef.current) minutePivotRef.current.rotation.z = angles.minuteRad;
    if (secondPivotRef.current) secondPivotRef.current.rotation.z = angles.secondRad;
  });

  return (
    <group position={[0, 2.78, -4.86]}>
      {/* Aro de madera del reloj */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.06, 24]} />
        <meshStandardMaterial color="#8A5E3B" roughness={0.7} />
      </mesh>
      {/* Caratula crema */}
      <mesh position={[0, 0, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.01, 24]} />
        <meshStandardMaterial color="#FFF9F0" roughness={0.85} />
      </mesh>
      {/* Manecilla de hora */}
      <group ref={hourPivotRef} position={[0, 0, 0.045]}>
        <mesh position={[0, 0.085, 0]}>
          <boxGeometry args={[0.032, 0.17, 0.01]} />
          <meshStandardMaterial color="#2E241C" />
        </mesh>
      </group>
      {/* Manecilla de minutos */}
      <group ref={minutePivotRef} position={[0, 0, 0.05]}>
        <mesh position={[0, 0.115, 0]}>
          <boxGeometry args={[0.022, 0.23, 0.01]} />
          <meshStandardMaterial color="#2E241C" />
        </mesh>
      </group>
      {/* Segundero terracota vivo */}
      <group ref={secondPivotRef} position={[0, 0, 0.055]}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.012, 0.25, 0.01]} />
          <meshStandardMaterial color="#D97757" />
        </mesh>
      </group>
    </group>
  );
}

function BoutiqueBookshelf() {
  const globeRef = useRef<THREE.Mesh | null>(null);

  useFrame(({ clock }) => {
    if (!globeRef.current) return;
    globeRef.current.rotation.y = clock.getElapsedTime() * 0.35;
  });

  return (
    <group position={[-6.58, 0, -3.15]} rotation={[0, Math.PI / 2, 0]}>
      {/* Estructura del librero */}
      <RoundedBox
        args={[1.35, 1.85, 0.42]}
        radius={0.04}
        smoothness={2}
        position={[0, 0.925, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#956740" roughness={0.76} />
      </RoundedBox>

      {/* Huecos interiores oscuros suaves para dar profundidad */}
      {[0.48, 0.98, 1.48].map((shelfY, sIdx) => (
        <group key={sIdx}>
          <mesh position={[0, shelfY, 0.05]}>
            <boxGeometry args={[1.18, 0.36, 0.34]} />
            <meshStandardMaterial color="#6D4A2E" roughness={0.85} />
          </mesh>
          {/* Libros coloridos Cozy */}
          {Array.from({ length: 5 }, (_, bIdx) => (
            <RoundedBox
              key={bIdx}
              args={[0.08, 0.24 + (bIdx % 3) * 0.03, 0.24]}
              radius={0.01}
              smoothness={1}
              position={[-0.42 + bIdx * 0.11 + sIdx * 0.05, shelfY - 0.04, 0.08]}
              castShadow
            >
              <meshStandardMaterial
                color={BOOK_COLORS[(bIdx + sIdx * 2) % BOOK_COLORS.length]}
                roughness={0.75}
              />
            </RoundedBox>
          ))}
        </group>
      ))}

      {/* Pequeño globo terraqueo giratorio sobre el librero */}
      <group position={[0.35, 1.98, 0]}>
        <mesh ref={globeRef} position={[0, 0.1, 0]} castShadow>
          <sphereGeometry args={[0.11, 14, 14]} />
          <meshStandardMaterial color="#6BA5C4" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.04, 10]} />
          <meshStandardMaterial color="#C89B54" />
        </mesh>
      </group>
    </group>
  );
}

export function OfficeLifeProps3D({ preset }: OfficeLifeProps3DProps) {
  return (
    <group>
      <LiveWallClock />
      <BoutiqueBookshelf />

      {/* Sillon Lounge acogedor + alfombra redonda junto a la Zona de Cafe */}
      <group position={[5.75, 0, 0.35]} rotation={[0, -Math.PI * 0.65, 0]}>
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[0.92, 0.92, 0.02, 22]} />
          <meshStandardMaterial
            color={preset.isNight ? '#3C4861' : '#E2D4C0'}
            roughness={0.95}
          />
        </mesh>
        <RoundedBox args={[0.86, 0.26, 0.78]} radius={0.08} smoothness={3} position={[0, 0.22, 0]} castShadow>
          <meshStandardMaterial color="#6E8D68" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.86, 0.56, 0.2]} radius={0.08} smoothness={3} position={[0, 0.52, -0.3]} castShadow>
          <meshStandardMaterial color="#6E8D68" roughness={0.85} />
        </RoundedBox>
        {/* Cojin terracota */}
        <RoundedBox
          args={[0.34, 0.28, 0.12]}
          radius={0.05}
          smoothness={2}
          position={[0.14, 0.45, -0.16]}
          rotation={[0.2, 0.15, 0.1]}
          castShadow
        >
          <meshStandardMaterial color="#D97757" roughness={0.8} />
        </RoundedBox>
      </group>

      {/* Cuadro botanico minimalista en el pilar noreste */}
      <group position={[6.15, 2.15, -4.87]}>
        <RoundedBox args={[0.85, 1.05, 0.05]} radius={0.02} smoothness={2} castShadow>
          <meshStandardMaterial color="#8E6744" roughness={0.75} />
        </RoundedBox>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.71, 0.91]} />
          <meshStandardMaterial color="#FAF3E8" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.04, 0.035]}>
          <circleGeometry args={[0.22, 18]} />
          <meshStandardMaterial color="#D97757" roughness={0.85} />
        </mesh>
      </group>

      {/* Haces suaves de luz solar / lunar entrando por los ventanales norte */}
      {[-3.4, 3.4].map((winX, idx) => (
        <mesh
          key={idx}
          position={[winX, 1.15, -3.55]}
          rotation={[0.62, 0, 0]}
        >
          <boxGeometry args={[3.2, 2.6, 0.06]} />
          <meshBasicMaterial
            color={preset.sunbeamColor}
            transparent
            opacity={preset.sunbeamOpacity}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
