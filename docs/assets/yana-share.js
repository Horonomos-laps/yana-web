// Footer share button: native share sheet when available, otherwise copy the page URL.
document.querySelectorAll('[data-sk-share]').forEach((button) => {
  button.addEventListener('click', async () => {
    const data = { title: document.title, url: location.href };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(data.url);
      button.classList.add('sk-done');
      setTimeout(() => button.classList.remove('sk-done'), 1500);
    } catch (error) {
      if (error.name !== 'AbortError') console.warn('Share failed', error);
    }
  });
});
