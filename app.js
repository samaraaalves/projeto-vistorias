
// AUTENTICAÇÃO DO SISTEMA DE VISTORIAS
(() => {
  'use strict';

  const SUPABASE_URL =
    'https://rmmbhcflbrrnczkumnub.supabase.co';

  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_AGMp1OuJoZDCVWSjUREJTQ_zgSktFCC';

  const byId = id => document.getElementById(id);

  const authScreen = byId('authScreen');
  const message = byId('authMessage');
  const loginForm = byId('loginForm');
  const registerForm = byId('registerForm');

  // Confere os elementos necessários
  if (
    !authScreen ||
    !message ||
    !loginForm ||
    !registerForm ||
    !byId('authHeading') ||
    !byId('showRegister') ||
    !byId('showLogin') ||
    !byId('logoutButton')
  ) {
    console.error('Elementos da autenticação não encontrados.');
    return;
  }

  // Confere se o Supabase foi carregado
  if (!window.supabase || !window.supabase.createClient) {
    message.textContent =
      'Não foi possível carregar o serviço de autenticação. Verifique sua conexão.';
    return;
  }

  const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  let authInitialized = false;

  function showMessage(text, isError = true) {
    message.textContent = text;
    message.style.color = isError
      ? 'var(--bad)'
      : 'var(--ok)';
  }

  function showLogin() {
    loginForm.hidden = false;
    registerForm.hidden = true;

    byId('authHeading').textContent = 'Acesso ao sistema';

    showMessage('');
  }

  function showRegister() {
    loginForm.hidden = true;
    registerForm.hidden = false;

    byId('authHeading').textContent = 'Criar cadastro';

    showMessage('');
  }

  function enterSystem() {
    document.body.classList.remove('nao-autenticado');
    authScreen.hidden = true;

    setTimeout(() => {
      if (
        window.vistoriaMap &&
        typeof window.vistoriaMap.invalidateSize === 'function'
      ) {
        window.vistoriaMap.invalidateSize();
      }
    }, 350);
  }

  function leaveSystem() {
    document.body.classList.add('nao-autenticado');
    authScreen.hidden = false;

    showLogin();
  }

  // A tela de login sempre aparece ao carregar a página
  leaveSystem();

  // Alternar entre login e cadastro
  byId('showRegister').addEventListener('click', event => {
    event.preventDefault();
    showRegister();
  });

  byId('showLogin').addEventListener('click', event => {
    event.preventDefault();
    showLogin();
  });

  // CADASTRO
  registerForm.addEventListener('submit', async event => {
    event.preventDefault();

    const name = byId('registerName').value.trim();
    const email = byId('registerEmail').value.trim().toLowerCase();
    const password = byId('registerPassword').value;
    const confirm = byId('registerConfirm').value;

    if (password.length < 6) {
      return showMessage(
        'A senha precisa ter pelo menos 6 caracteres.'
      );
    }

    if (password !== confirm) {
      return showMessage('As senhas não são iguais.');
    }

    const submit = registerForm.querySelector(
      'button[type="submit"]'
    );

    submit.disabled = true;
    showMessage('Criando cadastro...', false);

    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name }
        }
      });

      if (error) throw error;

      registerForm.reset();
      byId('loginEmail').value = email;

      if (data.session) {
        enterSystem();
      } else {
        showLogin();

        showMessage(
          'Cadastro realizado! Entre com seu e-mail e senha.',
          false
        );
      }

    } catch (error) {
      showMessage(
        error.message || 'Não foi possível realizar o cadastro.'
      );

    } finally {
      submit.disabled = false;
    }
  });

  // LOGIN
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();

    const email = byId('loginEmail').value.trim().toLowerCase();
    const password = byId('loginPassword').value;

    const submit = loginForm.querySelector(
      'button[type="submit"]'
    );

    submit.disabled = true;
    showMessage('Verificando acesso...', false);

    try {
      const { error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      enterSystem();
      showMessage('');

    } catch (error) {
      showMessage(
        error.message || 'E-mail ou senha incorretos.'
      );

    } finally {
      submit.disabled = false;
    }
  });

  // SAIR
  byId('logoutButton').addEventListener('click', async () => {
    const { error } = await client.auth.signOut();

    if (error) {
      showMessage('Não foi possível sair: ' + error.message);
      return;
    }

    leaveSystem();
  });

  // ACOMPANHAMENTO DOS EVENTOS DE AUTENTICAÇÃO
  client.auth.onAuthStateChange((event, session) => {

    // Ignora a sessão antiga carregada automaticamente.
    // Assim, a tela de login permanece aberta ao atualizar a página.
    if (event === 'INITIAL_SESSION') {
      authInitialized = true;
      return;
    }

    if (!authInitialized) return;

    if (event === 'SIGNED_IN' && session) {
      enterSystem();
    }

    if (event === 'SIGNED_OUT') {
      leaveSystem();
    }
  });

})();
// LOCALIZAÇÃO DO FISCALIZADOR
(() => {
  const botaoGPS = document.getElementById('gps');
  const mapa = window.vistoriaMap;

  if (!botaoGPS || !mapa || !navigator.geolocation) {
    console.error('GPS ou mapa não encontrado.');
    return;
  }

  botaoGPS.addEventListener('click', () => {
    botaoGPS.textContent = 'Localizando...';

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        const lat = posicao.coords.latitude;
        const lng = posicao.coords.longitude;

        mapa.setView([lat, lng], 18);

        if (window.marcadorFiscalizador) {
          window.marcadorFiscalizador.setLatLng([lat, lng]);
        } else {
          window.marcadorFiscalizador = L.marker([lat, lng])
            .addTo(mapa)
            .bindPopup('Localização do fiscalizador')
            .openPopup();
        }

        const campoLat = document.getElementById('lat');
        const campoLng = document.getElementById('lng');

        if (campoLat) campoLat.value = lat.toFixed(6);
        if (campoLng) campoLng.value = lng.toFixed(6);

        botaoGPS.textContent = 'Minha localização';
      },
      (erro) => {
        console.error(erro);
        alert('Não foi possível obter sua localização. Verifique a permissão de GPS do navegador.');
        botaoGPS.textContent = 'Minha localização';
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      }
    );
  });
})();
