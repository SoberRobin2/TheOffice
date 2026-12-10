import { Canvas } from '@react-three/fiber';
import { useMemo, useState } from 'react';
import type { ResolvedColorScheme } from '../../../shared/theme/color-scheme.service';
import { useAgentsStore } from '../../agents/agents.store';
import { DESK_BAY_LAYOUTS } from '../../agents/navigation/office-waypoints';
import { useMissionsStore } from '../../missions/missions.store';
import { LeonidaCauseway3D } from '../biomes/LeonidaCauseway3D';
import { LeonidaKeysIsland3D } from '../biomes/LeonidaKeysIsland3D';
import { CameraRig } from '../camera/CameraRig';
import { SkyAtmosphere3D } from '../effects/SkyAtmosphere3D';
import { CozyLightingRig } from '../lighting/CozyLightingRig';
import { getCozyLightingPreset } from '../lighting/day-night.service';
import { OVERVIEW_CAMERA_POSE, useSceneStore } from '../scene.store';
import { AgentCharacter3D } from './AgentCharacter3D';
import { AgentDeskBay3D } from './AgentDeskBay3D';
import { BossDesk3D } from './BossDesk3D';
import { BoutiqueOfficeRoom } from './BoutiqueOfficeRoom';
import { CoffeeLounge3D } from './CoffeeLounge3D';
import { ExteriorWorld3D } from './ExteriorWorld3D';
import { MissionWall3D } from './MissionWall3D';
import { OfficeLifeProps3D } from './OfficeLifeProps3D';

interface OfficeCanvas3DProps {
  resolvedScheme: ResolvedColorScheme;
}

export function OfficeCanvas3D({ resolvedScheme }: OfficeCanvas3DProps) {
  const [contextLost, setContextLost] = useState(false);

  const agents = useAgentsStore((state) => state.agents);
  const missions = useMissionsStore((state) => state.missions);
  const activeBiome = useSceneStore((state) => state.activeBiome);
  const focusOverview = useSceneStore((state) => state.focusOverview);

  const preset = getCozyLightingPreset(resolvedScheme, undefined, activeBiome);

  const agentsBySlot = useMemo(() => {
    const map = new Map<number, (typeof agents)[number]>();
    for (const agent of agents) {
      map.set(agent.slotIndex, agent);
    }
    return map;
  }, [agents]);

  const pendingApprovalsCount = useMemo(
    () => missions.filter((mission) => mission.status === 'waiting_approval').length,
    [missions],
  );

  const idleAgentsCount = useMemo(
    () => agents.filter((agent) => agent.status === 'idle').length,
    [agents],
  );

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <section className="cozy-panel max-w-md p-6 text-center" role="alert">
          <h2 className="text-lg font-semibold">Contexto 3D pausado por el navegador</h2>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
            El controlador grafico libero la memoria WebGL temporalmente.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="mt-4 cursor-pointer rounded-xl bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-[var(--color-accent-ink)]"
          >
            Restaurar vista 3D
          </button>
        </section>
      </div>
    );
  }

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{
        position: [
          OVERVIEW_CAMERA_POSE.position[0],
          OVERVIEW_CAMERA_POSE.position[1],
          OVERVIEW_CAMERA_POSE.position[2],
        ],
        fov: 36,
        near: 0.1,
        far: 100,
      }}
      onPointerMissed={() => focusOverview()}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            setContextLost(true);
          },
          false,
        );
      }}
      className="h-full w-full"
    >
      <CozyLightingRig resolvedScheme={resolvedScheme} biome={activeBiome} />
      <CameraRig />

      <SkyAtmosphere3D preset={preset} biome={activeBiome} />
      {activeBiome === 'leonida_keys' ? (
        <>
          <LeonidaKeysIsland3D preset={preset} />
          <LeonidaCauseway3D preset={preset} />
        </>
      ) : (
        <ExteriorWorld3D preset={preset} />
      )}
      <BoutiqueOfficeRoom resolvedScheme={resolvedScheme} biome={activeBiome} />
      <OfficeLifeProps3D preset={preset} />
      <BossDesk3D pendingApprovalsCount={pendingApprovalsCount} isNight={preset.isNight} />
      <MissionWall3D missions={missions} />
      <CoffeeLounge3D idleAgentsCount={idleAgentsCount} />

      {DESK_BAY_LAYOUTS.map((bay) => (
        <AgentDeskBay3D
          key={bay.slotIndex}
          bay={bay}
          agent={agentsBySlot.get(bay.slotIndex) ?? null}
          isNight={preset.isNight}
        />
      ))}

      {agents.map((agent) => (
        <AgentCharacter3D key={agent.id} agent={agent} />
      ))}
    </Canvas>
  );
}
