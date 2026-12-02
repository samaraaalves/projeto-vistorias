
// ==========================================
// SISTEMA DE VISTORIAS - COORDENADORIA
// GPS + MAPA + FOTOS + PDF + LOGIN
// ==========================================

// SUPABASE
const SUPABASE_URL = 'https://rmmbhcflbrrnczkumnub.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_AGMp1OuJoZDCVWSjUREJTQ_zgSktFCC';

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const $ = id => document.getElementById(id);

const STORAGE_KEY = 'vistorias_coordenadoria_dados';
let map = null;
let marker = null;
let accuracyCircle = null;
let fotos = [];

// ==========================================
// LOGIN E CADASTRO
// ==========================================

function showLogin() {
  $('registerForm').style.display = 'none';
  $('loginForm').style.display = 'block';
  $('loginError').style.display = 'none';
}

$('showRegister').addEventListener('click', () => {
  $('loginForm').style.display = 'none';
  $('registerForm').style.display = 'block';
  $('registerError').style.display = 'none';
  $('registerSuccess').style.display = 'none';
});

$('backToLogin').addEventListener('click', showLogin);

$('registerForm').addEventListener('submit', async ev => {
  ev.preventDefault();

  const name = $('regName').value.trim();
  const email = $('regEmail').value.trim().toLowerCase();
  const pass = $('regPass').value;
  const confirm = $('regConfirm').value;

  $('registerError').style.display = 'none';
  $('registerSuccess').style.display = 'none';

  if (pass.length < 6) {
    $('registerError').textContent = 'A senha precisa ter pelo menos 6 caracteres.';
    $('registerError').style.display = 'block';
    return;
  }

  if (pass !== confirm) {
    $('registerError').textContent = 'As senhas não são iguais.';
    $('registerError').style.display = 'block';
    return;
  }

  try {
    const { error } = await supabaseClient.auth.signUp({
      email,
      password: pass,
      options: { data: { full_name: name } }
    });

    if (error) throw error;

    $('registerSuccess').textContent =
      'Cadastro realizado! Volte para entrar com seu e-mail e senha.';
    $('registerSuccess').style.display = 'block';

    $('registerForm').reset();
    $('loginUser').value = email;

  } catch (error) {
    $('registerError').textContent = error.message;
    $('registerError').style.display = 'block';
  }
});

$('loginForm').addEventListener('submit', async ev => {
  ev.preventDefault();

  const email = $('loginUser').value.trim().toLowerCase();
  const password = $('loginPass').value;

  $('loginError').style.display = 'none';

  try {
    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    $('loginGate').style.display = 'none';

    if (map) {
      setTimeout(() => map.invalidateSize(), 300);
    }

  } catch (error) {
    $('loginError').textContent = error.message;
    $('loginError').style.display = 'block';
  }
});

async function verificarSessao() {
  const { data } = await supabaseClient.auth.getSession();

  $('loginGate').style.display =
    data.session ? 'none' : 'flex';

  if (data.session && map) {
    setTimeout(() => map.invalidateSize(), 300);
  }
}

verificarSessao();

supabaseClient.auth.onAuthStateChange((event, session) => {
  $('loginGate').style.display = session ? 'none' : 'flex';

  if (session && map) {
    setTimeout(() => map.invalidateSize(), 300);
  }
});

// ==========================================
// MAPA
// ==========================================

function atualizarCoordenadas(lat, lng, precisao = '') {
  $('lat').value = Number(lat).toFixed(7);
  $('lng').value = Number(lng).toFixed(7);

  if (precisao !== '') {
    $('acc').value = Math.round(precisao);
  }

  if (map) {
    const ponto = [lat, lng];

    if (marker) {
      marker.setLatLng(ponto);
    } else {
      marker = L.marker(ponto).addTo(map);
    }

    map.setView(ponto, 17);

    if (accuracyCircle) {
      map.removeLayer(accuracyCircle);
      accuracyCircle = null;
    }

    if (precisao > 0) {
      accuracyCircle = L.circle(ponto, {
        radius: precisao
      }).addTo(map);
    }
  }

  salvarAutomaticamente();
}

function iniciarMapa() {
  if (!window.L || !$('map')) return;

  if (map) {
    map.invalidateSize();
    return;
  }

  map = L.map('map').setView([-15.8, -47.9], 5);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  map.on('click', event => {
    atualizarCoordenadas(
      event.latlng.lat,
      event.latlng.lng
    );

    $('st').textContent = 'Ponto marcado no mapa.';
  });

  if ($('lat').value && $('lng').value) {
    const lat = Number($('lat').value);
    const lng = Number($('lng').value);

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      marker = L.marker([lat, lng]).addTo(map);
      map.setView([lat, lng], 16);
    }
  }

  setTimeout(() => map.invalidateSize(), 300);
}

// ==========================================
// GPS
// ==========================================

