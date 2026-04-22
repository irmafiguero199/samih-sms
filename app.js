// ====================================================
// SamihSMS — SMSPool API Integration
// Replace API_KEY with your key from smspool.net
// ====================================================

const CONFIG = {
  API_KEY: 'cTDPz80QGvrzIg7X6vnUfbBhFFrLl7Xy',
  BASE_URL: 'https://api.smspool.net',
  PROXY: 'https://api.allorigins.win/raw?url=', // CORS proxy for GitHub Pages
};

// Popular services with icons
const POPULAR_SERVICES = [
  { name: 'WhatsApp',  icon: '💬', id: 'whatsapp'  },
  { name: 'Telegram',  icon: '✈️', id: 'telegram'  },
  { name: 'Discord',   icon: '🎮', id: 'discord'   },
  { name: 'Facebook',  icon: '📘', id: 'facebook'  },
  { name: 'Instagram', icon: '📸', id: 'instagram' },
  { name: 'TikTok',    icon: '🎵', id: 'tiktok'    },
  { name: 'Twitter/X', icon: '🐦', id: 'twitter'   },
  { name: 'Gmail',     icon: '📧', id: 'google'    },
  { name: 'Snapchat',  icon: '👻', id: 'snapchat'  },
  { name: 'Uber',      icon: '🚗', id: 'uber'      },
  { name: 'Amazon',    icon: '📦', id: 'amazon'    },
  { name: 'Netflix',   icon: '🎬', id: 'netflix'   },
];

// Popular countries
const POPULAR_COUNTRIES = [
  { name: 'United States', code: '1'  },
  { name: 'United Kingdom', code: '44' },
  { name: 'Canada',        code: '1'  },
  { name: 'France',        code: '33' },
  { name: 'Germany',       code: '49' },
  { name: 'India',         code: '91' },
  { name: 'Brazil',        code: '55' },
  { name: 'Russia',        code: '7'  },
  { name: 'Netherlands',   code: '31' },
  { name: 'Sweden',        code: '46' },
];

let currentOrder = null;
let pollInterval = null;

// ---- API CALLS ----

async function apiGet(endpoint, params = {}) {
  const query = new URLSearchParams({ key: CONFIG.API_KEY, ...params }).toString();
  const url = `${CONFIG.BASE_URL}${endpoint}?${query}`;
  const proxied = CONFIG.PROXY + encodeURIComponent(url);
  const res = await fetch(proxied);
  if (!res.ok) throw new Error('Network error');
  return res.json();
}

async function orderNumber(service, country) {
  return apiGet('/purchase/sms', { service, country });
}

async function checkSMS(orderId) {
  return apiGet('/sms/check', { orderid: orderId });
}

// ---- UI HELPERS ----

function $(id) { return document.getElementById(id); }

function showError(msg) {
  const el = $('orderError');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideError() { $('orderError').classList.add('hidden'); }

function setLoading(loading) {
  $('btnText').textContent = loading ? 'Processing...' : 'Get Number';
  $('btnSpinner').classList.toggle('hidden', !loading);
  $('btnOrder').disabled = loading;
}

// ---- INIT ----

function buildServiceCards() {
  const grid = $('servicesGrid');
  grid.innerHTML = '';
  POPULAR_SERVICES.forEach(svc => {
    const card = document.createElement('div');
    card.className = 'service-card';
    card.innerHTML = `
      <div class="icon">${svc.icon}</div>
      <div class="name">${svc.name}</div>
    `;
    card.addEventListener('click', () => {
      document.querySelector('#order').scrollIntoView({ behavior: 'smooth' });
      const sel = $('selectService');
      for (let i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === svc.id) {
          sel.selectedIndex = i;
          break;
        }
      }
    });
    grid.appendChild(card);
  });
}

function buildSelects() {
  const svcSel = $('selectService');
  const ctySel = $('selectCountry');

  POPULAR_SERVICES.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = `${s.icon} ${s.name}`;
    svcSel.appendChild(opt);
  });

  POPULAR_COUNTRIES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.code;
    opt.textContent = c.name;
    ctySel.appendChild(opt);
  });
}

// ---- ORDER FLOW ----

async function handleOrder() {
  hideError();
  const service = $('selectService').value;
  const country = $('selectCountry').value;

  if (!service) { showError('Please select a service.'); return; }
  if (!country) { showError('Please select a country.'); return; }

  if (CONFIG.API_KEY === 'YOUR_SMSPOOL_API_KEY') {
    showError('API key not configured. Please add your SMSPool API key in app.js.');
    return;
  }

  setLoading(true);
  $('orderResult').classList.add('hidden');

  try {
    const data = await orderNumber(service, country);
    if (!data || data.success === 0) {
      throw new Error(data?.message || 'Failed to get a number. Try another country.');
    }

    currentOrder = { id: data.order_id, number: data.number };
    $('resultNumber').textContent = '+' + data.number;
    $('orderResult').classList.remove('hidden');
    $('smsBox').querySelector('.sms-waiting').classList.remove('hidden');
    $('smsMessage').classList.add('hidden');

    startPolling(data.order_id);
  } catch (err) {
    showError(err.message || 'Something went wrong. Please try again.');
  } finally {
    setLoading(false);
  }
}

function startPolling(orderId) {
  if (pollInterval) clearInterval(pollInterval);
  pollInterval = setInterval(() => checkForSMS(orderId), 6000);
  // First check after 5s
  setTimeout(() => checkForSMS(orderId), 5000);
}

async function checkForSMS(orderId) {
  try {
    const data = await checkSMS(orderId);
    if (data && data.sms) {
      clearInterval(pollInterval);
      $('smsBox').querySelector('.sms-waiting').classList.add('hidden');
      const msgEl = $('smsMessage');
      msgEl.textContent = '📩 Code: ' + data.sms;
      msgEl.classList.remove('hidden');
    }
  } catch (_) {}
}

// ---- EVENTS ----

$('btnOrder').addEventListener('click', handleOrder);

$('btnCopy').addEventListener('click', () => {
  const num = $('resultNumber').textContent;
  navigator.clipboard.writeText(num).then(() => {
    $('btnCopy').textContent = 'Copied!';
    setTimeout(() => ($('btnCopy').textContent = 'Copy'), 2000);
  });
});

$('btnCheck').addEventListener('click', () => {
  if (currentOrder) checkForSMS(currentOrder.id);
});

// ---- START ----
buildServiceCards();
buildSelects();
