import { RoundedBox } from '@react-three/drei';
import { useEffect, useState } from 'react';
import type { AgentRecord } from '../../../shared/storage/db';
import type { AgentStatus } from '../../agent-protocol/agent-event.types';
import type { DeskBayLayout } from '../../agents/navigation/office-waypoints';
import { useSceneStore } from '../scene.store';

interface AgentDeskBay3DProps {
  bay: DeskBayLayout;
  agent: AgentRecord | null;
  isNight: boolean;
}

function getStatusGlowColor(status: AgentStatus): string {
  switch (status) {
    case 'working':
      return '#62C38E';
    case 'planning':
      return '#73ACE0';
    case 'waiting_approval':
      return '#F5A623';
    case 'error':
      return '#E55B4E';
    case 'completed':
      return '#83C77C';
    case 'idle':
      return '#9CA3AF';
  }
}

export function AgentDeskBay3D({ bay, agent, isNight }: AgentDeskBay3DProps) {
  const [hovered, setHovered] = useState(false);
  const focusAgent = useSceneStore((state) => state.focusAgent);
  const openHireSlot = useSceneStore((state) => state.openHireSlot);
  const setHoveredLabel = useSceneStore((state) => state.setHoveredLabel);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const [dx, , dz] = bay.deskPosition;

  if (!agent) {
    // Puesto disponible listo para contratar un nuevo agente
    return (
      <group
        position={[dx, 0, dz]}
        onClick={(event) => {
          event.stopPropagation();
          openHireSlot(bay.slotIndex);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
          setHoveredLabel(`Puesto ${bay.slotIndex + 1} disponible — Contratar agente`);
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
          setHoveredLabel(null);
        }}
      >
        <RoundedBox
          args={[1.65, 0.05, 1.3]}
          radius={0.025}
          smoothness={2}
          position={[0, 0.03, 0.25]}
          receiveShadow
        >
          <meshStandardMaterial
            color={hovered ? '#D97757' : isNight ? '#39425E' : '#DFCBB2'}
            transparent
            opacity={hovered ? 0.52 : 0.35}
            roughness={0.85}
          />
        </RoundedBox>

        {/* Signo "+" minimalista Cozy sobre el espacio libre */}
        <group position={[0, hovered ? 0.22 : 0.14, 0.25]}>
          <RoundedBox args={[0.38, 0.08, 0.1]} radius={0.03} smoothness={2} castShadow>
            <meshStandardMaterial
              color={hovered ? '#D97757' : '#A99278'}
              emissive={hovered ? '#D97757' : '#000000'}
              emissiveIntensity={hovered ? 0.45 : 0}
            />
          </RoundedBox>
          <RoundedBox args={[0.1, 0.08, 0.38]} radius={0.03} smoothness={2} castShadow>
            <meshStandardMaterial
              color={hovered ? '#D97757' : '#A99278'}
              emissive={hovered ? '#D97757' : '#000000'}
              emissiveIntensity={hovered ? 0.45 : 0}
            />
          </RoundedBox>
        </group>
      </group>
    );
  }

  const statusColor = getStatusGlowColor(agent.status);
  const screenActive =
    agent.status === 'working' ||
    agent.status === 'waiting_approval' ||
    agent.status === 'error';

  return (
    <group
      position={[dx, 0, dz]}
      onClick={(event) => {
        event.stopPropagation();
        focusAgent(agent.id, agent.slotIndex);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        setHoveredLabel(`${agent.name} — ${agent.role}`);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
        setHoveredLabel(null);
      }}
    >
      {/* Escritorio individual de madera calida */}
      <RoundedBox
        args={[1.6, 0.1, 0.85]}
        radius={0.04}
        smoothness={3}
        position={[0, 0.74, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={hovered ? '#BA8B5E' : '#A97B50'} roughness={0.72} />
      </RoundedBox>

      {/* Patas */}
      {[
        [-0.68, 0.36, -0.32],
        [0.68, 0.36, -0.32],
        [-0.68, 0.36, 0.32],
        [0.68, 0.36, 0.32],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x!, y!, z!]} castShadow>
          <cylinderGeometry args={[0.04, 0.035, 0.72, 8]} />
          <meshStandardMaterial color="#6B4A2E" roughness={0.75} />
        </mesh>
      ))}

      {/* Monitor estilizado del agente */}
      <group position={[0, 1.07, -0.18]}>
        <RoundedBox args={[0.78, 0.46, 0.06]} radius={0.025} smoothness={2} castShadow>
          <meshStandardMaterial color="#2D3445" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[0.7, 0.38]} />
          <meshStandardMaterial
            color={screenActive ? statusColor : '#3C465E'}
            emissive={screenActive ? statusColor : '#1E2538'}
            emissiveIntensity={screenActive ? (isNight ? 0.9 : 0.6) : 0.15}
          />
        </mesh>
        <mesh position={[0, -0.27, -0.02]}>
          <boxGeometry args={[0.1, 0.14, 0.06]} />
          <meshStandardMaterial color="#454D5E" roughness={0.5} />
        </mesh>
      </group>

      {/* Barra luminosa silenciosa de estado en el borde del escritorio */}
      <RoundedBox args={[0.52, 0.04, 0.06]} radius={0.015} smoothness={2} position={[0, 0.81, 0.34]}>
        <meshStandardMaterial
          color={statusColor}
          emissive={statusColor}
          emissiveIntensity={agent.status === 'idle' ? 0.2 : 0.9}
        />
      </RoundedBox>

      {/* Silla estilizada con acento del color del agente */}
      <group position={[0, 0, 0.82]}>
        <RoundedBox args={[0.52, 0.09, 0.5]} radius={0.04} smoothness={2} position={[0, 0.44, 0]} castShadow>
          <meshStandardMaterial color={agent.accentColor} roughness={0.75} />
        </RoundedBox>
        <RoundedBox args={[0.5, 0.48, 0.09]} radius={0.04} smoothness={2} position={[0, 0.72, 0.22]} castShadow>
          <meshStandardMaterial color={agent.accentColor} roughness={0.75} />
        </RoundedBox>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.4, 8]} />
          <meshStandardMaterial color="#3E4452" roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}
