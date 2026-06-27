import assert from 'node:assert/strict';
import test from 'node:test';
import { validateContact } from './contactValidation.ts';

test('requires a name, valid email, and message', () => {
  assert.deepEqual(validateContact({ name: '', email: 'bad', message: '' }), {
    name: 'Enter your name.',
    email: 'Enter a valid email address.',
    message: 'Enter a message.',
  });

  assert.deepEqual(
    validateContact({
      name: 'Ada',
      email: 'ada@example.com',
      message: 'Hello',
    }),
    {},
  );
});
