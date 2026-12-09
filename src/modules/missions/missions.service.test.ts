import { describe, expect, it } from 'vitest';
import {
  advanceMissionStep,
  createMissionEntity,
  resetMissionForRetry,
  resolveMissionApproval,
  startMissionExecution,
  startMissionPlanning,
} from './missions.service';

describe('missions.service', () => {
  it('recorre el ciclo completo con punto de aprobacion del Jefe', () => {
    const created = createMissionEntity(
      {
        title: 'Auditar arquitectura',
        objective: 'Revisar modulos y proponer mejoras',
        assignedAgentId: 'agent-1',
        requiresApproval: true,
        stepLabels: ['Leer modulos', 'Redactar reporte'],
      },
      '2026-12-09T14:00:00.000Z',
      'mission-1',
    );

    expect(created.status).toBe('queued');
    expect(created.steps).toHaveLength(2);

    const planning = startMissionPlanning(created);
    expect(planning.status).toBe('planning');

    const running = startMissionExecution(planning);
    expect(running.status).toBe('in_progress');

    const step1 = advanceMissionStep(running);
    expect(step1.completedStepLabel).toBe('Leer modulos');
    expect(step1.updated.status).toBe('in_progress');
    expect(step1.updated.steps[0]?.completed).toBe(true);

    const step2 = advanceMissionStep(step1.updated);
    expect(step2.completedStepLabel).toBe('Redactar reporte');
    expect(step2.updated.status).toBe('waiting_approval');
    expect(step2.updated.deliverableSummary).toContain('Auditar arquitectura');

    const approved = resolveMissionApproval(step2.updated, 'approved', 'Excelente trabajo');
    expect(approved.status).toBe('completed');
    expect(approved.approvalFeedback).toBe('Excelente trabajo');
  });

  it('pasa a error al rechazar y permite reintentar limpiamente', () => {
    const created = createMissionEntity({
      title: 'Preparar demo',
      objective: 'Generar guion',
      assignedAgentId: 'agent-1',
      requiresApproval: true,
      stepLabels: ['Escribir guion'],
    });
    const waiting = advanceMissionStep(startMissionExecution(startMissionPlanning(created))).updated;
    expect(waiting.status).toBe('waiting_approval');

    const rejected = resolveMissionApproval(waiting, 'rejected', 'Faltan metricas');
    expect(rejected.status).toBe('error');
    expect(rejected.approvalFeedback).toBe('Faltan metricas');

    const retried = resetMissionForRetry(rejected);
    expect(retried.status).toBe('planning');
    expect(retried.currentStepIndex).toBe(0);
    expect(retried.steps[0]?.completed).toBe(false);
  });

  it('valida precondiciones fail-fast al crear o aprobar', () => {
    expect(() =>
      createMissionEntity({
        title: '   ',
        objective: 'Algo',
        assignedAgentId: 'agent-1',
        requiresApproval: false,
        stepLabels: ['Paso 1'],
      }),
    ).toThrow(/titulo/i);

    expect(() =>
      createMissionEntity({
        title: 'Sin pasos',
        objective: 'Nada',
        assignedAgentId: 'agent-1',
        requiresApproval: false,
        stepLabels: ['   '],
      }),
    ).toThrow(/al menos un paso/i);

    const queued = createMissionEntity({
      title: 'Pendiente',
      objective: 'Test',
      assignedAgentId: 'agent-1',
      requiresApproval: true,
      stepLabels: ['Paso 1'],
    });
    expect(() => resolveMissionApproval(queued, 'approved')).toThrow(/espera de aprobacion/i);
  });
});
