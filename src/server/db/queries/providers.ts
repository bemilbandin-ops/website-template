import { desc, eq } from 'drizzle-orm';

import { getDb } from '../client';
import { offerwallLaunches, providerEvents, users } from '../schema';

export const logOfferwallLaunch = (input: {
  userId: string;
  provider: 'bitlabs' | 'adgem';
  surface: 'offers' | 'surveys';
  request: Request;
  country?: string | null;
}) =>
  getDb()
    .insert(offerwallLaunches)
    .values({
      userId: input.userId,
      provider: input.provider,
      surface: input.surface,
      ipAddress: input.request.headers
        .get('x-forwarded-for')
        ?.split(',')[0]
        ?.trim(),
      userAgent: input.request.headers.get('user-agent'),
      country: input.country,
    });

export const getProviderEvents = (limit = 100) =>
  getDb()
    .select({
      id: providerEvents.id,
      provider: providerEvents.provider,
      providerTxId: providerEvents.providerTxId,
      eventType: providerEvents.eventType,
      status: providerEvents.status,
      signatureValid: providerEvents.signatureValid,
      ipAllowed: providerEvents.ipAllowed,
      processingError: providerEvents.processingError,
      rawUrl: providerEvents.rawUrl,
      rawPayload: providerEvents.rawPayload,
      createdAt: providerEvents.createdAt,
      userEmail: users.email,
    })
    .from(providerEvents)
    .leftJoin(users, eq(providerEvents.userId, users.id))
    .orderBy(desc(providerEvents.createdAt))
    .limit(limit);
