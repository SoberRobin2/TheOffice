import { create } from 'zustand';
import { DESK_BAY_LAYOUTS, type Vec3Tuple } from '../agents/navigation/office-waypoints';
import {
  getStoredBiome,
  saveStoredBiome,
  type OfficeBiomeId,
} from './biomes/biome.types';

export type SceneFocusTarget =
  | { readonly type: 'overview' }
  | { readonly type: 'boss_desk' }
  | { readonly type: 'mission_wall' }
  | { readonly type: 'coffee_lounge' }
  | { readonly type: 'agent'; readonly agentId: string; readonly slotIndex: number }
  | { readonly type: 'hire_slot'; readonly slotIndex: number };

export interface CameraPose {
  readonly position: Vec3Tuple;
  readonly lookAt: Vec3Tuple;
}

export const OVERVIEW_CAMERA_POSE: CameraPose = {
  position: [12.8, 10.2, 13.8],
  lookAt: [0, 0.8, -0.4],
};

export function getCameraPoseForTarget(target: SceneFocusTarget): CameraPose {
  switch (target.type) {
    case 'overview':
      return OVERVIEW_CAMERA_POSE;
    case 'boss_desk':
      return {
        position: [0.4, 4.6, 1.8],
        lookAt: [0, 1.0, -3.5],
      };
    case 'mission_wall':
      return {
        position: [-0.8, 3.8, 0.6],
        lookAt: [-6.4, 1.8, -0.6],
      };
    case 'coffee_lounge':
      return {
        position: [1.5, 4.2, 3.2],
        lookAt: [5.2, 1.0, -1.2],
      };
    case 'agent':
    case 'hire_slot': {
      const bay = DESK_BAY_LAYOUTS[target.slotIndex];
      if (!bay) return OVERVIEW_CAMERA_POSE;
      const [dx, , dz] = bay.deskPosition;
      return {
        position: [dx + 2.8, 4.2, dz + 4.4],
        lookAt: [dx, 1.0, dz + 0.3],
      };
    }
  }
}

interface SceneStoreState {
  activeTarget: SceneFocusTarget;
  cameraTransitionId: number;
  hoveredLabel: string | null;
  activeBiome: OfficeBiomeId;
  focusOverview: () => void;
  focusBossDesk: () => void;
  focusMissionWall: () => void;
  focusCoffeeLounge: () => void;
  focusAgent: (agentId: string, slotIndex: number) => void;
  openHireSlot: (slotIndex: number) => void;
  setHoveredLabel: (label: string | null) => void;
  setBiome: (biome: OfficeBiomeId) => void;
}

export const useSceneStore = create<SceneStoreState>((set) => ({
  activeTarget: { type: 'overview' },
  cameraTransitionId: 0,
  hoveredLabel: null,
  activeBiome: getStoredBiome(),

  focusOverview: () =>
    set((state) => ({
      activeTarget: { type: 'overview' },
      cameraTransitionId: state.cameraTransitionId + 1,
    })),

  focusBossDesk: () =>
    set((state) => ({
      activeTarget: { type: 'boss_desk' },
      cameraTransitionId: state.cameraTransitionId + 1,
    })),

  focusMissionWall: () =>
    set((state) => ({
      activeTarget: { type: 'mission_wall' },
      cameraTransitionId: state.cameraTransitionId + 1,
    })),

  focusCoffeeLounge: () =>
    set((state) => ({
      activeTarget: { type: 'coffee_lounge' },
      cameraTransitionId: state.cameraTransitionId + 1,
    })),

  focusAgent: (agentId, slotIndex) =>
    set((state) => ({
      activeTarget: { type: 'agent', agentId, slotIndex },
      cameraTransitionId: state.cameraTransitionId + 1,
    })),

  openHireSlot: (slotIndex) =>
    set((state) => ({
      activeTarget: { type: 'hire_slot', slotIndex },
      cameraTransitionId: state.cameraTransitionId + 1,
    })),

  setHoveredLabel: (label) => set({ hoveredLabel: label }),

  setBiome: (biome) => {
    saveStoredBiome(biome);
    set({ activeBiome: biome });
  },
}));
