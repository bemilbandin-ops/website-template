import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { hashPassword } from '../src/server/auth/passwords.ts';
import { getDb } from '../src/server/db/client.ts';
import { rewardAccounts, users } from '../src/server/db/schema.ts';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password || password.length < 8) {
  throw new Error(
    'ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) are required',
  );
}

const db = getDb();
const [existing] = await db
  .select()
  .from(users)
  .where(eq(users.email, email))
  .limit(1);

if (existing) {
  await db
    .update(users)
    .set({ isAdmin: true, updatedAt: new Date() })
    .where(eq(users.id, existing.id));
  console.log(`Admin access enabled for ${email}`);
} else {
  const [admin] = await db
    .insert(users)
    .values({
      email,
      passwordHash: await hashPassword(password),
      referralCode: nanoid(10),
      isAdmin: true,
    })
    .returning();
  if (!admin) throw new Error('Could not create admin');
  await db.insert(rewardAccounts).values({ userId: admin.id });
  console.log(`Admin created for ${email}`);
}
