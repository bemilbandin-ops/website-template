const pointsPerUsd = Number(
  import.meta.env?.REWARD_POINTS_PER_USD ??
    process.env.REWARD_POINTS_PER_USD ??
    1000,
);
const minimumCashoutUsd = Number(
  import.meta.env?.REWARD_MIN_CASHOUT_USD ??
    process.env.REWARD_MIN_CASHOUT_USD ??
    5,
);
const pendingHoldDays = Number(
  import.meta.env?.REWARD_PENDING_HOLD_DAYS ??
    process.env.REWARD_PENDING_HOLD_DAYS ??
    1,
);

export const rewardsConfig = {
  pointsPerUsd,
  minimumCashoutUsd,
  minimumCashoutPoints: pointsPerUsd * minimumCashoutUsd,
  pendingHoldDays,
  statuses: {
    pending: 'pending',
    confirmed: 'confirmed',
    rejected: 'rejected',
    chargeback: 'chargeback',
    manualReview: 'manual_review',
  },
} as const;
