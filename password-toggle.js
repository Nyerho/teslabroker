document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-bs-toggle="password"]').forEach((input) => {
    const group = input.closest('.input-group');
    const button = group?.querySelector('button[title*="password"], button[aria-label*="password"]');
    if (!button || button.dataset.passwordToggleReady === 'true') return;
    button.dataset.passwordToggleReady = 'true';
    button.setAttribute('aria-label', 'Show password');
    button.addEventListener('click', (event) => {
      event.preventDefault();
      const visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      button.setAttribute('aria-label', visible ? 'Show password' : 'Hide password');
      button.title = visible ? 'Show password' : 'Hide password';
      const icon = button.querySelector('i');
      if (icon) {
        icon.classList.toggle('fa-eye', visible);
        icon.classList.toggle('fa-eye-slash', !visible);
      }
      input.focus();
    });
  });
});
