<script>
  const modal = document.getElementById('modalContato');
  const SEU_WHATSAPP = '5581999999999'; // Substitua pelo seu número (DDI + DDD + número)
  const SEU_EMAIL = 'seuemail@dominio.com'; // Substitua pelo seu e-mail

  function abrirModal() {
    modal.showModal();
  }

  function fecharModal() {
    modal.close();
  }

  // Fecha ao clicar fora da caixa do modal
  modal.addEventListener('click', (e) => {
    const rect = modal.getBoundingClientRect();
    const clicouFora =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (clicouFora) fecharModal();
  });

  // Atualiza o campo conforme a escolha (WhatsApp ou E-mail)
  function alternarCanal() {
    const canal = document.querySelector('input[name="canal"]:checked').value;
    const label = document.getElementById('labelContato');
    const input = document.getElementById('contatoInput');
    const btn = document.getElementById('btnEnviar');

    if (canal === 'whatsapp') {
      label.textContent = 'Seu WhatsApp (com DDD)';
      input.type = 'tel';
      input.placeholder = '(81) 99999-9999';
      btn.innerHTML = 'Enviar via WhatsApp &rarr;';
    } else {
      label.textContent = 'Seu melhor e-mail';
      input.type = 'email';
      input.placeholder = 'voce@email.com';
      btn.innerHTML = 'Enviar por E-mail &rarr;';
    }
  }

  // Monta a mensagem e dispara para o canal escolhido
  function enviarContato(event) {
    event.preventDefault();

    const nome = document.getElementById('nome').value;
    const canal = document.querySelector('input[name="canal"]:checked').value;
    const contato = document.getElementById('contatoInput').value;
    const projeto = document.getElementById('projeto').value;
    const mensagem = document.getElementById('mensagem').value;

    const textoFormatado =
      `Olá! Meu nome é *${nome}*.\n` +
      `*Tipo de projeto:* ${projeto}\n` +
      `*Retorno (${canal}):* ${contato}\n` +
      `*Mensagem:* ${mensagem}`;

    if (canal === 'whatsapp') {
      const url = `https://wa.me{SEU_WHATSAPP}?text=${encodeURIComponent(textoFormatado)}`;
      window.open(url, '_blank');
    } else {
      const assunto = `Novo contato do portfólio - ${projeto}`;
      const corpo = textoFormatado.replace(/\*/g, '');
      window.location.href = `mailto:${SEU_EMAIL}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
    }

    fecharModal();
  }
</script>