$('gps').addEventListener('click', () => {
  if (!navigator.geolocation) {
    $('st').textContent = 'Este navegador não oferece suporte ao GPS.';
    return;
  }

  $('st').textContent = 'Obtendo sua localização...';

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const precisao = position.coords.accuracy;

      atualizarCoordenadas(lat, lng, precisao);

      $('st').textContent =
        'Localização encontrada! Precisão aproximada: ' +
        Math.round(precisao) + ' metros.';
    },
    error => {
      const mensagens = {
        1: 'Permita o acesso à localização no navegador.',
        2: 'Não foi possível identificar sua localização.',
        3: 'Tempo esgotado ao buscar a localização.'
      };

      $('st').textContent =
        mensagens[error.code] || 'Erro ao obter localização.';
    },
    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    }
  );
});

// ==========================================
// CHECKLIST
// ==========================================

const itensChecklist = [
  'Documentação disponível no local',
  'Identificação do imóvel',
  'Recuos e afastamentos',
  'Taxa de ocupação',
  'Área construída',
  'Número de pavimentos',
  'Condições de acessibilidade',
  'Calçada e passeio público',
  'Condições de segurança',
  'Compatibilidade com o projeto aprovado'
];

function criarChecklist() {
  const area = $('ck');
  if (!area) return;

  area.innerHTML = '';

  itensChecklist.forEach((item, index) => {
    const div = document.createElement('div');
    div.className = 'ck';

    const label = document.createElement('label');
    label.textContent = item;

    const select = document.createElement('select');
    select.id = 'check_' + index;

    ['Não verificado', 'Conforme', 'Não conforme', 'Não se aplica']
      .forEach(opcao => {
        const option = document.createElement('option');
        option.value = opcao;
        option.textContent = opcao;
        select.appendChild(option);
      });

    div.appendChild(label);
    div.appendChild(select);
    area.appendChild(div);
  });
}

// ==========================================
// SALVAMENTO AUTOMÁTICO
// ==========================================

function salvarAutomaticamente() {
  try {
    const dados = {};

    document.querySelectorAll(
      'main input, main select, main textarea'
    ).forEach(campo => {
      if (campo.id && campo.id !== 'fcam') {
        dados[campo.id] = campo.value;
      }
    });

    dados.fotos = fotos;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));

    if ($('st3')) {
      $('st3').textContent =
        'Rascunho salvo automaticamente neste aparelho.';
    }

  } catch (error) {
    if ($('st3')) {
      $('st3').textContent =
        'Limite de armazenamento atingido. Exporte o PDF para guardar seus registros.';
    }
  }
}

function recuperarDados() {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (!salvo) return;

    const dados = JSON.parse(salvo);

    Object.keys(dados).forEach(id => {
      const campo = $(id);

      if (campo && id !== 'fcam') {
        campo.value = dados[id];
      }
    });

    fotos = Array.isArray(dados.fotos) ? dados.fotos : [];

    mostrarFotos();

  } catch (error) {
    console.error('Erro ao recuperar dados:', error);
  }
}

document.addEventListener('input', event => {
  if (event.target.closest('main')) {
    salvarAutomaticamente();
  }
});

document.addEventListener('change', event => {
  if (event.target.closest('main')) {
    salvarAutomaticamente();
  }
});

// ==========================================
// FOTOGRAFIAS
// ==========================================

$('cam').addEventListener('click', () => {
  $('fcam').click();
});

$('fcam').addEventListener('change', async event => {
  const arquivo = event.target.files[0];
  if (!arquivo) return;

  if (!arquivo.type.startsWith('image/')) {
    $('st2').textContent = 'Selecione um arquivo de imagem.';
    return;
  }

  $('st2').textContent = 'Preparando fotografia...';

  try {
    const imagem = await new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(arquivo);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };

      img.onerror = reject;
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    const limite = 1200;
    const escala = Math.min(1, limite / imagem.width);

    canvas.width = Math.round(imagem.width * escala);
    canvas.height = Math.round(imagem.height * escala);

    const ctx = canvas.getContext('2d');
    ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);

    const dataURL = canvas.toDataURL('image/jpeg', 0.7);

    const lat = $('lat').value || 'Não informada';
    const lng = $('lng').value || 'Não informada';
    const data = new Date().toLocaleString('pt-BR');

    fotos.push({
      imagem: dataURL,
      latitude: lat,
      longitude: lng,
      data
    });

    mostrarFotos();
    salvarAutomaticamente();

    $('st2').textContent = 'Fotografia adicionada com sucesso.';

  } catch (error) {
    $('st2').textContent = 'Não foi possível carregar a fotografia.';
  }

  event.target.value = '';
});

