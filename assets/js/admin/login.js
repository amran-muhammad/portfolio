import { client, explain, isAdmin, isConfigured, NOT_CONFIGURED } from './core.js';

const form = document.getElementById('loginForm');
const error = document.getElementById('loginError');
const button = form.querySelector('button');

if (!isConfigured) {
  error.textContent = NOT_CONFIGURED;
  button.disabled = true;
} else {
  const { data } = await client.auth.getSession();
  if (data.session && await isAdmin().catch(() => false)) location.replace('index.html');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  error.textContent = '';
  button.disabled = true;
  button.textContent = 'Logging in...';
  try {
    const result = await client.auth.signInWithPassword({ email: form.email.value.trim(), password: form.password.value });
    if (result.error) throw new Error(result.error.code === 'invalid_credentials' ? 'The email or password is not correct.' : explain(result.error));
    if (!await isAdmin()) {
      await client.auth.signOut();
      throw new Error('This account is not an admin.');
    }
    location.replace('index.html');
  } catch (problem) {
    error.textContent = explain(problem);
    form.password.value = '';
    button.disabled = false;
    button.textContent = 'Log in';
  }
});
