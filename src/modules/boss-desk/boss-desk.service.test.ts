import { describe, expect, it } from 'vitest';
import { createAgentEntity, applyAgentStatusTransition } from '../agents/agents.service';
import { createMissionEntity, startMissionExecution, startMissionPlanning, advanceMissionStep } from '../missions/missions.service';
import {
  computeTeamOverview,
  createBossNoteEntity,
  createBossTaskEntity,
  sortBossNotes,
  toggleBossNotePinEntity,
  toggleBossTaskEntity,
} from './boss-desk.service';

describe('boss-desk.service', () => {
  it('gestiona tareas del Jefe y ordena notas fijadas primero', () => {
    const task = createBossTaskEntity('Definir roadmap Q1', 'high');
    expect(task.completed).toBe(false);
    const done = toggleBossTaskEntity(task);
    expect(done.completed).toBe(true);

    expect(() => createBossTaskEntity('   ')).toThrow(/titulo/i);

    const n1 = createBossNoteEntity('Idea 1', 'Contenido A', false, '2026-12-09T10:00:00.000Z');
    const n2 = createBossNoteEntity('Idea 2', 'Contenido B', true, '2026-12-09T09:00:00.000Z');
    const sorted = sortBossNotes([n1, n2]);
    expect(sorted[0]?.id).toBe(n2.id);

    const unpinned = toggleBossNotePinEntity(n2, '2026-12-09T09:30:00.000Z');
    expect(sortBossNotes([n1, unpinned])[0]?.id).toBe(n1.id);
  });

  it('calcula con exactitud las metricas globales del equipo y aprobaciones pendientes', () => {
    const a1 = applyAgentStatusTransition(
      createAgentEntity([], {
        name: 'Nova',
        role: 'Dev',
        specialty: 'TS',
        accentColor: '#D97757',
      }),
      'working',
      'm-1',
    );
    const a2 = applyAgentStatusTransition(
      createAgentEntity([a1], {
        name: 'Atlas',
        role: 'QA',
        specialty: 'Tests',
        accentColor: '#62855C',
      }),
      'waiting_approval',
      'm-2',
    );

    const m2 = advanceMissionStep(
      startMissionExecution(
        startMissionPlanning(
          createMissionEntity({
            title: 'Validar release',
            objective: 'Suite completa',
            assignedAgentId: a2.id,
            requiresApproval: true,
            stepLabels: ['Correr pruebas'],
          }),
        ),
      ),
    ).updated;

    const overview = computeTeamOverview([a1, a2], [m2]);
    expect(overview.totalAgents).toBe(2);
    expect(overview.availableSlots).toBe(4);
    expect(overview.working).toBe(1);
    expect(overview.waitingApproval).toBe(1);
    expect(overview.pendingApprovalsCount).toBe(1);
  });
});
