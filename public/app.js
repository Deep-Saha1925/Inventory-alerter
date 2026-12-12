// Frontend logic (plain JavaScript, no framework).

const $ = (id) => document.getElementById(id);

// ---------- helpers ----------

// Call the API and return the parsed JSON. Throws an Error with the server's message.
async function api(path, body) {
  const options = body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : {};
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Create an element with text. textContent (not innerHTML) keeps user input safe from XSS.
function make(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function showMessage(text, isError = false) {
  const box = $('message');
  box.textContent = text;
  box.className = isError ? 'error' : '';
  box.hidden = false;
}

const formatTime = (iso) => new Date(iso).toLocaleString();
const formatChange = (n) => (n > 0 ? `+${n}` : String(n));

// ---------- inventory table ----------

function stockStatus(product) {
  if (product.stock_count === 0) return { text: 'Out of stock', css: 'out' };
  if (product.stock_count < product.threshold_limit) return { text: 'Low stock', css: 'low' };
  return { text: 'OK', css: '' };
}

// Quick +/- buttons pick the product in the form and adjust the change amount.
function nudge(productId, delta) {
  const select = $('product');
  if (select.value !== String(productId)) {
    select.value = String(productId);
    $('change').value = 0;
  }
  $('change').value = Number($('change').value) + delta;
}

function makeNudgeButton(label, productId, delta) {
  const button = make('button', label);
  button.type = 'button';
  button.addEventListener('click', () => nudge(productId, delta));
  return button;
}

function renderProducts(products) {
  const tbody = $('products');
  tbody.replaceChildren();

  for (const product of products) {
    const status = stockStatus(product);
    const row = document.createElement('tr');
    row.className = status.css;

    row.append(
      make('td', product.product_name),
      make('td', product.stock_count),
      make('td', product.threshold_limit),
      make('td', status.text),
      make('td', formatTime(product.updated_at))
    );

    const actions = document.createElement('td');
    actions.append(makeNudgeButton('−', product.id, -1), ' ', makeNudgeButton('+', product.id, 1));
    row.append(actions);

    tbody.append(row);
  }
}

// Keep the product dropdown in sync, remembering the current selection.
function renderProductOptions(products) {
  const select = $('product');
  const selected = select.value;
  select.replaceChildren();
  for (const product of products) {
    const option = make('option', product.product_name);
    option.value = String(product.id);
    select.append(option);
  }
  if (selected) select.value = selected;
}

// ---------- history feed ----------

function renderLogs(logs) {
  const list = $('logs');
  list.replaceChildren();

  if (logs.length === 0) {
    list.append(make('li', 'No stock changes yet.'));
    return;
  }

  for (const log of logs) {
    const item = document.createElement('li');
    const direction = log.change_amount > 0 ? 'up' : 'down';
    item.append(
      make('strong', log.product_name),
      ' ',
      make('span', formatChange(log.change_amount), direction),
      ` (${log.previous_stock} → ${log.new_stock})`
    );
    if (log.note) item.append(` — ${log.note}`);
    item.append(make('span', formatTime(log.created_at), 'time'));
    list.append(item);
  }
}

// ---------- loading ----------

async function loadAll() {
  const [products, logs] = await Promise.all([api('/api/products'), api('/api/logs')]);
  renderProducts(products);
  renderProductOptions(products);
  renderLogs(logs);
}

// ---------- events ----------

$('minus').addEventListener('click', () => { $('change').value = Number($('change').value) - 1; });
$('plus').addEventListener('click', () => { $('change').value = Number($('change').value) + 1; });

$('update-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const result = await api('/api/stock-update', {
      product_id: Number($('product').value),
      change: Number($('change').value),
      note: $('note').value,
    });
    const { product, log } = result;
    showMessage(`${product.product_name}: ${log.previous_stock} → ${log.new_stock}`);
    $('change').value = 0;
    $('note').value = '';
    await loadAll(); // refreshes the table and history feed
  } catch (error) {
    showMessage(error.message, true);
  }
});

$('add-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const product = await api('/api/products', {
      product_name: $('new-name').value,
      stock_count: Number($('new-stock').value),
      threshold_limit: Number($('new-threshold').value),
    });
    showMessage(`Added ${product.product_name}`);
    $('add-form').reset();
    await loadAll();
  } catch (error) {
    showMessage(error.message, true);
  }
});

loadAll().catch((error) => showMessage(error.message, true));
