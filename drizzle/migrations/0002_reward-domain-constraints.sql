ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_method_check" CHECK ("payout_requests"."method" in ('paypal', 'gift_card_manual'));--> statement-breakpoint
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_status_check" CHECK ("payout_requests"."status" in ('pending', 'approved', 'rejected', 'paid'));--> statement-breakpoint
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_amount_check" CHECK ("payout_requests"."amount_points" > 0 and "payout_requests"."amount_usd" > 0);--> statement-breakpoint
ALTER TABLE "provider_events" ADD CONSTRAINT "provider_events_provider_check" CHECK ("provider_events"."provider" in ('adgem', 'bitlabs'));--> statement-breakpoint
ALTER TABLE "provider_events" ADD CONSTRAINT "provider_events_event_type_check" CHECK ("provider_events"."event_type" is null or "provider_events"."event_type" in ('offer', 'survey', 'chargeback', 'ban', 'unknown'));--> statement-breakpoint
ALTER TABLE "provider_events" ADD CONSTRAINT "provider_events_status_check" CHECK ("provider_events"."status" in ('received', 'rejected', 'failed', 'processed', 'duplicate'));--> statement-breakpoint
ALTER TABLE "reward_accounts" ADD CONSTRAINT "reward_accounts_nonnegative_check" CHECK ("reward_accounts"."pending_points" >= 0 and "reward_accounts"."lifetime_points" >= 0 and "reward_accounts"."locked_points" >= 0);--> statement-breakpoint
ALTER TABLE "reward_transactions" ADD CONSTRAINT "reward_transactions_provider_check" CHECK ("reward_transactions"."provider" in ('adgem', 'bitlabs', 'internal', 'admin'));--> statement-breakpoint
ALTER TABLE "reward_transactions" ADD CONSTRAINT "reward_transactions_type_check" CHECK ("reward_transactions"."type" in ('offer', 'survey', 'bonus', 'chargeback', 'payout_lock', 'payout_release', 'adjustment'));--> statement-breakpoint
ALTER TABLE "reward_transactions" ADD CONSTRAINT "reward_transactions_status_check" CHECK ("reward_transactions"."status" in ('pending', 'confirmed', 'rejected', 'chargeback'));--> statement-breakpoint
ALTER TABLE "reward_transactions" ADD CONSTRAINT "reward_transactions_points_check" CHECK ((
        "reward_transactions"."type" in ('offer', 'survey', 'bonus', 'payout_release') and "reward_transactions"."points" > 0
      ) or (
        "reward_transactions"."type" in ('chargeback', 'payout_lock') and "reward_transactions"."points" < 0
      ) or (
        "reward_transactions"."type" = 'adjustment' and "reward_transactions"."points" <> 0
      ));--> statement-breakpoint
ALTER TABLE "user_risk_flags" ADD CONSTRAINT "user_risk_flags_flag_check" CHECK ("user_risk_flags"."flag" in ('provider_ban', 'chargeback_exceeds_balance', 'negative_balance', 'payout_manual_review'));--> statement-breakpoint
ALTER TABLE "user_risk_flags" ADD CONSTRAINT "user_risk_flags_severity_check" CHECK ("user_risk_flags"."severity" in ('low', 'medium', 'high'));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_kyc_status_check" CHECK ("users"."kyc_status" in ('not_required', 'pending', 'verified', 'rejected'));