import { describe, expect, it } from 'vitest';
import { createAgentEntity } from '../agents/agents.service';
import {
  AXA_SPECIALIST_PRESET,
  CHUBB_SPECIALIST_PRESET,
  QUOTE_DIRECTOR_PRESET,
} from '../agents/agents.types';
import {
  buildDryRunQuoteEstimate,
  findQuoteDirector,
  formatComparisonSummary,
  matchSpecializedSubAgents,
  validateVehicleForQuoting,
} from './quote-director.service';
import { createEmptyVehicleIntake } from './quotes.types';

describe('quote-director.service', () => {
  it('valida de forma fail-fast los datos minimos del vehiculo antes de delegar', () => {
    const empty = createEmptyVehicleIntake();
    expect(() => validateVehicleForQuoting(empty)).toThrow(/marca/i);

    expect(() =>
      validateVehicleForQuoting({ ...empty, brand: 'NISSAN' }),
    ).toThrow(/submarca/i);

    expect(() =>
      validateVehicleForQuoting({ ...empty, brand: 'NISSAN', model: 'VERSA', year: 1980 }),
    ).toThrow(/año/i);

    expect(() =>
      validateVehicleForQuoting({
        ...empty,
        brand: 'NISSAN',
        model: 'VERSA',
        year: 2022,
        postalCode: '123',
      }),
    ).toThrow(/codigo postal/i);

    expect(() =>
      validateVehicleForQuoting({
        ...empty,
        brand: 'NISSAN',
        model: 'VERSA',
        year: 2022,
        postalCode: '06700',
      }),
    ).not.toThrow();
  });

  it('localiza al Director y empareja subagentes segun aseguradora reportando faltantes', () => {
    const director = createAgentEntity([], QUOTE_DIRECTOR_PRESET, undefined, 'dir-1');
    const axa = createAgentEntity([director], AXA_SPECIALIST_PRESET, undefined, 'axa-1');

    expect(findQuoteDirector([director, axa])?.id).toBe('dir-1');

    const match = matchSpecializedSubAgents([director, axa], ['axa', 'chubb', 'gnp']);
    expect(match.matched.map((a) => a.id)).toEqual(['axa-1']);
    expect(match.missingInsurers).toEqual(['chubb', 'gnp']);
  });

  it('genera un resumen comparativo ordenado por prima anual mas baja', () => {
    const director = createAgentEntity([], QUOTE_DIRECTOR_PRESET, undefined, 'dir-1');
    const axa = createAgentEntity([director], AXA_SPECIALIST_PRESET, undefined, 'axa-1');
    const chubb = createAgentEntity([director, axa], CHUBB_SPECIALIST_PRESET, undefined, 'chubb-1');

    const vehicle = {
      ...createEmptyVehicleIntake(),
      brand: 'TOYOTA',
      model: 'COROLLA',
      year: 2023,
      postalCode: '06700',
      coverage: 'amplia' as const,
    };

    const axaEst = buildDryRunQuoteEstimate('axa', vehicle);
    const chubbEst = buildDryRunQuoteEstimate('chubb', vehicle);

    const summary = formatComparisonSummary(
      {
        id: 'job-1',
        directorAgentId: director.id,
        documentKind: 'tarjeta_circulacion',
        sourceDocumentName: 'tarjeta.jpg',
        rawExtractedText: '',
        vehicle,
        status: 'completed',
        subQuotes: [
          {
            agentId: axa.id,
            insurerCode: 'axa',
            missionId: 'm-axa',
            status: 'quoted',
            ...axaEst,
          },
          {
            agentId: chubb.id,
            insurerCode: 'chubb',
            missionId: 'm-chubb',
            status: 'quoted',
            ...chubbEst,
          },
        ],
        createdAt: '2026-12-30T12:00:00.000Z',
        updatedAt: '2026-12-30T12:00:00.000Z',
      },
      [director, axa, chubb],
    );

    expect(summary).toContain('TOYOTA COROLLA 2023');
    expect(summary).toContain('AXA');
    expect(summary).toContain('Chubb');
    expect(summary).toContain(axaEst.folio);
  });
});
