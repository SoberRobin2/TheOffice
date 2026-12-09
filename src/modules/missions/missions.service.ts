import type { MissionRecord, MissionStepRecord } from '../../shared/storage/db';
import type { CreateMissionInput } from './missions.types';

export function createMissionEntity(
  input: CreateMissionInput,
  nowIso: string = new Date().toISOString(),
  id: string = crypto.randomUUID(),
): MissionRecord {
  const title = input.title.trim();
  if (!title) {
    throw new Error('El titulo de la mision es obligatorio.');
  }

  const assignedAgentId = input.assignedAgentId.trim();
  if (!assignedAgentId) {
    throw new Error('Debes asignar la mision a un agente.');
  }

  const cleanedSteps: MissionStepRecord[] = input.stepLabels
    .map((label) => label.trim())
    .filter((label) => label.length > 0)
    .map((label, index) => ({
      id: `${id}-step-${index + 1}`,
      label,
      completed: false,
    }));

  if (cleanedSteps.length === 0) {
    throw new Error('La mision debe incluir al menos un paso ejecutable.');
  }

  return {
    id,
    title,
    objective: input.objective.trim() || title,
    assignedAgentId,
    status: 'queued',
    requiresApproval: input.requiresApproval,
    steps: cleanedSteps,
    currentStepIndex: 0,
    deliverableSummary: '',
    approvalFeedback: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function startMissionPlanning(
  mission: MissionRecord,
  nowIso: string = new Date().toISOString(),
): MissionRecord {
  if (mission.status !== 'queued' && mission.status !== 'error') {
    throw new Error(
      `No se puede iniciar planeacion desde el estado "${mission.status}".`,
    );
  }
  return {
    ...mission,
    status: 'planning',
    approvalFeedback: null,
    updatedAt: nowIso,
  };
}

export function startMissionExecution(
  mission: MissionRecord,
  nowIso: string = new Date().toISOString(),
): MissionRecord {
  if (mission.status !== 'planning' && mission.status !== 'error') {
    throw new Error(
      `No se puede iniciar ejecucion desde el estado "${mission.status}".`,
    );
  }
  return {
    ...mission,
    status: 'in_progress',
    updatedAt: nowIso,
  };
}

export function advanceMissionStep(
  mission: MissionRecord,
  nowIso: string = new Date().toISOString(),
): { updated: MissionRecord; completedStepLabel: string } {
  if (mission.status !== 'in_progress') {
    throw new Error(`Solo se pueden avanzar pasos en estado "in_progress" (actual: ${mission.status}).`);
  }

  const targetStep = mission.steps[mission.currentStepIndex];
  if (!targetStep) {
    throw new Error('La mision ya no tiene pasos pendientes por ejecutar.');
  }

  const nextSteps = mission.steps.map((step, index) =>
    index === mission.currentStepIndex ? { ...step, completed: true } : step,
  );
  const nextIndex = mission.currentStepIndex + 1;
  const allDone = nextIndex >= nextSteps.length;

  const nextStatus = !allDone
    ? 'in_progress'
    : mission.requiresApproval
      ? 'waiting_approval'
      : 'completed';

  const deliverableSummary = allDone
    ? `Entrega completada (${nextSteps.length} pasos): ${mission.title}`
    : mission.deliverableSummary;

  return {
    completedStepLabel: targetStep.label,
    updated: {
      ...mission,
      steps: nextSteps,
      currentStepIndex: nextIndex,
      status: nextStatus,
      deliverableSummary,
      updatedAt: nowIso,
    },
  };
}

export function resolveMissionApproval(
  mission: MissionRecord,
  decision: 'approved' | 'rejected',
  feedback: string | null = null,
  nowIso: string = new Date().toISOString(),
): MissionRecord {
  if (mission.status !== 'waiting_approval') {
    throw new Error(
      `Solo se pueden aprobar o rechazar misiones en espera de aprobacion (actual: ${mission.status}).`,
    );
  }

  if (decision === 'approved') {
    return {
      ...mission,
      status: 'completed',
      approvalFeedback: feedback?.trim() || null,
      updatedAt: nowIso,
    };
  }

  return {
    ...mission,
    status: 'error',
    approvalFeedback: feedback?.trim() || 'Cambios solicitados por el Jefe.',
    updatedAt: nowIso,
  };
}

export function resetMissionForRetry(
  mission: MissionRecord,
  nowIso: string = new Date().toISOString(),
): MissionRecord {
  if (mission.status !== 'error') {
    throw new Error(`Solo se pueden reintentar misiones en estado "error" (actual: ${mission.status}).`);
  }

  const firstPendingIndex = mission.steps.findIndex((step) => !step.completed);
  const restartFromZero = firstPendingIndex === -1;

  return {
    ...mission,
    status: 'planning',
    currentStepIndex: restartFromZero ? 0 : firstPendingIndex,
    steps: restartFromZero
      ? mission.steps.map((step) => ({ ...step, completed: false }))
      : mission.steps,
    approvalFeedback: null,
    updatedAt: nowIso,
  };
}
