export type CreditRewardInput = {
  userId: string;
  provider: string;
  providerTxId: string;
  providerEventId?: string;
  type: 'offer' | 'survey' | 'bonus';
  points: number;
  payoutUsd?: string;
  offerId?: string;
  offerName?: string;
  taskId?: string;
  taskName?: string;
  rawPayload?: unknown;
};

export type ChargebackInput = {
  userId: string;
  provider: string;
  providerTxId: string;
  points: number;
  rawPayload?: unknown;
};

export type LockPayoutInput = {
  userId: string;
  payoutId: string;
  points: number;
};

export type AdminAdjustmentInput = {
  userId: string;
  adminUserId: string;
  adjustmentId: string;
  points: number;
  note: string;
};
