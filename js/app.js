const SUPABASE_URL = 'https://rmmbhcflbrrnczkumnub.supabase.co';

// Substitua pelo valor da sua chave pública sb_publishable_
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_AGMp1OuJoZDCVWSjUREJTQ_zgSktFCC';

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const $ = id => document.getElementById(id);

// LOGIN E CADASTRO

const showLogin = () => {
  $('registerForm').style.display = 'none';
  $('loginForm').style.display = 'block';
  $('loginError').style.display = 'none';
};

$('showRegister').addEventListener('click', () => {
  $('loginForm').style.display = 'none';
  $('registerForm').style.display = 'block';
  $('registerError').style.display = 'none';
  $('registerSuccess').style.display = 'none';
});

$('backToLogin').addEventListener('click', showLogin);

// CADASTRO
$('registerForm').addEventListener('submit', async function(ev) {
  ev.preventDefault();

  const name = $('regName').value.trim();
  const email = $('regEmail').value.trim().toLowerCase();
  const pass = $('regPass').value;
  const confirm = $('regConfirm').value;

  const errorBox = $('registerError');
  const successBox = $('registerSuccess');

  errorBox.style.display = 'none';
  successBox.style.display = 'none';

  if (pass.length < 6) {
    errorBox.textContent = 'A senha precisa ter pelo menos 6 caracteres.';
    errorBox.style.display = 'block';
    return;
  }

  if (pass !== confirm) {
    errorBox.textContent = 'As senhas não são iguais.';
    errorBox.style.display = 'block';
    return;
  }

  try {
    const { error } = await supabaseClient.auth.signUp({
      email: email,
      password: pass,
      options: {
        data: { full_name: name }
      }
    });

    if (error) throw error;

    successBox.textContent =
      'Cadastro realizado! Clique em Voltar para entrar e use seu e-mail e senha.';
    successBox.style.display = 'block';

    $('registerForm').reset();
    $('loginUser').value = email;

  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.style.display = 'block';
  }
});

// LOGIN
$('loginForm').addEventListener('submit', async function(ev) {
  ev.preventDefault();

  const email = $('loginUser').value.trim().toLowerCase();
  const password = $('loginPass').value;
  const errorBox = $('loginError');

  errorBox.style.display = 'none';

  try {
    const { error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) throw error;

    $('loginGate').style.display = 'none';

    if (typeof map !== 'undefined' && map && map.invalidateSize) {
      setTimeout(() => map.invalidateSize(), 100);
    }

  } catch (error) {
    errorBox.textContent = 'E-mail ou senha incorretos. Confira seus dados.';
    errorBox.style.display = 'block';
    $('loginPass').value = '';
  }
});

// MANTÉM O ACESSO QUANDO JÁ ESTIVER LOGADO
supabaseClient.auth.getSession().then(({ data }) => {
  if (data.session) {
    $('loginGate').style.display = 'none';
  }
});
