import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import { useSceneStore } from '../scene.store';

interface BossDesk3DProps {
  pendingApprovalsCount: number;
  isNight: boolean;
}

export function BossDesk3D({ pendingApprovalsCount, isNight }: BossDesk3DProps) {
  const [hovered, setHovered] = useState(false);
  const beaconRef = useRef<THREE.Mesh | null>(null);
  const focusBossDesk = useSceneStore((state) => state.focusBossDesk);
  const setHoveredLabel = useSceneStore((state) => state.setHoveredLabel);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame(({ clock }) => {
    if (!beaconRef.current || pendingApprovalsCount === 0) return;
    const pulse = 0.85 + Math.sin(clock.getElapsedTime() * 3.4) * 0.25;
    beaconRef.current.scale.setScalar(pulse);
    beaconRef.current.position.y = 1.38 + Math.sin(clock.getElapsedTime() * 2.2) * 0.06;
  });

  return (
    <group
      position={[0, 0, -3.55]}
      onClick={(event) => {
        event.stopPropagation();
        focusBossDesk();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        setHoveredLabel(
          pendingApprovalsCount > 0
            ? `Escritorio del Jefe (${pendingApprovalsCount} por aprobar)`
            : 'Escritorio del Jefe',
        );
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
        setHoveredLabel(null);
      }}
    >
      {/* Tarima sutil de mando central */}
      <RoundedBox args={[3.4, 0.08, 2.0]} radius={0.04} smoothness={2} position={[0, 0.04, 0.1]} receiveShadow>
        <meshStandardMaterial
          color={hovered ? '#E0B98C' : '#C89B6E'}
          roughness={0.8}
        />
      </RoundedBox>

      {/* Cubierta del escritorio ejecutivo */}
      <RoundedBox
        args={[2.6, 0.12, 1.05]}
        radius={0.05}
        smoothness={3}
        position={[0, 0.78, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#8E5E3B" roughness={0.65} />
      </RoundedBox>

      {/* Patas estilizadas */}
      {[
        [-1.12, 0.4, -0.38],
        [1.12, 0.4, -0.38],
        [-1.12, 0.4, 0.38],
        [1.12, 0.4, 0.38],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x!, y!, z!]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.72, 10]} />
          <meshStandardMaterial color="#593A24" roughness={0.7} />
        </mesh>
      ))}

      {/* Monitor panoramico central */}
      <group position={[0, 1.18, -0.15]}>
        <RoundedBox args={[1.25, 0.56, 0.07]} radius={0.03} smoothness={2} castShadow>
          <meshStandardMaterial color="#2C3240" roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[1.15, 0.46]} />
          <meshStandardMaterial
            color="#6E9EC9"
            emissive="#7EB3E0"
            emissiveIntensity={hovered ? 0.9 : isNight ? 0.85 : 0.45}
          />
        </mesh>
        <mesh position={[0, -0.34, -0.02]} castShadow>
          <boxGeometry args={[0.14, 0.16, 0.08]} />
          <meshStandardMaterial color="#424957" roughness={0.5} />
        </mesh>
      </group>

      {/* Lampara calida de laton */}
      <group position={[0.92, 0.84, -0.22]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 0.08, 12]} />
          <meshStandardMaterial color="#C89B54" metalness={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.36, 8]} />
          <meshStandardMaterial color="#C89B54" metalness={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.44, 0.04]} castShadow>
          <coneGeometry args={[0.18, 0.18, 12]} />
          <meshStandardMaterial
            color="#D97757"
            emissive="#FFB463"
            emissiveIntensity={isNight ? 0.95 : 0.2}
            roughness={0.6}
          />
        </mesh>
      </group>

      {/* Bandeja de aprobaciones con baliza ambar silenciosa si hay pendientes */}
      <group position={[-0.88, 0.88, 0.12]}>
        <RoundedBox args={[0.42, 0.08, 0.32]} radius={0.02} smoothness={2} castShadow>
          <meshStandardMaterial color="#E6D8C5" roughness={0.8} />
        </RoundedBox>
        {pendingApprovalsCount > 0 && (
          <mesh ref={beaconRef} position={[0, 0.48, 0]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial
              color="#FFB463"
              emissive="#F59E0B"
              emissiveIntensity={1.15}
              roughness={0.3}
            />
          </mesh>
        )}
      </group>

      {/* Silla ejecutiva del Jefe detras del escritorio */}
      <group position={[0, 0.08, -0.78]}>
        <RoundedBox args={[0.68, 0.12, 0.62]} radius={0.05} smoothness={2} position={[0, 0.48, 0]} castShadow>
          <meshStandardMaterial color="#5E4638" roughness={0.8} />
        </RoundedBox>
        <RoundedBox args={[0.66, 0.72, 0.12]} radius={0.05} smoothness={2} position={[0, 0.88, -0.26]} castShadow>
          <meshStandardMaterial color="#5E4638" roughness={0.8} />
        </RoundedBox>
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.42, 8]} />
          <meshStandardMaterial color="#3A3F4B" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
