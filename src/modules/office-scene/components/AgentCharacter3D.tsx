import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AgentRecord } from '../../../shared/storage/db';
import {
  DESK_BAY_LAYOUTS,
  getCoffeeLoungePositionForSlot,
  getMissionWallPositionForSlot,
  type Vec3Tuple,
} from '../../agents/navigation/office-waypoints';
import {
  findNearestWaypointId,
  findShortestWaypointPath,
  lerpAngleShortest,
  resolveZoneWaypoint,
} from '../../agents/navigation/pathfinder.service';
import { useSceneStore } from '../scene.store';

interface AgentCharacter3DProps {
  agent: AgentRecord;
}

const WALK_SPEED = 2.4;

function getFinalRestingPosition(agent: AgentRecord): Vec3Tuple {
  if (agent.currentZone === 'coffee_lounge') {
    return getCoffeeLoungePositionForSlot(agent.slotIndex);
  }
  if (agent.currentZone === 'mission_wall') {
    return getMissionWallPositionForSlot(agent.slotIndex);
  }
  const bay = DESK_BAY_LAYOUTS[agent.slotIndex];
  return bay ? bay.seatPosition : [0, 0, 0];
}

function getRestingRotationY(agent: AgentRecord): number {
  if (agent.currentZone === 'mission_wall') return -Math.PI / 2;
  if (agent.currentZone === 'coffee_lounge') return Math.PI;
  return Math.PI;
}

