import { RoundedBox } from '@react-three/drei';
import { useEffect, useState } from 'react';
import type { MissionRecord } from '../../../shared/storage/db';
import { useSceneStore } from '../scene.store';

interface MissionWall3DProps {
  missions: readonly MissionRecord[];
}

const CARD_COLORS: Record<MissionRecord['status'], string> = {
  queued: '#E9DCC9',
  planning: '#8AB8E6',
  in_progress: '#85C79B',
  waiting_approval: '#F6BE65',
  completed: '#B4D6A8',
  error: '#E88378',
};

export function MissionWall3D({ missions }: MissionWall3DProps) {
  const [hovered, setHovered] = useState(false);
  const focusMissionWall = useSceneStore((state) => state.focusMissionWall);
  const setHoveredLabel = useSceneStore((state) => state.setHoveredLabel);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const visibleCards = missions.slice(0, 8);

  return (
    <group
      position={[-6.84, 1.85, -0.6]}
      rotation={[0, Math.PI / 2, 0]}
      onClick={(event) => {
        event.stopPropagation();
        focusMissionWall();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        setHoveredLabel(`Pizarra de Misiones (${missions.length})`);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
        setHoveredLabel(null);
      }}
    >
      {/* Marco de madera calida */}
      <RoundedBox args={[3.1, 1.65, 0.12]} radius={0.05} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color={hovered ? '#A5754A' : '#8F633D'} roughness={0.75} />
      </RoundedBox>

      {/* Superficie crema de la pizarra */}
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={[2.86, 1.42]} />
        <meshStandardMaterial color="#FAF4EB" roughness={0.9} />
      </mesh>

      {/* Tarjetas de misiones reflejando datos reales */}
      {visibleCards.map((mission, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const x = -0.95 + col * 0.64;
        const y = 0.28 - row * 0.56;
        return (
          <RoundedBox
            key={mission.id}
            args={[0.5, 0.42, 0.03]}
            radius={0.02}
            smoothness={2}
            position={[x, y, 0.085]}
            castShadow
          >
            <meshStandardMaterial color={CARD_COLORS[mission.status]} roughness={0.8} />
          </RoundedBox>
        );
      })}

      {/* Placeholder suave si aun no hay misiones creadas */}
      {visibleCards.length === 0 && (
        <RoundedBox args={[0.52, 0.42, 0.025]} radius={0.02} smoothness={2} position={[-0.95, 0.28, 0.082]}>
          <meshStandardMaterial color="#EFE5D5" roughness={0.85} />
        </RoundedBox>
      )}
    </group>
  );
}
