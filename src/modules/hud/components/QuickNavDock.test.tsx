import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgentEntity } from '../../agents/agents.service';
import { QuickNavDock } from './QuickNavDock';

describe('QuickNavDock', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra agentes activos y puestos disponibles para contratar hasta 6', () => {
    const starter = createAgentEntity([], {
      name: 'Nova',
      role: 'Arquitecta',
      specialty: 'Sistemas',
      accentColor: '#D97757',
      preferredSlotIndex: 0,
    });

    const onFocusAgent = vi.fn();
    const onOpenHireSlot = vi.fn();

    render(
      <QuickNavDock
        agents={[starter]}
        activeTarget={{ type: 'overview' }}
        onFocusBossDesk={vi.fn()}
        onFocusMissionWall={vi.fn()}
        onFocusCoffeeLounge={vi.fn()}
        onFocusAgent={onFocusAgent}
        onOpenHireSlot={onOpenHireSlot}
      />,
    );

    const novaBtn = screen.getByRole('button', { name: /Inspeccionar a Nova/i });
    fireEvent.click(novaBtn);
    expect(onFocusAgent).toHaveBeenCalledWith(starter.id, 0);

    const slot2Btn = screen.getByRole('button', {
      name: /Contratar agente en escritorio 2/i,
    });
    fireEvent.click(slot2Btn);
    expect(onOpenHireSlot).toHaveBeenCalledWith(1);
  });
});
