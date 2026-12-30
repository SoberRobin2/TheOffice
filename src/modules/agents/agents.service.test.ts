import { describe, expect, it } from 'vitest';
import type { AgentRecord } from '../../shared/storage/db';
import {
  applyAgentStatusTransition,
  createAgentEntity,
  findNextAvailableSlot,
  getTargetZoneForStatus,
  updateAgentEntity,
} from './agents.service';
import { AGENT_COZY_PALETTE, MAX_AGENTS } from './agents.types';

describe('agents.service', () => {
  it('asigna escritorios libres de forma deterministica hasta el tope de 6 agentes', () => {
    const team: AgentRecord[] = [];

    for (let index = 0; index < MAX_AGENTS; index++) {
      const paletteItem = AGENT_COZY_PALETTE[index]!;
      const agent = createAgentEntity(
        team,
        {
          name: `Agente ${index + 1}`,
          role: 'Especialista',
          specialty: 'Operaciones',
          accentColor: paletteItem.hex,
        },
        '2026-12-09T14:00:00.000Z',
        `agent-${index}`,
      );
      expect(agent.slotIndex).toBe(index);
      expect(agent.status).toBe('idle');
      expect(agent.currentZone).toBe('coffee_lounge');
      team.push(agent);
    }

    expect(findNextAvailableSlot(team)).toBeNull();
    expect(() =>
      createAgentEntity(team, {
        name: 'Extra',
        role: 'Analista',
        specialty: 'Datos',
        accentColor: '#D97757',
      }),
    ).toThrow(/limite maximo/i);
  });

  it('reutiliza un escritorio liberado y valida campos obligatorios fail-fast', () => {
    const a0 = createAgentEntity([], {
      name: 'Nova',
      role: 'Arquitecta',
      specialty: 'Sistemas',
      accentColor: '#D97757',
      preferredSlotIndex: 0,
    });
    const a2 = createAgentEntity([a0], {
      name: 'Orion',
      role: 'QA',
      specialty: 'Pruebas',
      accentColor: '#62855C',
      preferredSlotIndex: 2,
    });

    expect(findNextAvailableSlot([a0, a2])).toBe(1);

    expect(() =>
      createAgentEntity([a0], {
        name: 'Choque',
        role: 'Dev',
        specialty: 'Codigo',
        accentColor: '#4B7EA8',
        preferredSlotIndex: 0,
      }),
    ).toThrow(/ya esta ocupado/i);

    expect(() =>
      createAgentEntity([], {
        name: '   ',
        role: 'Dev',
        specialty: 'Codigo',
        accentColor: '#4B7EA8',
      }),
    ).toThrow(/nombre/i);

    expect(() =>
      createAgentEntity([], {
        name: 'Iris',
        role: 'Dev',
        specialty: 'Codigo',
        accentColor: 'azul',
      }),
    ).toThrow(/hexadecimal/i);
  });

  it('actualiza datos y resuelve la zona 3D correcta segun cada estado', () => {
    const agent = createAgentEntity([], {
      name: 'Nova',
      role: 'General',
      specialty: 'Todo',
      accentColor: '#D97757',
    });

    const renamed = updateAgentEntity(agent, { name: 'Nova Pro', accentColor: '#4B7EA8' });
    expect(renamed.name).toBe('Nova Pro');
    expect(renamed.accentColor).toBe('#4B7EA8');

    expect(getTargetZoneForStatus('planning')).toBe('mission_wall');
    expect(getTargetZoneForStatus('working')).toBe('agent_desk');
    expect(getTargetZoneForStatus('waiting_approval')).toBe('agent_desk');
    expect(getTargetZoneForStatus('idle')).toBe('coffee_lounge');

    const working = applyAgentStatusTransition(renamed, 'working', 'mission-9');
    expect(working.currentZone).toBe('agent_desk');
    expect(working.currentMissionId).toBe('mission-9');

    const idle = applyAgentStatusTransition(working, 'idle', null);
    expect(idle.currentZone).toBe('coffee_lounge');
    expect(idle.currentMissionId).toBeNull();
  });

  it('garantiza un unico Director de Cotizaciones y exige aseguradora para subagentes', () => {
    const director = createAgentEntity([], {
      name: 'Director',
      role: 'Director de Cotizaciones',
      specialty: 'Recepcion y delegacion',
      accentColor: '#D48A29',
      agentKind: 'quote_director',
    });
    expect(director.agentKind).toBe('quote_director');
    expect(director.insurerCode).toBeNull();

    expect(() =>
      createAgentEntity([director], {
        name: 'Otro Director',
        role: 'Director de Cotizaciones',
        specialty: 'Duplicado',
        accentColor: '#D48A29',
        agentKind: 'quote_director',
      }),
    ).toThrow(/Ya existe un Director/i);

    expect(() =>
      createAgentEntity([director], {
        name: 'Cotizador sin marca',
        role: 'Especialista',
        specialty: 'Autos',
        accentColor: '#3B62B8',
        agentKind: 'insurer_specialist',
      }),
    ).toThrow(/aseguradora/i);

    const axa = createAgentEntity([director], {
      name: 'AXA Bot',
      role: 'Cotizador AXA',
      specialty: 'Autos AXA',
      accentColor: '#3B62B8',
      agentKind: 'insurer_specialist',
      insurerCode: 'axa',
    });
    expect(axa.agentKind).toBe('insurer_specialist');
    expect(axa.insurerCode).toBe('axa');
  });
});
