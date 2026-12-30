import { useEffect, useMemo, useState } from 'react';
import { useAgentsStore } from '../modules/agents/agents.store';
import { AgentInspectorDrawer } from '../modules/agents/components/AgentInspectorDrawer';
import { HireAgentModal } from '../modules/agents/components/HireAgentModal';
import { computeTeamOverview } from '../modules/boss-desk/boss-desk.service';
import { useBossDeskStore } from '../modules/boss-desk/boss-desk.store';
import { BossDeskDrawer } from '../modules/boss-desk/components/BossDeskDrawer';
import { useBridgeStore } from '../modules/bridge/bridge.store';
import { BackupModal } from '../modules/hud/components/BackupModal';
import { QuickNavDock } from '../modules/hud/components/QuickNavDock';
import { SceneSettingsModal } from '../modules/hud/components/SceneSettingsModal';
import { TopCommandBar } from '../modules/hud/components/TopCommandBar';
import { MissionBoardDrawer } from '../modules/missions/components/MissionBoardDrawer';
import { useMissionsStore } from '../modules/missions/missions.store';
import { OfficeCanvas3D } from '../modules/office-scene/components/OfficeCanvas3D';
import { useSceneStore } from '../modules/office-scene/scene.store';
import { QuoteDirectorDrawer } from '../modules/quotes/components/QuoteDirectorDrawer';
import { useQuotesStore } from '../modules/quotes/quotes.store';
import type { AgentRecord } from '../shared/storage/db';
import { useColorScheme } from '../shared/theme/useColorScheme';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function App() {
  const { preference, resolved, toggle, setPreference } = useColorScheme();

  const hydrateAgents = useAgentsStore((state) => state.hydrate);
  const hydrateMissions = useMissionsStore((state) => state.hydrate);
  const hydrateBossDesk = useBossDeskStore((state) => state.hydrate);
  const hydrateQuotes = useQuotesStore((state) => state.hydrate);

  const agents = useAgentsStore((state) => state.agents);
  const missions = useMissionsStore((state) => state.missions);
  const bridgeStatus = useBridgeStore((state) => state.status);
  const bridgeAxaMode = useBridgeStore((state) => state.axaMode);
  const connectBridge = useBridgeStore((state) => state.connect);
  const disconnectBridge = useBridgeStore((state) => state.disconnect);

  const activeTarget = useSceneStore((state) => state.activeTarget);
  const activeBiome = useSceneStore((state) => state.activeBiome);
  const setBiome = useSceneStore((state) => state.setBiome);
  const hoveredLabel = useSceneStore((state) => state.hoveredLabel);
  const focusOverview = useSceneStore((state) => state.focusOverview);
  const focusBossDesk = useSceneStore((state) => state.focusBossDesk);
  const focusMissionWall = useSceneStore((state) => state.focusMissionWall);
  const focusCoffeeLounge = useSceneStore((state) => state.focusCoffeeLounge);
  const focusAgent = useSceneStore((state) => state.focusAgent);
  const openHireSlot = useSceneStore((state) => state.openHireSlot);

  const [hireModalOpen, setHireModalOpen] = useState(false);
  const [hirePreferredSlot, setHirePreferredSlot] = useState<number | undefined>(undefined);
  const [editingAgent, setEditingAgent] = useState<AgentRecord | null>(null);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [missionPreselectedAgentId, setMissionPreselectedAgentId] = useState<string | null>(null);

  useEffect(() => {
    const boot = async () => {
      await hydrateAgents();
      await Promise.all([hydrateMissions(), hydrateBossDesk(), hydrateQuotes()]);
    };
    void boot();
    connectBridge();
    return () => {
      disconnectBridge();
    };
  }, [hydrateAgents, hydrateMissions, hydrateBossDesk, hydrateQuotes, connectBridge, disconnectBridge]);

  // Cierra el drawer de cotizaciones cuando el Jefe enfoca otra estacion o agente
  useEffect(() => {
    if (activeTarget.type !== 'overview') {
      setQuoteDrawerOpen(false);
    }
  }, [activeTarget]);

  // Abre el modal de contratacion cuando se hace clic en un puesto libre 3D
  useEffect(() => {
    if (activeTarget.type === 'hire_slot') {
      setEditingAgent(null);
      setHirePreferredSlot(activeTarget.slotIndex);
      setHireModalOpen(true);
    }
  }, [activeTarget]);

  // Atajos de teclado globales (H, M, C, 1-6, Esc)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (hireModalOpen || backupModalOpen || settingsModalOpen || isTypingElement(event.target)) {
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const key = event.key.toLowerCase();
      if (key === 'escape') {
        setQuoteDrawerOpen(false);
        focusOverview();
      } else if (key === 'q') {
        focusOverview();
        setQuoteDrawerOpen((prev) => !prev);
      } else if (key === 'h') {
        focusBossDesk();
      } else if (key === 'm') {
        setMissionPreselectedAgentId(null);
        focusMissionWall();
      } else if (key === 'c') {
        focusCoffeeLounge();
      } else if (key === 's') {
        setSettingsModalOpen(true);
      } else if (key >= '1' && key <= '6') {
        const slotIndex = Number(key) - 1;
        const occupant = agents.find((agent) => agent.slotIndex === slotIndex);
        if (occupant) {
          focusAgent(occupant.id, slotIndex);
        } else {
          openHireSlot(slotIndex);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    agents,
    hireModalOpen,
    backupModalOpen,
    settingsModalOpen,
    focusOverview,
    focusBossDesk,
    focusMissionWall,
    focusCoffeeLounge,
    focusAgent,
    openHireSlot,
  ]);

  const overview = useMemo(() => computeTeamOverview(agents, missions), [agents, missions]);

  const inspectedAgent = useMemo(() => {
    if (activeTarget.type !== 'agent') return null;
    return agents.find((agent) => agent.id === activeTarget.agentId) ?? null;
  }, [activeTarget, agents]);

  const openFreshHireModal = (slotIndex?: number) => {
    setEditingAgent(null);
    setHirePreferredSlot(slotIndex);
    setHireModalOpen(true);
  };

  const closeHireModal = () => {
    setHireModalOpen(false);
    setEditingAgent(null);
    setHirePreferredSlot(undefined);
    if (activeTarget.type === 'hire_slot') {
      focusOverview();
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--color-bg)] text-[var(--color-ink)]">
      <WebGLErrorBoundary>
        <OfficeCanvas3D resolvedScheme={resolved} />
      </WebGLErrorBoundary>

      <TopCommandBar
        overview={overview}
        resolvedScheme={resolved}
        activeBiome={activeBiome}
        bridgeStatus={bridgeStatus}
        bridgeAxaMode={bridgeAxaMode}
        isFocused={activeTarget.type !== 'overview' || quoteDrawerOpen}
        onToggleTheme={toggle}
        onReconnectBridge={connectBridge}
        onFocusOverview={() => {
          setQuoteDrawerOpen(false);
          focusOverview();
        }}
        onFocusBossDesk={() => {
          setQuoteDrawerOpen(false);
          focusBossDesk();
        }}
        onOpenQuoteDrawer={() => {
          focusOverview();
          setQuoteDrawerOpen((prev) => !prev);
        }}
        onOpenHireModal={() => openFreshHireModal()}
        onOpenBackupModal={() => setBackupModalOpen(true)}
        onOpenSettingsModal={() => setSettingsModalOpen(true)}
      />

      {/* Drawers laterales no-modales: mantienen la escena 3D viva e interactiva */}
      {quoteDrawerOpen && (
        <QuoteDirectorDrawer
          onClose={() => setQuoteDrawerOpen(false)}
          onFocusAgent={(agentId, slotIndex) => {
            setQuoteDrawerOpen(false);
            focusAgent(agentId, slotIndex);
          }}
        />
      )}

      {!quoteDrawerOpen && activeTarget.type === 'boss_desk' && (
        <BossDeskDrawer
          onClose={focusOverview}
          onOpenMissionBoard={() => {
            setMissionPreselectedAgentId(null);
            focusMissionWall();
          }}
          onOpenHireModal={() => openFreshHireModal()}
        />
      )}

      {!quoteDrawerOpen && activeTarget.type === 'mission_wall' && (
        <MissionBoardDrawer
          preselectedAgentId={missionPreselectedAgentId}
          onClose={focusOverview}
          onFocusAgent={focusAgent}
        />
      )}

      {!quoteDrawerOpen && inspectedAgent && (
        <AgentInspectorDrawer
          agent={inspectedAgent}
          onClose={focusOverview}
          onEdit={(agent) => {
            setEditingAgent(agent);
            setHirePreferredSlot(agent.slotIndex);
            setHireModalOpen(true);
          }}
          onAssignMission={(agentId) => {
            setMissionPreselectedAgentId(agentId);
            focusMissionWall();
          }}
        />
      )}

      {/* Indicador discreto de hover sobre objetos 3D */}
      {hoveredLabel && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2">
          <div className="cozy-panel px-4 py-1.5 text-xs font-medium text-[var(--color-ink)]">
            {hoveredLabel}
          </div>
        </div>
      )}

      <QuickNavDock
        agents={agents}
        activeTarget={activeTarget}
        onFocusBossDesk={focusBossDesk}
        onFocusMissionWall={() => {
          setMissionPreselectedAgentId(null);
          focusMissionWall();
        }}
        onFocusCoffeeLounge={focusCoffeeLounge}
        onFocusAgent={focusAgent}
        onOpenHireSlot={openHireSlot}
      />

      <HireAgentModal
        open={hireModalOpen}
        preferredSlotIndex={hirePreferredSlot}
        editingAgent={editingAgent}
        onClose={closeHireModal}
        onSaved={(saved) => focusAgent(saved.id, saved.slotIndex)}
      />

      <BackupModal open={backupModalOpen} onClose={() => setBackupModalOpen(false)} />

      <SceneSettingsModal
        open={settingsModalOpen}
        activeBiome={activeBiome}
        colorPreference={preference}
        resolvedScheme={resolved}
        onSelectBiome={setBiome}
        onSelectColorPreference={setPreference}
        onClose={() => setSettingsModalOpen(false)}
      />
    </div>
  );
}
