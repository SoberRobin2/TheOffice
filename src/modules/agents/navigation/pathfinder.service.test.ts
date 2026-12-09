import { describe, expect, it } from 'vitest';
import { MAX_AGENTS } from '../agents.types';
import { OFFICE_WAYPOINT_GRAPH, type WaypointNodeId } from './office-waypoints';
import {
  computePathDistance,
  findNearestWaypointId,
  findShortestWaypointPath,
  lerpAngleShortest,
  resolveZoneWaypoint,
} from './pathfinder.service';

describe('pathfinder.service', () => {
  it('resuelve rutas validas y conectadas entre todas las zonas y los 6 escritorios', () => {
    const hubs: WaypointNodeId[] = ['boss_desk', 'mission_wall', 'coffee_lounge'];

    for (let slot = 0; slot < MAX_AGENTS; slot++) {
      const deskNode = resolveZoneWaypoint('agent_desk', slot);
      for (const hub of hubs) {
        const path = findShortestWaypointPath(hub, deskNode);
        expect(path[0]?.id).toBe(hub);
        expect(path[path.length - 1]?.id).toBe(deskNode);
        expect(computePathDistance(path)).toBeGreaterThan(0);

        for (let idx = 1; idx < path.length; idx++) {
          const prev = path[idx - 1]!;
          const curr = path[idx]!;
          expect(OFFICE_WAYPOINT_GRAPH[prev.id].neighbors).toContain(curr.id);
        }
      }
    }
  });

  it('devuelve un solo nodo cuando origen y destino coinciden', () => {
    const path = findShortestWaypointPath('coffee_lounge', 'coffee_lounge');
    expect(path).toHaveLength(1);
    expect(computePathDistance(path)).toBe(0);
  });

  it('encuentra el waypoint real mas cercano durante cambios de estado a mitad de caminata', () => {
    expect(findNearestWaypointId([0.1, 0, -1.15])).toBe('corridor_north');
    expect(findNearestWaypointId([4.85, 0, -0.95])).toBe('coffee_lounge');
    expect(findNearestWaypointId([-5.05, 0, -0.75])).toBe('mission_wall');
  });

  it('interpola angulos por el arco mas corto al cruzar la frontera -PI / +PI sin giro de 350 grados', () => {
    const fromAngle = -3.09; // Casi -PI
    const toAngle = 3.09; // Casi +PI (diferencia real ~0.103 rad cruzando PI)
    const halfway = lerpAngleShortest(fromAngle, toAngle, 0.5);

    // Si interpolara linealmente daria 0 (mirando al lado opuesto!). Con arco corto queda cerca de -PI/+PI:
    expect(Math.abs(halfway)).toBeGreaterThan(3.0);
  });

  it('falla rapidamente si se solicita un escritorio fuera de rango o nodo inexistente', () => {
    expect(() => resolveZoneWaypoint('agent_desk', 6)).toThrow(/invalido/i);
    expect(() =>
      findShortestWaypointPath('coffee_lounge', 'zona_fantasma' as WaypointNodeId),
    ).toThrow(/desconocido/i);
  });
});
