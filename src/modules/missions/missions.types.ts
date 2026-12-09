export interface CreateMissionInput {
  title: string;
  objective: string;
  assignedAgentId: string;
  requiresApproval: boolean;
  stepLabels: readonly string[];
}

export interface MissionStepResult {
  readonly completedStepLabel: string;
  readonly isFinished: boolean;
  readonly requiresApprovalNow: boolean;
}
