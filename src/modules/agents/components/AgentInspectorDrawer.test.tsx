import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MissionRecord } from '../../../shared/storage/db';
import { useMissionsStore } from '../../missions/missions.store';
import { createAgentEntity } from '../agents.service';
import { AgentInspectorDrawer } from './AgentInspectorDrawer';

describe('AgentInspectorDrawer', () => {
  beforeEach(() => {
    useMissionsStore.setState({ missions: [], logs: [], hydrated: true });
  });

  afterEach(() => {
    cleanup();
  });

  it('no muestra una mision ya completada como Mision actual cuando el agente esta libre', () => {
    const nova = createAgentEntity([], {
      name: 'Nova',
      role: 'Arquitecta',
      specialty: 'Sistemas',
      accentColor: '#D97757',
    });

    const pastCompleted: MissionRecord = {
      id: 'mission-done',
      title: 'Reporte historico Q4',
      objective: 'Entregado ayer',
      assignedAgentId: nova.id,
      status: 'completed',
      requiresApproval: false,
      steps: [{ id: 's1', label: 'Paso 1', completed: true }],
      currentStepIndex: 1,
      deliverableSummary: 'Listo',
      approvalFeedback: null,
      createdAt: '2026-12-09T10:00:00.000Z',
      updatedAt: '2026-12-09T10:05:00.000Z',
    };

    useMissionsStore.setState({ missions: [pastCompleted], logs: [], hydrated: true });

    render(
      <AgentInspectorDrawer
        agent={nova}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onAssignMission={vi.fn()}
      />,
    );

    expect(screen.getByText(/Sin mision activa/i)).toBeTruthy();
    expect(screen.getByText(/Ultima entrega:/i)).toBeTruthy();
    expect(screen.getByText(/Reporte historico Q4/i)).toBeTruthy();
  });
});
