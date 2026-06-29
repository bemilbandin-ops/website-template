export type AuthUser = {
  id: string;
  email: string;
  username: string | null;
  displayName: string | null;
  country: string | null;
  payoutEmail: string | null;
  isAdmin: boolean;
  isBanned: boolean;
};
