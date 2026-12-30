import { create } from 'zustand';
import { agentEventBus } from '../agent-protocol/event-bus.service';
import type { InsurerCode } from '../agents/agents.types';
import { useQuotesStore } from '../quotes/quotes.store';
import type { VehicleIntakeData } from '../quotes/quotes.types';
import { BridgeWebSocketClient } from './bridge-client.service';
import type { BridgeConnectionStatus } from './bridge.types';

interface BridgeStoreState {
  status: BridgeConnectionStatus;
  workers: readonly InsurerCode[];
  axaMode: 'dry-run' | 'live' | null;
  axaConfigured: boolean;
  lastError: string | null;
  connect: () => void;
  disconnect: () => void;
  sendStartQuote: (params: {
    jobId: string;
    missionId: string;
    agentId: string;
    insurerCode: 'axa';
    vehicle: VehicleIntakeData;
    mode?: 'dry-run' | 'live';
  }) => boolean;
  sendResumeHumanGate: (
    missionId: string,
    decision: 'approved' | 'rejected',
    feedback?: string,
  ) => boolean;
  sendCancelQuote: (missionId: string) => boolean;
}

let sharedClient: BridgeWebSocketClient | null = null;

function ensureClient(): BridgeWebSocketClient {
  if (sharedClient) return sharedClient;

  sharedClient = new BridgeWebSocketClient({
    onStatusChange: (status) => {
      useBridgeStore.setState({ status });
      if (status === 'disconnected') {
        useBridgeStore.setState({ workers: [], axaMode: null, axaConfigured: false });
      }
    },
    onHello: (hello) => {
      useBridgeStore.setState({
        workers: hello.workers,
        axaMode: hello.axaMode,
        axaConfigured: hello.axaConfigured,
        lastError: null,
      });
    },
    onProtocolEvent: (event) => {
      agentEventBus.publish(event);
    },
    onQuoteResult: (message) => {
      void useQuotesStore.getState().applyBridgeQuoteResult(message);
    },
    onError: (message) => {
      useBridgeStore.setState({ lastError: message });
    },
  });

  return sharedClient;
}

export const useBridgeStore = create<BridgeStoreState>(() => ({
  status: 'disconnected',
  workers: [],
  axaMode: null,
  axaConfigured: false,
  lastError: null,

  connect: () => {
    ensureClient().connect();
  },

  disconnect: () => {
    sharedClient?.disconnect();
  },

  sendStartQuote: (params) => {
    return ensureClient().send({
      type: 'quote.start',
      jobId: params.jobId,
      missionId: params.missionId,
      agentId: params.agentId,
      insurerCode: params.insurerCode,
      vehicle: params.vehicle,
      mode: params.mode,
    });
  },

  sendResumeHumanGate: (missionId, decision, feedback) => {
    return ensureClient().send({
      type: 'quote.resume_human_gate',
      missionId,
      decision,
      feedback,
    });
  },

  sendCancelQuote: (missionId) => {
    return ensureClient().send({
      type: 'quote.cancel',
      missionId,
    });
  },
}));
