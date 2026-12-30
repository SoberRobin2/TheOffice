import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { officeDb } from '../../../shared/storage/db';
import { useAgentsStore } from '../../agents/agents.store';
import { localMissionRunner } from '../../missions/local-runner.service';
import { useMissionsStore } from '../../missions/missions.store';
import { useQuotesStore } from '../quotes.store';
import { QuoteDirectorDrawer } from './QuoteDirectorDrawer';

describe('QuoteDirectorDrawer', () => {
  beforeEach(async () => {
    localMissionRunner.cancelAll();
    localMissionRunner.configureTimings({
      planningDelayMs: 5000,
      stepDurationMs: 5000,
      completionCooldownMs: 5000,
    });
    await Promise.all([
      officeDb.agents.clear(),
      officeDb.missions.clear(),
      officeDb.agentLogs.clear(),
      officeDb.quoteJobs.clear(),
    ]);
    useAgentsStore.setState({ agents: [], hydrated: true });
    useMissionsStore.setState({ missions: [], logs: [], hydrated: true });
    useQuotesStore.setState({ jobs: [], hydrated: true });
  });

  afterEach(() => {
    localMissionRunner.cancelAll();
    cleanup();
  });

  it('arma la celula de cotizacion, extrae datos de texto y delega a AXA y Chubb', async () => {
    render(<QuoteDirectorDrawer onClose={vi.fn()} onFocusAgent={vi.fn()} />);

    // Banner visible cuando falta Director o especialistas
    const setupBtn = screen.getByRole('button', { name: /Armar Oficina de Cotizacion/i });
    fireEvent.click(setupBtn);

    await waitFor(() => {
      expect(useAgentsStore.getState().agents.length).toBe(3);
    });

    // Extraer datos desde texto pegado
    const textArea = screen.getByLabelText(/pega texto/i);
    fireEvent.change(textArea, {
      target: {
        value: 'MARCA: NISSAN\nSUBMARCA: VERSA\nNIV: 3N1CN8AE1NL801234\nCP: 06700\nCobertura amplia',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Extraer datos de la ficha/i }));

    await waitFor(() => {
      expect((screen.getByLabelText(/^Marca$/i) as HTMLInputElement).value).toBe('NISSAN');
      expect((screen.getByLabelText(/^Submarca$/i) as HTMLInputElement).value).toBe('VERSA');
      expect((screen.getByLabelText(/^Año$/i) as HTMLInputElement).value).toBe('2022');
      expect((screen.getByLabelText(/Codigo postal/i) as HTMLInputElement).value).toBe('06700');
    });

    // Delegar a AXA y Chubb en paralelo
    fireEvent.click(screen.getByRole('button', { name: /Delegar a subagentes/i }));

    await waitFor(() => {
      expect(useQuotesStore.getState().jobs.length).toBe(1);
      expect(useQuotesStore.getState().jobs[0]?.subQuotes.length).toBe(2);
      expect(useMissionsStore.getState().missions.length).toBe(2);
    });

    expect(screen.getByText(/NISSAN VERSA 2022/i)).toBeTruthy();
  });
});
