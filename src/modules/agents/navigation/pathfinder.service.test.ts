import { describe, expect, it } from 'vitest';
import { MAX_AGENTS } from '../agents.types';
import { OFFICE_WAYPOINT_GRAPH, type WaypointNodeId } from './office-waypoints';
import {
  computePathDistance,
  findShortestWaypointPath,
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

        // Verifica que cada salto consecutivo exista realmente en el grafo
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

  it('falla rapidamente si se solicita un escritorio fuera de rango o nodo inexistente', () => {
    expect(() => resolveZoneWaypoint('agent_desk', 6)).toThrow(/invalido/i);
    expect(() =>
      findShortestWaypointPath('coffee_lounge', 'zona_fantasma' as WaypointNodeId),
    ).toThrow(/desconocido/i);
  });
});
