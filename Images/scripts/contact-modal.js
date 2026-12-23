(() => {
  const WHATSAPP_NUMBER = '5581985108480';

  const modal = document.getElementById('contact-modal');
  const form = document.getElementById('contact-whatsapp-form');
  const nameInput = document.getElementById('contact-name');
  const messageInput = document.getElementById('contact-message');
  const errorBox = document.getElementById('contact-form-error');
  const openTriggers = document.querySelectorAll('[data-open-contact]');

  if (!modal || !form || !nameInput || !messageInput || !openTriggers.length) {
    return;
  }

  const closeBtn = modal.querySelector('.contact-modal-close');
  const overlay = modal.querySelector('.contact-modal-overlay');
  let lastTrigger = null;

  function showError(message, field) {
    if (errorBox) {
      errorBox.textContent = message;
      errorBox.hidden = false;
    }
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  function clearError() {
    if (errorBox) {
      errorBox.textContent = '';
      errorBox.hidden = true;
    }
    nameInput.removeAttribute('aria-invalid');
    messageInput.removeAttribute('aria-invalid');
  }

  function openModal(triggerElement) {
    lastTrigger = triggerElement || document.activeElement;
    clearError();
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (window.lenis && typeof window.lenis.stop === 'function') {
      window.lenis.stop();
    }

    window.setTimeout(() => {
      nameInput.focus();
    }, 60);
  }

  function closeModal() {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    if (window.lenis && typeof window.lenis.start === 'function') {
      window.lenis.start();
    }

    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  openTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(trigger);
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

  if (overlay) {
    overlay.addEventListener('click', closeModal);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeModal();
    }
  });

  [nameInput, messageInput].forEach(field => {
    field.addEventListener('input', () => {
      field.removeAttribute('aria-invalid');
      if (errorBox && !errorBox.hidden) {
        errorBox.hidden = true;
        errorBox.textContent = '';
      }
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();

    const name = nameInput.value.trim();
    const message = messageInput.value.trim();

    if (!name) {
      showError('Por favor, digite seu nome antes de enviar.', nameInput);
      return;
    }

    if (!message) {
      showError('Por favor, escreva sua mensagem antes de enviar.', messageInput);
      return;
    }

    const formattedText = `Olá Bruno! Meu nome é ${name}.\n\n${message}`;
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(formattedText)}`;

    const popup = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    if (!popup) {
      window.location.href = whatsappUrl;
    }

    form.reset();
    closeModal();
  });
})();
