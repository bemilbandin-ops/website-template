export type RewardProvider = 'bitlabs' | 'adgem';
export type OfferwallSurface = 'offers' | 'surveys';

export type NormalizedProviderEvent = {
  provider: RewardProvider;
  providerEventId: string | null;
  providerTxId: string;
  userId: string;
  eventType: 'offer' | 'survey' | 'chargeback' | 'ban' | 'unknown';
  status: 'pending' | 'confirmed' | 'rejected' | 'chargeback' | 'manual_review';
  points: number;
  payoutUsd: string | null;
  offerId: string | null;
  offerName: string | null;
  taskId: string | null;
  taskName: string | null;
  rawPayload: Record<string, string>;
};

export type ProviderCallbackVerification = {
  signatureValid: boolean;
  ipAllowed: boolean;
  rejectionReason?: string;
};

export interface ProviderAdapter {
  provider: RewardProvider;
  isConfigured(): boolean;
  buildOfferwallUrl(input: {
    userId: string;
    surface: OfferwallSurface;
  }): string;
  verifyCallback(request: Request): Promise<ProviderCallbackVerification>;
  normalizeCallback(request: Request): Promise<NormalizedProviderEvent>;
}
