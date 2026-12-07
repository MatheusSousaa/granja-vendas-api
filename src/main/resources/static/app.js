(() => {
  'use strict';

  const view = document.querySelector('#view');
  const modalRoot = document.querySelector('#modal-root');
  const toastRegion = document.querySelector('#toast-region');
  const loginScreen = document.querySelector('#login-screen');
  const appShell = document.querySelector('#app-shell');
  const sessionKey = 'caderno-digital-session';
  const state = { page: 'inicio', clientId: null, clients: [], owing: [], client: null, query: '' };
  const icons = {
    home: '<svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',
    users: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    wallet: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 15h2"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M21 16.5v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 10 18a19.4 19.4 0 0 1-6-6 19.8 19.8 0 0 1-3.5-8.8A2 2 0 0 1 2.5 1h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.8L6 8.9a16 16 0 0 0 6 6l1.4-1.4a2 2 0 0 1 1.8-.6l3 .5a2 2 0 0 1 1.8 2.1Z"/></svg>',
    location: '<svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h12"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>'
  };

  document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icons[el.dataset.icon] || ''; });
  const money = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
  const date = (value) => {
    if (!value) return 'Data não informada';
    const parts = String(value).slice(0, 10).split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(value);
  };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('pt-BR') || '').join('');
  const today = new Date();
  document.querySelector('#today-date').textContent = today.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(sessionKey) || 'null'); }
    catch { sessionStorage.removeItem(sessionKey); return null; }
  }

  function saveSession(session) {
    if (!session?.token) throw new Error('A API não retornou o token de acesso.');
    sessionStorage.setItem(sessionKey, JSON.stringify({ id: session.id, email: session.email, role: session.role, token: session.token }));
  }

  function showLogin(message = '') {
    appShell.hidden = true;
    loginScreen.hidden = false;
    const messageElement = document.querySelector('#login-message');
    messageElement.textContent = message;
    messageElement.hidden = !message;
    document.querySelector('#login-password').value = '';
  }

  function showApp() {
    const session = getSession();
    if (!session?.token) return showLogin();
    loginScreen.hidden = true;
    appShell.hidden = false;
    document.querySelector('#current-user').textContent = session.email || '';
    loadPage();
  }

  function endSession(message = '') {
    sessionStorage.removeItem(sessionKey);
    history.replaceState(null, '', `${location.pathname}${location.search}#inicio`);
    showLogin(message);
  }

  async function request(path, options = {}) {
    const { auth = true, ...fetchOptions } = options;
    let response;
    try {
      const headers = { ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}), ...fetchOptions.headers };
      const session = getSession();
      if (auth && session?.token) headers.Authorization = `Bearer ${session.token}`;
      response = await fetch(path, { ...fetchOptions, headers });
    } catch {
      throw new Error('Não foi possível conectar ao servidor. Confira se a aplicação está em execução.');
    }
    let body = null;
    try { body = response.status === 204 ? null : await response.json(); } catch { /* Algumas respostas não têm JSON. */ }
    if ([401, 403].includes(response.status) && auth && getSession()?.token) {
      endSession('Sua sessão expirou. Entre novamente.');
      const error = new Error('Sessão expirada.');
      error.sessionExpired = true;
      throw error;
    }
    if (!response.ok) {
      const error = new Error(errorMessage(body, response.status));
      error.status = response.status;
      throw error;
    }
    return body;
  }

  function errorMessage(body, status) {
    if (!body || typeof body !== 'object') return `Não foi possível concluir a solicitação (${status}).`;
    if (body.message) return String(body.message);
    if (body.error) return String(body.error);
    const fields = Object.entries(body).filter(([, value]) => typeof value === 'string' || Array.isArray(value)).map(([field, value]) => `${field}: ${Array.isArray(value) ? value.join(', ') : value}`);
    return fields.length ? fields.join(' · ') : `Não foi possível concluir a solicitação (${status}).`;
  }

  function toast(message, kind = 'success') {
    const item = document.createElement('div');
    item.className = `toast ${kind === 'error' ? 'error' : ''}`;
    item.innerHTML = `<span class="toast-mark">${kind === 'error' ? '!' : '✓'}</span><span>${escapeHtml(message)}</span>`;
    toastRegion.append(item);
    window.setTimeout(() => item.remove(), 4200);
  }

  function parseHash() {
    const parts = decodeURIComponent(location.hash.replace(/^#/, '')).split('/').filter(Boolean);
    if (parts[0] === 'cliente' && parts[1] === 'novo') return { page: 'cliente-novo' };
    if (parts[0] === 'cliente' && parts[1]) return { page: 'cliente', id: parts[1] };
    if (parts[0] === 'clientes') return { page: 'clientes' };
    return { page: 'inicio' };
  }

  function navigate(path) {
    const hash = `#${path}`;
    if (location.hash !== hash) history.pushState(null, '', hash);
    const parsed = parseHash();
    state.page = parsed.page;
    state.clientId = parsed.id || null;
    state.query = '';
    loadPage();
  }

  function syncNavigation() {
    const isClientArea = ['clientes', 'cliente', 'cliente-novo'].includes(state.page);
    document.querySelectorAll('[data-route]').forEach((link) => {
      const active = link.dataset.route === state.page || (link.dataset.route === 'clientes' && isClientArea) || (link.dataset.route === 'cliente-novo' && state.page === 'cliente-novo');
      link.classList.toggle('active', active);
    });
    const titles = { inicio: 'Visão geral', clientes: 'Clientes', cliente: 'Cliente', 'cliente-novo': 'Cadastrar cliente' };
    document.querySelector('#page-title').textContent = titles[state.page] || 'Granja Bela Vista';
  }

  function loading() {
    view.innerHTML = '<div class="panel loading-state"><span class="spinner"></span><span>Carregando a caderneta...</span></div>';
  }

  function emptyState(title, message, mark = '—') {
    return `<div class="empty-state"><span class="empty-mark">${mark}</span><strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p></div>`;
  }

  function renderError(error, retry) {
    view.innerHTML = `<div class="panel error-state"><span class="empty-mark">!</span><strong>Não foi possível carregar esta tela</strong><p>${escapeHtml(error.message)}</p><button class="btn btn-secondary" id="retry" type="button">Tentar novamente</button></div>`;
    document.querySelector('#retry').addEventListener('click', retry);
  }

  async function loadPage() {
    if (!getSession()?.token) return showLogin();
    loading();
    syncNavigation();
    if (location.protocol === 'file:') {
      view.innerHTML = `<div class="panel error-state"><span class="empty-mark">!</span><strong>Abra pelo servidor da aplicação</strong><p>Este arquivo foi aberto diretamente. Para carregar os dados da caderneta, abra a aplicação pelo servidor Spring Boot.</p></div>`;
      return;
    }
    try {
      if (state.page === 'inicio') {
        const [clients, owing] = await Promise.all([request('/clients'), request('/clients/owing')]);
        state.clients = clients || [];
        state.owing = owing || [];
        renderHome();
      } else if (state.page === 'clientes') {
        state.clients = await request('/clients') || [];
        renderClients();
      } else if (state.page === 'cliente') {
        state.client = await request(`/clients/${encodeURIComponent(state.clientId)}`);
        renderClient();
      } else if (state.page === 'cliente-novo') {
        renderNewClient();
      }
    } catch (error) { if (!error.sessionExpired) renderError(error, loadPage); }
  }

  function renderHome() {
    const total = state.owing.reduce((sum, client) => sum + Number(client.balance || 0), 0);
    const owing = state.owing.filter((client) => Number(client.balance || 0) > 0);
    const topClients = [...owing].sort((a, b) => Number(b.balance) - Number(a.balance)).slice(0, 5);
    view.innerHTML = `<section class="overview-grid">
      <article class="hero-card"><div class="hero-kicker"><span class="hero-icon">${icons.wallet}</span>Saldo em aberto</div><h2>${money(total)}</h2><p>Total que os clientes ainda devem à Granja Bela Vista</p><div class="hero-art" aria-hidden="true"></div></article>
      <article class="stat-card"><div class="stat-top"><span>Clientes que devem</span><span class="stat-icon">${icons.users}</span></div><div class="stat-value">${owing.length}</div><div class="stat-foot">${owing.length === 1 ? 'cliente com saldo pendente' : 'clientes com saldo pendente'}</div></article>
      <article class="stat-card"><div class="stat-top"><span>Clientes cadastrados</span><span class="stat-icon">${icons.users}</span></div><div class="stat-value">${state.clients.length}</div><div class="stat-foot">${state.clients.length === 1 ? 'pessoa na caderneta' : 'pessoas na caderneta'}</div></article>
    </section>
    <div class="section-head"><div><h2>Clientes com saldo</h2><p>Os maiores saldos em aberto no momento.</p></div><div class="section-actions"><button class="text-link" type="button" data-go="clientes">Ver todos <span aria-hidden="true">↗</span></button><button class="btn btn-small" type="button" data-go="cliente-novo">${icons.plus}<span>Novo cliente</span></button></div></div>
    <section class="client-list home-client-list">${topClients.length ? topClients.map(clientRow).join('') : `<div class="panel home-empty">${emptyState('Ninguém está devendo', 'Quando houver saldo em aberto, ele aparecerá aqui.', '✓')}</div>`}</section>`;
    view.querySelectorAll('[data-client-id]').forEach((row) => row.addEventListener('click', () => navigate(`cliente/${row.dataset.clientId}`)));
  }

  function clientRow(client) {
    const balance = Number(client.balance || 0);
    return `<button class="client-row ${balance > 0 ? 'owes' : ''}" type="button" data-client-id="${escapeHtml(client.id)}">
      <span class="person-avatar">${escapeHtml(initials(client.name))}</span><span class="client-row-main"><strong>${escapeHtml(client.name || 'Cliente')}</strong><small>${client.phone ? escapeHtml(formatPhone(client.phone)) : 'Toque para ver a caderneta'}</small></span>
      <span class="row-balance ${balance > 0 ? 'positive-balance' : ''}"><small>${balance > 0 ? 'Deve' : 'Saldo'}</small><strong>${money(balance)}</strong></span><span class="row-chevron" aria-hidden="true">›</span>
    </button>`;
  }

  function formatPhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return digits || phone;
  }

  function renderClients() {
    const filtered = filterClients(state.clients, state.query);
    view.innerHTML = `<div class="page-heading"><div><h2>Clientes</h2><p>Consulte saldos e abra a caderneta de cada cliente.</p></div><button class="btn" type="button" data-go="cliente-novo">${icons.plus}<span>Cadastrar cliente</span></button></div>
      <div class="toolbar"><label class="search-wrap"><span class="search-icon">${icons.search}</span><input class="search-input" id="client-search" type="search" placeholder="Buscar pelo nome do cliente" autocomplete="off" value="${escapeHtml(state.query)}"></label><span class="client-count">${filtered.length} ${filtered.length === 1 ? 'cliente' : 'clientes'}</span></div>
      <section class="client-list" id="client-list">${clientRowsOrEmpty(filtered, state.query)}</section>`;
    document.querySelector('#client-search').addEventListener('input', (event) => {
      state.query = event.target.value;
      const results = filterClients(state.clients, state.query);
      document.querySelector('.client-count').textContent = `${results.length} ${results.length === 1 ? 'cliente' : 'clientes'}`;
      document.querySelector('#client-list').innerHTML = clientRowsOrEmpty(results, state.query);
      bindClientRows();
    });
    bindClientRows();
  }

  function filterClients(clients, query) {
    const term = String(query || '').trim().toLocaleLowerCase('pt-BR');
    return clients.filter((client) => String(client.name || '').toLocaleLowerCase('pt-BR').includes(term));
  }

  function clientRowsOrEmpty(clients, query) {
    if (!clients.length) return `<div class="panel list-empty">${emptyState(query ? 'Nenhum cliente encontrado' : 'Sua caderneta está vazia', query ? 'Tente buscar por outro nome.' : 'Cadastre um cliente para começar a anotar o fiado.', query ? '⌕' : '+')}</div>`;
    return clients.map(clientRow).join('');
  }

  function bindClientRows() {
    document.querySelectorAll('[data-client-id]').forEach((row) => row.addEventListener('click', () => navigate(`cliente/${row.dataset.clientId}`)));
  }

  function contactLine(icon, value) {
    return value ? `<span class="contact-item">${icon}<span>${escapeHtml(value)}</span></span>` : '';
  }

  function renderClient() {
    const client = state.client || {};
    const balance = Number(client.balance || 0);
    const history = [
      ...(client.charges || []).map((item) => ({ ...item, kind: 'charge', when: item.date })),
      ...(client.payments || []).map((item) => ({ ...item, kind: 'payment', when: item.paymentDate }))
    ].sort((a, b) => String(b.when || '').localeCompare(String(a.when || '')) || Number(b.id || 0) - Number(a.id || 0));
    view.innerHTML = `<button class="back-link" type="button" data-go="clientes">${icons.back}<span>Voltar para clientes</span></button>
      <section class="client-profile panel"><div class="client-profile-head"><span class="person-avatar profile-large">${escapeHtml(initials(client.name))}</span><div class="client-profile-name"><span class="eyebrow">CADERNETA DO CLIENTE</span><h2>${escapeHtml(client.name || 'Cliente')}</h2></div><span class="client-status ${balance > 0 ? 'status-owing' : 'status-clear'}">${balance > 0 ? 'Em aberto' : 'Em dia'}</span></div>
        <div class="contact-list">${contactLine(icons.phone, client.phone ? formatPhone(client.phone) : '')}${contactLine(icons.location, client.address || '')}${!client.phone && !client.address ? '<span class="contact-empty">Nenhum contato cadastrado</span>' : ''}</div>
        <div class="balance-panel ${balance > 0 ? 'has-balance' : ''}"><span>Saldo atual</span><strong>${money(balance)}</strong><small>${balance > 0 ? 'Valor pendente de pagamento' : 'Nenhum valor pendente'}</small></div>
        <div class="client-actions"><button class="btn action-charge" id="open-charge">${icons.note}<span>Anotar</span></button><button class="btn action-payment" id="open-payment">${icons.wallet}<span>Pagou</span></button></div>
      </section>
      <div class="section-head history-heading"><div><h2>Histórico</h2><p>${history.length} ${history.length === 1 ? 'registro' : 'registros'} na caderneta</p></div></div>
      <section class="history-list">${history.length ? history.map(historyRow).join('') : `<div class="panel history-empty">${emptyState('Ainda sem movimentações', 'Use “Anotar” quando o cliente levar algo ou “Pagou” ao receber.', '—')}</div>`}</section>`;
    document.querySelector('#open-charge').addEventListener('click', () => openEntryModal('charge'));
    document.querySelector('#open-payment').addEventListener('click', () => openEntryModal('payment'));
  }

  function historyRow(entry) {
    const isCharge = entry.kind === 'charge';
    const title = isCharge ? (entry.description || 'Fiado anotado') : 'Pagamento recebido';
    return `<article class="history-row panel"><span class="history-icon ${isCharge ? 'charge-icon' : 'payment-icon'}">${isCharge ? icons.note : icons.wallet}</span><span class="history-main"><strong>${escapeHtml(title)}</strong><small>${isCharge ? 'Anotação' : 'Pagamento'} · ${date(entry.when)}</small></span><strong class="history-amount ${isCharge ? 'charge-amount' : 'payment-amount'}">${isCharge ? '+' : '−'} ${money(entry.amount)}</strong></article>`;
  }

  function openEntryModal(kind) {
    const isCharge = kind === 'charge';
    const client = state.client;
    const balance = Number(client?.balance || 0);
    modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="entry-title"><div class="modal-head"><div><h3 id="entry-title">${isCharge ? 'Anotar no fiado' : 'Registrar pagamento'}</h3><p>${escapeHtml(client?.name || 'Cliente')}</p></div><button class="modal-close" type="button" aria-label="Fechar">×</button></div>
      ${!isCharge ? `<div class="modal-summary"><span>Saldo atual</span><strong>${money(balance)}</strong></div>` : ''}
      <form id="entry-form">${isCharge ? '<div class="field"><label for="entry-description">O que o cliente levou?</label><input id="entry-description" name="description" type="text" maxlength="180" placeholder="Ex.: compras do dia" required></div>' : ''}<div class="field"><label for="entry-amount">${isCharge ? 'Valor do fiado' : 'Valor recebido'}</label><input id="entry-amount" name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="0,00" required><span class="field-hint">${isCharge ? 'Informe o valor em reais.' : `Saldo atual: ${money(balance)}. Valor acima do saldo será recusado.`}</span></div><div class="form-actions"><button class="btn btn-quiet modal-cancel" type="button">Cancelar</button><button class="btn ${isCharge ? '' : 'btn-payment'}" type="submit">${isCharge ? 'Salvar anotação' : 'Confirmar pagamento'}</button></div></form></section></div>`;
    const close = () => { modalRoot.innerHTML = ''; };
    const backdrop = modalRoot.querySelector('.modal-backdrop');
    modalRoot.querySelector('.modal-close').addEventListener('click', close);
    modalRoot.querySelector('.modal-cancel').addEventListener('click', close);
    backdrop.addEventListener('click', (event) => { if (event.target === backdrop) close(); });
    modalRoot.querySelector('#entry-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('[type="submit"]');
      const amount = Number(form.elements.namedItem('amount').value);
      if (!Number.isFinite(amount) || amount <= 0) return toast('Informe um valor maior que zero.', 'error');
      submit.disabled = true; submit.textContent = 'Salvando...';
      const endpoint = `/clients/${encodeURIComponent(client.id)}/${isCharge ? 'charges' : 'payments'}`;
      const payload = isCharge ? { description: form.elements.namedItem('description').value.trim(), amount } : { amount };
      try {
        await request(endpoint, { method: 'POST', body: JSON.stringify(payload) });
        close();
        toast(isCharge ? 'Anotação registrada com sucesso.' : 'Pagamento registrado com sucesso.');
        state.client = await request(`/clients/${encodeURIComponent(client.id)}`);
        renderClient();
      } catch (error) {
        if (error.sessionExpired) return;
        submit.disabled = false; submit.textContent = isCharge ? 'Salvar anotação' : 'Confirmar pagamento';
        toast(error.message, 'error');
      }
    });
    modalRoot.querySelector(isCharge ? '#entry-description' : '#entry-amount').focus();
  }

  function renderNewClient() {
    view.innerHTML = `<button class="back-link" type="button" data-go="clientes">${icons.back}<span>Voltar para clientes</span></button>
      <div class="page-heading"><div><h2>Cadastrar cliente</h2><p>Adicione os dados para começar uma nova caderneta.</p></div></div>
      <form id="client-form" class="panel form-panel"><div class="form-grid"><div class="field full-field"><label for="client-name">Nome <span class="required">*</span></label><input id="client-name" name="name" type="text" maxlength="140" autocomplete="name" placeholder="Nome do cliente" required></div><div class="field"><label for="client-phone">Telefone</label><input id="client-phone" name="phone" type="tel" inputmode="tel" maxlength="24" autocomplete="tel" placeholder="(00) 00000-0000"></div><div class="field"><label for="client-address">Endereço</label><input id="client-address" name="address" type="text" maxlength="220" autocomplete="street-address" placeholder="Rua, número, bairro"></div></div><div class="form-actions"><button class="btn btn-quiet" type="button" data-go="clientes">Cancelar</button><button class="btn" type="submit">Cadastrar cliente</button></div></form>`;
    document.querySelector('#client-form').addEventListener('submit', submitClient);
    document.querySelector('#client-name').focus();
  }

  async function submitClient(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const phoneDigits = form.elements.namedItem('phone').value.replace(/\D/g, '');
    const payload = { name: form.elements.namedItem('name').value.trim(), phone: phoneDigits || null, address: form.elements.namedItem('address').value.trim() || null };
    if (!payload.name) return toast('O nome do cliente é obrigatório.', 'error');
    button.disabled = true; button.textContent = 'Salvando...';
    try {
      await request('/clients', { method: 'POST', body: JSON.stringify(payload) });
      toast('Cliente cadastrado com sucesso.');
      navigate('clientes');
    } catch (error) {
      if (error.sessionExpired) return;
      button.disabled = false; button.textContent = 'Cadastrar cliente';
      toast(error.message, 'error');
    }
  }

  document.querySelector('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('[type="submit"]');
    const message = document.querySelector('#login-message');
    const email = form.elements.namedItem('email').value.trim();
    const password = form.elements.namedItem('password').value;
    message.hidden = true;
    if (location.protocol === 'file:') {
      message.textContent = 'Abra o Caderno Digital pelo servidor Spring Boot para entrar.';
      message.hidden = false;
      return;
    }
    button.disabled = true; button.textContent = 'Entrando...';
    try {
      const session = await request('/auth/login', { method: 'POST', auth: false, body: JSON.stringify({ email, password }) });
      saveSession(session);
      form.reset();
      showApp();
      toast('Acesso realizado com sucesso.');
    } catch (error) {
      message.textContent = error.status >= 500 ? 'Não foi possível entrar. Confira se seu usuário já foi cadastrado e tente novamente.' : error.message;
      message.hidden = false;
    } finally {
      button.disabled = false; button.textContent = 'Entrar';
    }
  });

  document.querySelector('#logout-button').addEventListener('click', () => endSession('Você saiu da caderneta.'));
  document.querySelectorAll('[data-route]').forEach((link) => link.addEventListener('click', (event) => {
    event.preventDefault();
    if (link.dataset.route === 'cliente-novo') navigate('cliente/novo');
    else navigate(link.dataset.route);
  }));
  document.querySelector('[data-home]').addEventListener('click', (event) => { event.preventDefault(); navigate('inicio'); });
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-go]');
    if (target) navigate(target.dataset.go === 'cliente-novo' ? 'cliente/novo' : target.dataset.go);
  });
  window.addEventListener('popstate', () => { Object.assign(state, parseHash(), { clientId: parseHash().id || null, query: '' }); loadPage(); });
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape' && modalRoot.firstElementChild) modalRoot.innerHTML = ''; });
  Object.assign(state, parseHash());
  state.clientId = parseHash().id || null;
  if (getSession()?.token) showApp();
  else showLogin();
})();