export function AgentCharacter3D({ agent }: AgentCharacter3DProps) {
  const rootRef = useRef<THREE.Group | null>(null);
  const headGroupRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Mesh | null>(null);
  const rightArmRef = useRef<THREE.Mesh | null>(null);
  const haloRef = useRef<THREE.Mesh | null>(null);

  const [hovered, setHovered] = useState(false);
  const focusAgent = useSceneStore((state) => state.focusAgent);
  const setHoveredLabel = useSceneStore((state) => state.setHoveredLabel);

  const initialPos = getFinalRestingPosition(agent);
  const currentPosRef = useRef(new THREE.Vector3(initialPos[0], initialPos[1], initialPos[2]));
  const routePointsRef = useRef<THREE.Vector3[]>([]);
  const isWalkingRef = useRef(false);

  useEffect(() => {
    const targetNode = resolveZoneWaypoint(agent.currentZone, agent.slotIndex);
    const finalVec = getFinalRestingPosition(agent);
    const nearestStartNode = findNearestWaypointId([
      currentPosRef.current.x,
      0,
      currentPosRef.current.z,
    ]);

    if (targetNode === nearestStartNode) {
      routePointsRef.current = [new THREE.Vector3(finalVec[0], finalVec[1], finalVec[2])];
      isWalkingRef.current = currentPosRef.current.distanceTo(routePointsRef.current[0]!) > 0.08;
      return;
    }

    const pathNodes = findShortestWaypointPath(nearestStartNode, targetNode);
    const vectors = pathNodes.map(
      (node) => new THREE.Vector3(node.position[0], node.position[1], node.position[2]),
    );
    vectors.push(new THREE.Vector3(finalVec[0], finalVec[1], finalVec[2]));

    routePointsRef.current = vectors;
    isWalkingRef.current = true;
  }, [agent.currentZone, agent.slotIndex]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame(({ clock }, delta) => {
    if (!rootRef.current) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.1);

    // 1. Navegacion fluida por waypoints
    if (isWalkingRef.current && routePointsRef.current.length > 0) {
      const nextTarget = routePointsRef.current[0]!;
      const dx = nextTarget.x - currentPosRef.current.x;
      const dz = nextTarget.z - currentPosRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= WALK_SPEED * dt + 0.03) {
        currentPosRef.current.copy(nextTarget);
        routePointsRef.current.shift();
        if (routePointsRef.current.length === 0) {
          isWalkingRef.current = false;
        }
      } else {
        const step = (WALK_SPEED * dt) / dist;
        currentPosRef.current.x += dx * step;
        currentPosRef.current.z += dz * step;
        const targetAngle = Math.atan2(dx, dz);
        rootRef.current.rotation.y = lerpAngleShortest(
          rootRef.current.rotation.y,
          targetAngle,
          1 - Math.exp(-9 * dt),
        );
      }

      const walkBob = Math.abs(Math.sin(t * 10)) * 0.07;
      rootRef.current.position.set(currentPosRef.current.x, walkBob, currentPosRef.current.z);

      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = Math.sin(t * 10) * 0.45;
        rightArmRef.current.rotation.x = -Math.sin(t * 10) * 0.45;
      }
    } else {
      // 2. Animacion fisica segun estado en destino
      const restingY = agent.currentZone === 'agent_desk' ? -0.1 : 0;
      const breath = Math.sin(t * 2.4 + agent.slotIndex) * 0.015;
      rootRef.current.position.set(
        currentPosRef.current.x,
        restingY + breath,
        currentPosRef.current.z,
      );

      const restRot = getRestingRotationY(agent);
      rootRef.current.rotation.y = lerpAngleShortest(
        rootRef.current.rotation.y,
        restRot,
        1 - Math.exp(-6 * dt),
      );

      if (leftArmRef.current && rightArmRef.current) {
        if (agent.status === 'working') {
          leftArmRef.current.rotation.x = -0.85 + Math.sin(t * 14) * 0.14;
          rightArmRef.current.rotation.x = -0.85 - Math.sin(t * 14) * 0.14;
        } else if (agent.status === 'waiting_approval') {
          leftArmRef.current.rotation.x = -0.35;
          rightArmRef.current.rotation.x = -1.95 + Math.sin(t * 4) * 0.15;
        } else {
          leftArmRef.current.rotation.x = Math.sin(t * 1.5) * 0.05;
          rightArmRef.current.rotation.x = -Math.sin(t * 1.5) * 0.05;
        }
      }

      // Micro-expresividad natural de mirada y cabeza segun actividad
      if (headGroupRef.current) {
        if (agent.status === 'working') {
          headGroupRef.current.rotation.y = Math.sin(t * 1.8 + agent.slotIndex) * 0.08;
          headGroupRef.current.rotation.x = 0.08 + Math.sin(t * 3.2) * 0.025;
        } else if (agent.status === 'planning') {
          headGroupRef.current.rotation.y = Math.sin(t * 1.3 + agent.slotIndex) * 0.24;
          headGroupRef.current.rotation.x = -0.08;
        } else {
          headGroupRef.current.rotation.y = Math.sin(t * 0.85 + agent.slotIndex * 1.7) * 0.22;
          headGroupRef.current.rotation.x = Math.sin(t * 1.1) * 0.03;
        }
      }
    }

    // 3. Halo visual silencioso para aprobacion, error o entrega
    if (haloRef.current) {
      haloRef.current.rotation.y = t * 1.8;
      const pulse = 1 + Math.sin(t * 4.2) * 0.12;
      haloRef.current.scale.setScalar(pulse);
    }
  });

  const showHalo =
    agent.status === 'waiting_approval' ||
    agent.status === 'error' ||
    agent.status === 'completed';

  const haloColor =
    agent.status === 'waiting_approval'
      ? '#FFB463'
      : agent.status === 'error'
        ? '#E55B4E'
        : '#73B86C';

  return (
    <group
      ref={rootRef}
      position={[initialPos[0], initialPos[1], initialPos[2]]}
      onClick={(event) => {
        event.stopPropagation();
        focusAgent(agent.id, agent.slotIndex);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        setHoveredLabel(`${agent.name} (${agent.role})`);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
        setHoveredLabel(null);
      }}
    >
      {/* Piernas estilizadas */}
      <mesh position={[-0.1, 0.25, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.26, 6, 10]} />
        <meshStandardMaterial color="#3B4254" roughness={0.8} />
      </mesh>
      <mesh position={[0.1, 0.25, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.26, 6, 10]} />
        <meshStandardMaterial color="#3B4254" roughness={0.8} />
      </mesh>

      {/* Torso Cozy con el color de acento del agente */}
      <RoundedBox
        args={[0.42, 0.48, 0.28]}
        radius={0.1}
        smoothness={3}
        position={[0, 0.68, 0]}
        castShadow
      >
        <meshStandardMaterial
          color={agent.accentColor}
          emissive={hovered ? agent.accentColor : '#000000'}
          emissiveIntensity={hovered ? 0.22 : 0}
          roughness={0.68}
        />
      </RoundedBox>

      {/* Brazos articulados */}
      <mesh ref={leftArmRef} position={[-0.27, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.24, 6, 10]} />
        <meshStandardMaterial color={agent.accentColor} roughness={0.7} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.27, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.24, 6, 10]} />
        <meshStandardMaterial color={agent.accentColor} roughness={0.7} />
      </mesh>

      {/* Cabeza redondeada y visor amigable con movimiento organico */}
      <group ref={headGroupRef} position={[0, 1.12, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.21, 16, 16]} />
          <meshStandardMaterial color="#F2D2B6" roughness={0.65} />
        </mesh>
        <RoundedBox args={[0.26, 0.08, 0.08]} radius={0.03} smoothness={2} position={[0, 0.02, 0.17]}>
          <meshStandardMaterial color="#2D3445" roughness={0.35} />
        </RoundedBox>
      </group>

      {/* Emblema visual de jerarquia (Director de Cotizaciones / Subagente Especializado) */}
      {agent.agentKind === 'quote_director' && (
        <group position={[0, 1.4, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.12, 0.028, 8, 18]} />
            <meshStandardMaterial
              color="#EAB308"
              emissive="#D48A29"
              emissiveIntensity={0.45}
              metalness={0.5}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0.055, 0]} castShadow>
            <octahedronGeometry args={[0.06, 0]} />
            <meshStandardMaterial
              color="#FACC15"
              emissive="#D48A29"
              emissiveIntensity={0.55}
              metalness={0.55}
              roughness={0.25}
            />
          </mesh>
        </group>
      )}
      {agent.agentKind === 'insurer_specialist' && (
        <mesh position={[0.11, 0.78, 0.145]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.02, 12]} />
          <meshStandardMaterial
            color="#FFF9F0"
            emissive={agent.accentColor}
            emissiveIntensity={0.35}
            roughness={0.3}
          />
        </mesh>
      )}

      {/* Taza de cafe en la mano cuando descansa en la Zona de Cafe */}
      {agent.status === 'idle' && agent.currentZone === 'coffee_lounge' && (
        <mesh position={[0.31, 0.62, 0.14]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.1, 10]} />
          <meshStandardMaterial color="#FFF9F0" roughness={0.4} />
        </mesh>
      )}

      {/* Halo visual silencioso sobre la cabeza */}
      {showHalo && (
        <mesh ref={haloRef} position={[0, 1.56, 0]}>
          {agent.status === 'error' ? (
            <octahedronGeometry args={[0.14, 0]} />
          ) : (
            <torusGeometry args={[0.17, 0.035, 10, 24]} />
          )}
          <meshStandardMaterial
            color={haloColor}
            emissive={haloColor}
            emissiveIntensity={1.1}
            roughness={0.25}
          />
        </mesh>
      )}
    </group>
  );
}
