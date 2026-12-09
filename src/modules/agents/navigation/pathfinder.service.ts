import type { OfficeZone } from '../../agent-protocol/agent-event.types';
import { MAX_AGENTS } from '../agents.types';
import {
  OFFICE_WAYPOINT_GRAPH,
  type Vec3Tuple,
  type WaypointNode,
  type WaypointNodeId,
} from './office-waypoints';

export function resolveZoneWaypoint(zone: OfficeZone, slotIndex: number): WaypointNodeId {
  switch (zone) {
    case 'boss_desk':
      return 'boss_desk';
    case 'mission_wall':
      return 'mission_wall';
    case 'coffee_lounge':
      return 'coffee_lounge';
    case 'agent_desk': {
      if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= MAX_AGENTS) {
        throw new Error(`Slot de escritorio invalido para navegacion: ${slotIndex}.`);
      }
      return `desk_${slotIndex}` as WaypointNodeId;
    }
  }
}

export function computeSegmentDistance(a: Vec3Tuple, b: Vec3Tuple): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  return Math.hypot(dx, dy, dz);
}

/**
 * Encuentra el nodo del grafo mas cercano a una posicion 3D arbitraria.
 * Evita que un cambio de estado a mitad de caminata calcule rutas desde un nodo
 * al que el agente todavia no habia llegado.
 */
export function findNearestWaypointId(position: Vec3Tuple): WaypointNodeId {
  let bestId: WaypointNodeId = 'corridor_center';
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const node of Object.values(OFFICE_WAYPOINT_GRAPH)) {
    const dist = computeSegmentDistance(position, node.position);
    if (dist < bestDistance) {
      bestDistance = dist;
      bestId = node.id;
    }
  }

  return bestId;
}

/**
 * Interpola dos angulos en radianes tomando siempre el arco mas corto (-PI..PI),
 * evitando giros de 350 grados cuando el agente cruza el eje -PI / +PI.
 */
export function lerpAngleShortest(currentRad: number, targetRad: number, alpha: number): number {
  const twoPi = Math.PI * 2;
  const wrappedDelta = ((((targetRad - currentRad + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
  return currentRad + wrappedDelta * Math.max(0, Math.min(1, alpha));
}

export function findShortestWaypointPath(
  fromId: WaypointNodeId,
  toId: WaypointNodeId,
): readonly WaypointNode[] {
  const startNode = OFFICE_WAYPOINT_GRAPH[fromId];
  const endNode = OFFICE_WAYPOINT_GRAPH[toId];

  if (!startNode) {
    throw new Error(`Nodo de origen desconocido en el mapa: ${String(fromId)}.`);
  }
  if (!endNode) {
    throw new Error(`Nodo de destino desconocido en el mapa: ${String(toId)}.`);
  }
  if (fromId === toId) {
    return [startNode];
  }

  const queue: WaypointNodeId[] = [fromId];
  const visited = new Set<WaypointNodeId>([fromId]);
  const cameFrom = new Map<WaypointNodeId, WaypointNodeId>();

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === toId) {
      break;
    }

    const currentNode = OFFICE_WAYPOINT_GRAPH[current];
    for (const neighbor of currentNode.neighbors) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);
      cameFrom.set(neighbor, current);
      queue.push(neighbor);
    }
  }

  if (!visited.has(toId)) {
    throw new Error(`No existe ruta conectada entre ${fromId} y ${toId}.`);
  }

  const reversedIds: WaypointNodeId[] = [toId];
  let cursor: WaypointNodeId | undefined = toId;
  while (cursor && cursor !== fromId) {
    const parent = cameFrom.get(cursor);
    if (!parent) break;
    reversedIds.push(parent);
    cursor = parent;
  }

  return reversedIds.reverse().map((nodeId) => OFFICE_WAYPOINT_GRAPH[nodeId]);
}

export function computePathDistance(nodes: readonly WaypointNode[]): number {
  let total = 0;
  for (let index = 1; index < nodes.length; index++) {
    const prev = nodes[index - 1]!;
    const curr = nodes[index]!;
    total += computeSegmentDistance(prev.position, curr.position);
  }
  return total;
}
