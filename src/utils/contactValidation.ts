export interface ContactValues {
  name: string;
  email: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactValues, string>>;

export const validateContact = ({
  name,
  email,
  message,
}: ContactValues): ContactErrors => {
  const errors: ContactErrors = {};

  if (!name.trim()) errors.name = 'Enter your name.';
  if (!/^\S+@\S+\.\S+$/.test(email.trim()))
    errors.email = 'Enter a valid email address.';
  if (!message.trim()) errors.message = 'Enter a message.';

  return errors;
};
