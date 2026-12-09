import { describe, expect, it } from 'vitest';
import {
  OVERVIEW_CAMERA_POSE,
  getCameraPoseForTarget,
  useSceneStore,
} from './scene.store';

describe('scene.store', () => {
  it('calcula poses de camara validas para cada zona y escritorio', () => {
    expect(getCameraPoseForTarget({ type: 'overview' })).toEqual(OVERVIEW_CAMERA_POSE);

    const bossPose = getCameraPoseForTarget({ type: 'boss_desk' });
    expect(bossPose.lookAt[2]).toBeLessThan(0);

    const wallPose = getCameraPoseForTarget({ type: 'mission_wall' });
    expect(wallPose.lookAt[0]).toBeLessThan(-5);

    const coffeePose = getCameraPoseForTarget({ type: 'coffee_lounge' });
    expect(coffeePose.lookAt[0]).toBeGreaterThan(4);

    const agentPose = getCameraPoseForTarget({ type: 'agent', agentId: 'a1', slotIndex: 3 });
    expect(agentPose.position[1]).toBeGreaterThan(3);

    // Fallback seguro si un slot estuviera fuera de rango
    expect(
      getCameraPoseForTarget({ type: 'hire_slot', slotIndex: 99 }),
    ).toEqual(OVERVIEW_CAMERA_POSE);
  });

  it('incrementa cameraTransitionId al cambiar foco y actualiza hoveredLabel', () => {
    useSceneStore.getState().focusOverview();
    const initialId = useSceneStore.getState().cameraTransitionId;

    useSceneStore.getState().focusBossDesk();
    expect(useSceneStore.getState().activeTarget.type).toBe('boss_desk');
    expect(useSceneStore.getState().cameraTransitionId).toBe(initialId + 1);

    useSceneStore.getState().setHoveredLabel('Escritorio del Jefe');
    expect(useSceneStore.getState().hoveredLabel).toBe('Escritorio del Jefe');
  });
});
