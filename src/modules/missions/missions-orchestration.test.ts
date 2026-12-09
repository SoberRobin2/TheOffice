import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { officeDb } from '../../shared/storage/db';
import { useAgentsStore } from '../agents/agents.store';
import { computeTeamOverview } from '../boss-desk/boss-desk.service';
import { DEFAULT_LOCAL_RUNNER_TIMINGS, localMissionRunner } from './local-runner.service';
import { saveMission } from './missions.repository';
import {
  advanceMissionStep,
  createMissionEntity,
  startMissionExecution,
  startMissionPlanning,
} from './missions.service';
import { useMissionsStore } from './missions.store';

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('missions + agents store orchestration', () => {
  beforeEach(async () => {
    localMissionRunner.cancelAll();
    localMissionRunner.configureTimings({
      planningDelayMs: 15,
      stepDurationMs: 15,
      completionCooldownMs: 15,
    });
    await Promise.all([
      officeDb.agents.clear(),
      officeDb.missions.clear(),
      officeDb.agentLogs.clear(),
    ]);
    useAgentsStore.setState({ agents: [], hydrated: false });
    useMissionsStore.setState({ missions: [], logs: [], hydrated: false });
  });

  afterEach(() => {
    localMissionRunner.cancelAll();
    localMissionRunner.configureTimings(DEFAULT_LOCAL_RUNNER_TIMINGS);
  });

  it('impide asignar una segunda mision simultanea a un agente ocupado o a un agente inexistente', async () => {
    localMissionRunner.configureTimings({
      planningDelayMs: 5000,
      stepDurationMs: 5000,
      completionCooldownMs: 5000,
    });
    await useAgentsStore.getState().hydrate();
    await useMissionsStore.getState().hydrate();

    const nova = useAgentsStore.getState().agents[0]!;

    await useMissionsStore.getState().createAndLaunchMission({
      title: 'Mision A',
      objective: 'En vuelo',
      assignedAgentId: nova.id,
      requiresApproval: true,
      stepLabels: ['Paso 1'],
    });

    await expect(
      useMissionsStore.getState().createAndLaunchMission({
        title: 'Mision B simultanea',
        objective: 'Colision',
        assignedAgentId: nova.id,
        requiresApproval: false,
        stepLabels: ['Paso X'],
      }),
    ).rejects.toThrow(/mision activa/i);

    await expect(
      useMissionsStore.getState().createAndLaunchMission({
        title: 'Mision huerfana',
        objective: 'Agente fantasma',
        assignedAgentId: 'agente-eliminado-id',
        requiresApproval: false,
        stepLabels: ['Paso 1'],
      }),
    ).rejects.toThrow(/no esta activo/i);
  });

  it('aborta misiones por aprobar cuando el agente es dado de baja evitando aprobaciones fantasma', async () => {
    await useAgentsStore.getState().hydrate();
    await useMissionsStore.getState().hydrate();
    const nova = useAgentsStore.getState().agents[0]!;

    await useMissionsStore.getState().createAndLaunchMission({
      title: 'Entrega pendiente',
      objective: 'Quedara esperando visto bueno',
      assignedAgentId: nova.id,
      requiresApproval: true,
      stepLabels: ['Unico paso'],
    });

    await waitMs(80);

    expect(useMissionsStore.getState().missions[0]?.status).toBe('waiting_approval');
    expect(
      computeTeamOverview(
        useAgentsStore.getState().agents,
        useMissionsStore.getState().missions,
      ).pendingApprovalsCount,
    ).toBe(1);

    await useAgentsStore
      .getState()
      .dismissAgent(nova.id, useMissionsStore.getState().abortActiveMissionsForAgent);

    const overviewAfter = computeTeamOverview(
      useAgentsStore.getState().agents,
      useMissionsStore.getState().missions,
    );
    expect(overviewAfter.totalAgents).toBe(0);
    expect(overviewAfter.pendingApprovalsCount).toBe(0);
    expect(useMissionsStore.getState().missions[0]?.status).toBe('error');
  });

  it('reanuda automaticamente al hidratar una mision que habia quedado en in_progress antes de recargar', async () => {
    await useAgentsStore.getState().hydrate();
    const nova = useAgentsStore.getState().agents[0]!;

    const midway = advanceMissionStep(
      startMissionExecution(
        startMissionPlanning(
          createMissionEntity({
            title: 'Mision interrumpida por F5',
            objective: 'Terminar paso 2 tras recarga',
            assignedAgentId: nova.id,
            requiresApproval: false,
            stepLabels: ['Paso 1 hecho', 'Paso 2 pendiente'],
          }),
        ),
      ),
    ).updated;

    await saveMission(midway);

    // Simula recarga de pagina: rehidratar store de misiones
    await useMissionsStore.getState().hydrate();
    await waitMs(80);

    expect(useMissionsStore.getState().missions[0]?.status).toBe('completed');
  });
});
