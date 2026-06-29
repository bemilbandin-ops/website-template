import { eq } from 'drizzle-orm';

import { getDb } from '../db/client';
import { adminAuditLogs, users } from '../db/schema';

export const setUserBanned = (input: {
  adminUserId: string;
  userId: string;
  banned: boolean;
  note: string;
}) =>
  getDb().transaction(async (tx) => {
    const [user] = await tx
      .select()
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1);
    if (!user) throw new Error('User not found');
    if (user.id === input.adminUserId)
      throw new Error('You cannot ban your own account');

    await tx
      .update(users)
      .set({
        isBanned: input.banned,
        banReason: input.banned ? input.note : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, input.userId));
    await tx.insert(adminAuditLogs).values({
      adminUserId: input.adminUserId,
      action: input.banned ? 'user.ban' : 'user.unban',
      targetType: 'user',
      targetId: input.userId,
      before: { isBanned: user.isBanned, banReason: user.banReason },
      after: {
        isBanned: input.banned,
        banReason: input.banned ? input.note : null,
      },
      note: input.note,
    });
  });