function mostrarFotos() {
  const area = $('fotos');
  if (!area) return;

  area.innerHTML = '';

  fotos.forEach((foto, index) => {
    const div = document.createElement('div');
    div.className = 'foto';

    const img = document.createElement('img');
    img.src = foto.imagem;
    img.alt = 'Foto da vistoria';

    const info = document.createElement('p');
    info.textContent =
      'Foto ' + (index + 1) +
      ' | ' + foto.data +
      ' | Lat: ' + foto.latitude +
      ' | Lng: ' + foto.longitude;

    const remover = document.createElement('button');
    remover.type = 'button';
    remover.className = 'del';
    remover.textContent = 'Remover';

    remover.addEventListener('click', () => {
      fotos.splice(index, 1);
      mostrarFotos();
      salvarAutomaticamente();
    });

    div.appendChild(img);
    div.appendChild(info);
    div.appendChild(remover);

    area.appendChild(div);
  });
}

// ==========================================
// GERAR PDF
// ==========================================

$('pdf').addEventListener('click', async () => {
  const JsPDF = window.jspdf && window.jspdf.jsPDF;

  if (!JsPDF) {
    $('st3').textContent = 'Erro: biblioteca de PDF não carregada. Atualize a página.';
    return;
  }

  $('st3').textContent = 'Gerando PDF...';

  try {
    const pdf = new JsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const margem = 15;
    const largura = 180;
    let y = 18;

    function verificarPagina(altura = 10) {
      if (y + altura > 280) {
        pdf.addPage();
        y = 18;
      }
    }

    function titulo(texto) {
      verificarPagina(15);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.text(texto, margem, y);
      y += 8;
    }

    function linha(texto) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);

      const linhas = pdf.splitTextToSize(String(texto), largura);

      linhas.forEach(parte => {
        verificarPagina(6);
        pdf.text(parte, margem, y);
        y += 5;
      });
    }

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text('RELATÓRIO DE VISTORIA', 105, y, { align: 'center' });
    y += 8;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(
      'Coordenadoria de Planejamento Urbano',
      105,
      y,
      { align: 'center' }
    );
    y += 10;

    const secoes = document.querySelectorAll('main section');

    secoes.forEach(secao => {
      const h2 = secao.querySelector('h2');
      if (!h2) return;

      titulo(h2.textContent);

      secao.querySelectorAll('input, select, textarea').forEach(campo => {
        if (campo.id === 'fcam' || campo.type === 'file') return;
        if (campo.closest('#ck')) return;

        const label = campo.labels && campo.labels[0]
          ? campo.labels[0].textContent.trim()
          : campo.id;

        if (campo.value) {
          linha(label + ': ' + campo.value);
        }
      });

      if (secao.querySelector('#ck')) {
        secao.querySelectorAll('.ck').forEach(item => {
          const nome = item.querySelector('label')?.textContent || '';
          const valor = item.querySelector('select')?.value || '';
          linha(nome + ': ' + valor);
        });
      }

      y += 3;
    });

    if (fotos.length) {
      titulo('REGISTRO FOTOGRÁFICO');

      for (let i = 0; i < fotos.length; i++) {
        const foto = fotos[i];

        verificarPagina(90);

        linha(
          'Foto ' + (i + 1) +
          ' | Data: ' + foto.data +
          ' | Latitude: ' + foto.latitude +
          ' | Longitude: ' + foto.longitude
        );

        verificarPagina(65);

        pdf.addImage(
          foto.imagem,
          'JPEG',
          margem,
          y,
          90,
          60
        );

        y += 65;
      }
    }

    const nome = 'vistoria-' +
      new Date().toISOString().slice(0, 10) +
      '.pdf';

    pdf.save(nome);

    $('st3').textContent = 'PDF gerado com sucesso!';

  } catch (error) {
    console.error(error);
    $('st3').textContent =
      'Não foi possível gerar o PDF: ' + error.message;
  }
});

// ==========================================
// NOVA VISTORIA
// ==========================================

$('novo').addEventListener('click', () => {
  const confirmar = confirm(
    'Deseja iniciar uma nova vistoria? Os dados atuais serão apagados deste aparelho.'
  );

  if (!confirmar) return;

  document.querySelectorAll(
    'main input, main select, main textarea'
  ).forEach(campo => {
    if (campo.id !== 'fcam') {
      campo.value = '';
    }
  });

  fotos = [];
  mostrarFotos();

  localStorage.removeItem(STORAGE_KEY);

  if (marker && map) {
    map.removeLayer(marker);
    marker = null;
  }

  if (accuracyCircle && map) {
    map.removeLayer(accuracyCircle);
    accuracyCircle = null;
  }

  $('st').textContent =
    'Toque no mapa para marcar o ponto ou use o GPS.';

  $('st3').textContent = 'Nova vistoria iniciada.';

  salvarAutomaticamente();
});

// ==========================================
// INICIALIZAÇÃO
// ==========================================

recuperarDados();
criarChecklist();
iniciarMapa();
