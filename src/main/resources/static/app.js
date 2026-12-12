
const API = '/api';

const $ = id => document.getElementById(id);

let products = [];
let payments = [];
let orders = [];
let applicationLogs = [];


// ==============================
// SAFE HTML ELEMENT HELPERS
// ==============================

function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
}

function setHTML(id, value) {
    const element = $(id);
    if (element) element.innerHTML = value;
}

function showSection(selector, display = '') {
    const element = document.querySelector(selector);
    if (element) element.style.display = display;
}

function showElement(id, display = 'block') {
    const element = $(id);
    if (element) element.style.display = display;
}


// ==============================
// API REQUEST
// ==============================

async function request(url, options = {}) {
    const response = await fetch(url, options);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || data.error || 'Request failed'
        );
    }

    return data;
}


// ==============================
// TIME FORMAT
// ==============================

function timeLabel(value) {
    if (!value) return 'Just now';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString();
}


// ==============================
// STATUS CLASS
// ==============================

function statusClass(status) {
    const value = String(status || '').toLowerCase();

    if (value.includes('fail') || value.includes('cancel')) {
        return 'failed';
    }

    if (value.includes('ship')) {
        return 'shipped';
    }

    if (
        value.includes('deliver') ||
        value.includes('confirm') ||
        value.includes('success') ||
        value.includes('paid')
    ) {
        return 'confirmed';
    }

    return 'processing';
}


// ==============================
// REFRESH DASHBOARD
// ==============================

async function refresh() {
    try {
        const [dashboard, productData, orderData] =
            await Promise.all([
                request(API + '/dashboard'),
                request(API + '/products'),
                request(API + '/orders')
            ]);

        products = Array.isArray(productData)
            ? productData
            : [];

        orders = Array.isArray(orderData)
            ? orderData
            : (orderData.orders || orderData.content || []);

        setText(
            'productsCount',
            Number(dashboard.totalProducts || 0).toLocaleString()
        );

        setText(
            'ordersCount',
            Number(dashboard.totalOrders || 0).toLocaleString()
        );

        setText(
            'paymentsCount',
            Number(dashboard.successfulPayments || 0).toLocaleString()
        );

        setText(
            'failedCount',
            Number(dashboard.failedPayments || 0).toLocaleString()
        );

        setText(
            'updated',
            'Last Updated: ' + new Date().toLocaleTimeString()
        );

        // SYSTEM HEALTH
        const services = $('services');

        if (services) {
            services.innerHTML = (dashboard.services || []).map(service => `
                <div class="service">
                    <b>${escapeHtml(service.name)}</b>

                    <strong class="${
                        service.status === 'HEALTHY' ? 'healthy' : 'failed'
                    }">
                        ● ${
                            service.status === 'HEALTHY'
                                ? 'Healthy'
                                : 'Unhealthy'
                        }
                    </strong>

                    <span>CPU: ${Number(service.cpu || 0)}%</span>

                    <div class="meter">
                        <i style="width:${Math.min(
                            Number(service.cpu || 0), 100
                        )}%"></i>
                    </div>
                </div>
            `).join('');
        }

        renderOrders(orders);
        renderAllOrders(orders);
        renderProducts(products);
        fillProductSelect(products);
        drawChart(orders.length);

    } catch (error) {
        showToast('Could not load dashboard: ' + error.message);
    }
}


// ==============================
// RECENT ORDERS
// ==============================

function renderOrders(items) {
    const body = $('ordersTable');

    if (!body) return;

    if (!items.length) {
        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    No orders yet. Place a test order below.
                </td>
            </tr>
        `;
        return;
    }

    body.innerHTML = items.slice(0, 5).map(order => `
        <tr>
            <td>#ORD${String(order.id).padStart(4, '0')}</td>

            <td>
                ${escapeHtml(
                    order.productName ||
                    order.product?.name ||
                    'Product'
                )}
            </td>

            <td>customer${escapeHtml(order.id)}</td>

            <td>
                <span class="status ${statusClass(order.status)}">
                    ${escapeHtml(order.status || 'Processing')}
                </span>
            </td>

            <td>${timeLabel(order.createdAt || order.orderDate)}</td>
        </tr>
    `).join('');
}


// ==============================
// ALL ORDERS PAGE
// ==============================

function renderAllOrders(items) {
    const body = $('allOrdersTable');

    if (!body) return;

    if (!items.length) {
        body.innerHTML = `
            <tr>
                <td colspan="6" class="empty">
                    No orders found. Place a test order to see it here.
                </td>
            </tr>
        `;
        return;
    }

    body.innerHTML = items.map(order => {
        const id = order.id ?? '-';

        const product =
            order.productName ||
            order.product?.name ||
            'Product';

        const quantity = order.quantity ?? '-';

        const amount =
            order.totalAmount ??
            order.amount ??
            order.orderAmount ??
            null;

        const status = order.status || 'Processing';

        const date =
            order.createdAt ||
            order.orderDate ||
            order.createdOn;

        return `
            <tr>
                <td>#ORD${String(id).padStart(4, '0')}</td>

                <td>${escapeHtml(product)}</td>

                <td>${escapeHtml(quantity)}</td>

                <td>
                    ${
                        amount !== null
                            ? '₹' + Number(amount).toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            })
                            : '-'
                    }
                </td>

                <td>
                    <span class="status ${statusClass(status)}">
                        ${escapeHtml(status)}
                    </span>
                </td>

                <td>${date ? timeLabel(date) : '-'}</td>
            </tr>
        `;
    }).join('');
}


// ==============================
// PRODUCTS DISPLAY
// ==============================

function renderProducts(items) {
    const productList = $('productList');

    if (!productList) return;

    if (!items.length) {
        productList.innerHTML = `
            <p class="empty">
                No products available.
                Click + Add Product to create your first product.
            </p>
        `;
        return;
    }

    productList.innerHTML = items.map(product => `
        <div class="product-item">
            <div>
                <b>${escapeHtml(product.name)}</b>
                <br>
                <small>
                    ₹${Number(product.price).toLocaleString('en-IN')}
                </small>
            </div>

            <small>
                Stock: <b>${Number(product.stock || 0)}</b>
            </small>

            <div>
                <button
                    type="button"
                    onclick="editProduct(${Number(product.id)})">
                    Edit
                </button>

                <button
                    type="button"
                    onclick="deleteProduct(${Number(product.id)})">
                    Delete
                </button>
            </div>
        </div>
    `).join('');
}


// ==============================
// PAYMENTS MANAGEMENT
// ==============================

async function loadPayments() {
    const body = $('paymentsTable');

    if (!body) return;

    body.innerHTML = `
        <tr>
            <td colspan="5" class="empty">Loading payments...</td>
        </tr>
    `;

    try {
        const result = await request(API + '/payments');

        payments = Array.isArray(result)
            ? result
            : (result.payments || result.content || []);

        renderPayments(payments);

    } catch (error) {
        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    Could not load payments:
                    ${escapeHtml(error.message)}.
                    Check GET /api/payments in your backend.
                </td>
            </tr>
        `;
    }
}


function renderPayments(items) {
    const body = $('paymentsTable');

    if (!body) return;

    if (!items.length) {
        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    No payment records found.
                </td>
            </tr>
        `;
        return;
    }

    body.innerHTML = items.map(payment => {
        const paymentId = payment.paymentId ?? payment.id ?? '-';
        const orderId = payment.orderId ?? payment.order?.id ?? '-';

        const amount =
            payment.amount ??
            payment.totalAmount ??
            payment.order?.totalAmount ??
            0;

        const status =
            payment.paymentStatus ||
            payment.status ||
            'Unknown';

        const method =
            payment.paymentMethod ||
            payment.method ||
            '-';

        return `
            <tr>
                <td>${escapeHtml(paymentId)}</td>
                <td>${escapeHtml(orderId)}</td>

                <td>
                    ₹${Number(amount).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })}
                </td>

                <td>
                    <span class="status ${statusClass(status)}">
                        ${escapeHtml(status)}
                    </span>
                </td>

                <td>${escapeHtml(method)}</td>
            </tr>
        `;
    }).join('');
}


// ==============================
// SYSTEM MONITORING
// ==============================

async function loadMonitoring() {
    const services = $('monitorServices');

    if (!services) return;

    try {
        const data = await request(API + '/monitoring');

        setText('monitorStatus', data.status || 'UNKNOWN');
        setText('monitorOrders', data.totalOrders ?? 0);

        setText(
            'monitorMemory',
            Number(data.memoryUsedMB || 0) + ' MB'
        );

        const seconds = Number(data.uptimeSeconds || 0);

        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const remainingSeconds = seconds % 60;

        setText(
            'monitorUptime',
            hours + 'h ' + minutes + 'm ' + remainingSeconds + 's'
        );

        services.innerHTML = (data.services || []).map(service => `
            <div class="service">
                <b>${escapeHtml(service.name)}</b>

                <strong class="${
                    service.status === 'HEALTHY' ? 'healthy' : 'failed'
                }">
                    ● ${escapeHtml(service.status)}
                </strong>
            </div>
        `).join('');

        setText(
            'monitorUpdated',
            'Last checked: ' + timeLabel(data.checkedAt)
        );

    } catch (error) {
        setText('monitorStatus', 'ERROR');

        services.innerHTML = `
            <p class="empty">
                Monitoring error: ${escapeHtml(error.message)}
            </p>
        `;

        setText('monitorUpdated', 'Monitoring unavailable.');
    }
}


// ==============================
// APPLICATION LOGS
// ==============================

async function loadLogs() {
    const body = $('logsTable');

    if (!body) return;

    body.innerHTML = `
        <tr>
            <td colspan="5" class="empty">Loading logs...</td>
        </tr>
    `;

    try {
        const result = await request(API + '/logs');

        applicationLogs = Array.isArray(result)
            ? result
            : (result.logs || result.content || []);

        renderLogs();

        setText(
            'logsMessage',
            applicationLogs.length + ' log records loaded.'
        );

    } catch (error) {
        applicationLogs = [];

        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    Could not load logs: ${escapeHtml(error.message)}
                </td>
            </tr>
        `;

        setText(
            'logsMessage',
            'Check whether GET /api/logs is available in your backend.'
        );
    }
}


// ==============================
// DISPLAY AND FILTER LOGS
// ==============================

function renderLogs() {
    const body = $('logsTable');

    if (!body) return;

    const searchText =
        ($('logSearch')?.value || '').toLowerCase().trim();

    const selectedLevel =
        $('logLevelFilter')?.value || 'ALL';

    const filteredLogs = applicationLogs.filter(log => {
        const level = String(log.level || '').toUpperCase();

        const matchesLevel =
            selectedLevel === 'ALL' ||
            level === selectedLevel;

        const searchableText = [
            log.id,
            log.level,
            log.event,
            log.message
        ].join(' ').toLowerCase();

        return matchesLevel && searchableText.includes(searchText);
    });

    if (!filteredLogs.length) {
        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    No matching logs found.
                </td>
            </tr>
        `;
        return;
    }

    body.innerHTML = filteredLogs.map(log => {
        const level = String(log.level || 'INFO').toUpperCase();

        const levelClass =
            level === 'ERROR' ? 'failed' :
            level === 'WARNING' ? 'processing' :
            'confirmed';

        return `
            <tr>
                <td>${escapeHtml(log.id ?? '-')}</td>

                <td>
                    <span class="status ${levelClass}">
                        ${escapeHtml(level)}
                    </span>
                </td>

                <td>${escapeHtml(log.event || '-')}</td>
                <td>${escapeHtml(log.message || '-')}</td>
                <td>${timeLabel(log.createdAt)}</td>
            </tr>
        `;
    }).join('');
}


// ==============================
// ADD PRODUCT
// ==============================

function openProductModal() {
    setText('productMessage', '');

    if ($('newProductName')) $('newProductName').value = '';
    if ($('newProductPrice')) $('newProductPrice').value = '';
    if ($('newProductStock')) $('newProductStock').value = '';

    $('productModal')?.classList.add('show');
}


function closeProductModal() {
    $('productModal')?.classList.remove('show');
}


async function addProduct() {
    const nameInput = $('newProductName');
    const priceInput = $('newProductPrice');
    const stockInput = $('newProductStock');

    if (!nameInput || !priceInput || !stockInput) {
        showToast('Product form elements are missing.');
        return;
    }

    const name = nameInput.value.trim();
    const price = Number(priceInput.value);
    const stock = Number(stockInput.value);

    if (
        !name ||
        !Number.isFinite(price) ||
        price <= 0 ||
        stockInput.value.trim() === '' ||
        !Number.isInteger(stock) ||
        stock < 0
    ) {
        setText('productMessage', 'Please enter valid product details.');
        return;
    }

    const saveButton = $('saveProduct');

    if (saveButton) saveButton.disabled = true;

    try {
        await request(API + '/products', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                price,
                stock
            })
        });

        closeProductModal();
        showToast('Product added successfully!');

        await refresh();

    } catch (error) {
        setText('productMessage', error.message);

    } finally {
        if (saveButton) saveButton.disabled = false;
    }
}


// ==============================
// EDIT PRODUCT
// ==============================

async function editProduct(id) {
    const product = products.find(
        item => Number(item.id) === Number(id)
    );

    if (!product) return;

    const name = prompt('Enter product name:', product.name);
    if (name === null) return;

    const price = prompt('Enter product price:', product.price);
    if (price === null) return;

    const stock = prompt('Enter product stock:', product.stock);
    if (stock === null) return;

    if (
        !name.trim() ||
        !Number.isFinite(Number(price)) ||
        Number(price) <= 0 ||
        !Number.isInteger(Number(stock)) ||
        Number(stock) < 0
    ) {
        showToast('Please enter valid product details.');
        return;
    }

    try {
        await request(API + '/products/' + id, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name.trim(),
                price: Number(price),
                stock: Number(stock)
            })
        });

        showToast('Product updated successfully!');
        await refresh();

    } catch (error) {
        showToast(error.message);
    }
}


// ==============================
// DELETE PRODUCT
// ==============================

async function deleteProduct(id) {
    const product = products.find(
        item => Number(item.id) === Number(id)
    );

    if (!product) return;

    if (!confirm('Delete ' + product.name + '?')) return;

    try {
        await request(API + '/products/' + id, {
            method: 'DELETE'
        });

        showToast('Product deleted successfully!');
        await refresh();

    } catch (error) {
        showToast(error.message);
    }
}


// ==============================
// PRODUCT DROPDOWN
// ==============================

function fillProductSelect(items) {
    const select = $('productSelect');

    if (!select) return;

    if (!items.length) {
        select.innerHTML = '<option value="">No products available</option>';
        return;
    }

    select.innerHTML = items.map(product => `
        <option value="${escapeHtml(product.id)}">
            ${escapeHtml(product.name)}
            — ₹${Number(product.price)}
            (stock ${Number(product.stock || 0)})
        </option>
    `).join('');
}


// ==============================
// HTML SECURITY
// ==============================

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character]));
}


// ==============================
// DASHBOARD CHART
// ==============================

function drawChart(orderCount) {
    const canvas = $('trendChart');

    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (!width || !height) return;

    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const pad = {
        l: 34,
        r: 10,
        t: 12,
        b: 24
    };

    const chartWidth = width - pad.l - pad.r;
    const chartHeight = height - pad.t - pad.b;

    ctx.font = '11px Segoe UI';
    ctx.strokeStyle = '#263b55';
    ctx.fillStyle = '#d7e2f1';
    ctx.lineWidth = 1;

    for (let i = 0; i <= 3; i++) {
        const y = pad.t + chartHeight * i / 3;

        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(width - pad.r, y);
        ctx.stroke();

        ctx.fillText((6 - i * 2) + 'k', 2, y + 4);
    }

    const values = [
        2, 2.1, 2.1, 2.7, 2.5, 2.9,
        3.1, 4.1, 4.1, 3.4, 3.5, 3.7,
        4.4, 5.2, 5.8, 5.1, 4.1, 3.6
    ];

    const max = 6;

    const points = values.map((value, index) => ({
        x: pad.l + index * chartWidth / (values.length - 1),
        y: pad.t + chartHeight - (value / max) * chartHeight
    }));

    const gradient = ctx.createLinearGradient(0, pad.t, 0, height);

    gradient.addColorStop(0, 'rgba(35,145,255,.38)');
    gradient.addColorStop(1, 'rgba(35,145,255,.02)');

    ctx.beginPath();

    points.forEach((point, index) => {
        index
            ? ctx.lineTo(point.x, point.y)
            : ctx.moveTo(point.x, point.y);
    });

    ctx.lineTo(points[points.length - 1].x, pad.t + chartHeight);
    ctx.lineTo(points[0].x, pad.t + chartHeight);
    ctx.closePath();

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();

    points.forEach((point, index) => {
        index
            ? ctx.lineTo(point.x, point.y)
            : ctx.moveTo(point.x, point.y);
    });

    ctx.strokeStyle = '#269bff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    points.forEach(point => {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#25a5ff';
        ctx.fill();
    });

    [
        '12AM',
        '4AM',
        '8AM',
        '12PM',
        '4PM',
        '8PM'
    ].forEach((label, index) => {
        ctx.fillText(
            label,
            pad.l + index * chartWidth / 5 - 12,
            height - 4
        );
    });
}


// ==============================
// TOAST NOTIFICATION
// ==============================

function showToast(message) {
    const toast = $('toast');

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3200);
}


// ==============================
// ADD PRODUCT EVENTS
// ==============================

$('addProduct')?.addEventListener('click', openProductModal);

$('saveProduct')?.addEventListener('click', addProduct);

$('closeProductModal')?.addEventListener(
    'click',
    closeProductModal
);

$('productModal')?.addEventListener('click', event => {
    if (event.target === $('productModal')) {
        closeProductModal();
    }
});


// ==============================
// PLACE ORDER POPUP
// ==============================

$('openOrder')?.addEventListener('click', () => {
    setText('formMessage', '');

    $('modal')?.classList.add('show');
});

$('closeModal')?.addEventListener('click', () => {
    $('modal')?.classList.remove('show');
});

$('modal')?.addEventListener('click', event => {
    if (event.target === $('modal')) {
        $('modal')?.classList.remove('show');
    }
});


// ==============================
// SUBMIT ORDER
// ==============================

$('submitOrder')?.addEventListener('click', async () => {
    const productSelect = $('productSelect');
    const quantityInput = $('quantity');
    const paymentInput = $('paymentResult');
    const submitButton = $('submitOrder');

    if (!productSelect || !quantityInput || !paymentInput) {
        showToast('Order form elements are missing.');
        return;
    }

    const productId = Number(productSelect.value);
    const quantity = Number(quantityInput.value);
    const paymentSuccess = paymentInput.value === 'true';

    if (
        !productId ||
        !Number.isInteger(quantity) ||
        quantity < 1
    ) {
        setText('formMessage', 'Choose a product and valid quantity.');
        return;
    }

    submitButton.disabled = true;

    try {
        const result = await request(API + '/orders', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json',
                'Idempotency-Key':
                    'web-' + Date.now() + '-' +
                    Math.random().toString(16).slice(2)
            },

            body: JSON.stringify({
                productId,
                quantity,
                paymentSuccess
            })
        });

        $('modal')?.classList.remove('show');

        showToast(
            'Order #' + result.id + ' successfully created!'
        );

        await refresh();
        await loadPayments();

    } catch (error) {
        setText('formMessage', error.message);

    } finally {
        submitButton.disabled = false;
    }
});


// ==============================
// HIDE ALL PAGES SAFELY
// ==============================

function hideAllPages() {
    const sections = [
        'allOrdersSection',
        'productsSection',
        'paymentsSection',
        'monitoringSection',
        'logsSection'
    ];

    sections.forEach(id => {
        const section = $(id);

        if (section) {
            section.style.display = 'none';
        }
    });

    showSection('.stats', 'none');
    showSection('.middle', 'none');
    showSection('.bottom', 'none');
}


// ==============================
// SHOW DASHBOARD
// ==============================

function showDashboard() {
    hideAllPages();

    showSection('.stats');
    showSection('.middle');
    showSection('.bottom');

    document.querySelectorAll('.nav').forEach(nav => {
        nav.classList.toggle(
            'active',
            nav.dataset.page === 'dashboard'
        );
    });

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });

    refresh();
}


// ==============================
// SIDEBAR NAVIGATION
// ==============================

document.querySelectorAll('[data-page]').forEach(link => {
    link.addEventListener('click', event => {
        event.preventDefault();

        const page = link.dataset.page;

        document.querySelectorAll('.nav').forEach(nav => {
            nav.classList.toggle(
                'active',
                nav.dataset.page === page
            );
        });

        if (page === 'dashboard') {
            showDashboard();
        }

        else if (
            page === 'products' ||
            page === 'inventory'
        ) {
            hideAllPages();

            showElement('productsSection');

            $('productsSection')?.scrollIntoView({
                behavior: 'smooth'
            });
        }

        else if (page === 'orders') {
            hideAllPages();

            showElement('allOrdersSection');

            $('allOrdersSection')?.scrollIntoView({
                behavior: 'smooth'
            });

            refresh();
        }

        else if (page === 'payments') {
            hideAllPages();

            showElement('paymentsSection');

            $('paymentsSection')?.scrollIntoView({
                behavior: 'smooth'
            });

            loadPayments();
        }

        else if (page === 'monitoring') {
            hideAllPages();

            showElement('monitoringSection');

            $('monitoringSection')?.scrollIntoView({
                behavior: 'smooth'
            });

            loadMonitoring();
        }

        else if (page === 'logs') {
            hideAllPages();

            showElement('logsSection');

            $('logsSection')?.scrollIntoView({
                behavior: 'smooth'
            });

            loadLogs();
        }

        else {
            showToast(
                page.charAt(0).toUpperCase() +
                page.slice(1) +
                ' page is not configured yet.'
            );
        }
    });
});


// ==============================
// VIEW ALL ORDERS LINK
// ==============================

document.querySelector('.view-link')
    ?.addEventListener('click', event => {
        event.preventDefault();

        document.querySelector('[data-page="orders"]')?.click();
    });


// ==============================
// REFRESH BUTTONS
// ==============================

$('refreshPayments')?.addEventListener('click', loadPayments);
$('refreshOrders')?.addEventListener('click', refresh);
$('refreshMonitoring')?.addEventListener('click', loadMonitoring);
$('refreshLogs')?.addEventListener('click', loadLogs);


// ==============================
// LOG SEARCH AND FILTER
// ==============================

$('logSearch')?.addEventListener('input', renderLogs);
$('logLevelFilter')?.addEventListener('change', renderLogs);


// ==============================
// WINDOW RESIZE
// ==============================

window.addEventListener('resize', () => {
    drawChart(orders.length);
});


// ==============================
// INITIAL LOADING
// ==============================

refresh();


// AUTO REFRESH DASHBOARD EVERY 5 SECONDS

setInterval(refresh, 5000);


// AUTO REFRESH MONITORING EVERY 5 SECONDS

setInterval(() => {
    if ($('monitoringSection')?.style.display === 'block') {
        loadMonitoring();
    }
}, 5000);


// AUTO REFRESH LOGS EVERY 10 SECONDS

setInterval(() => {
    if ($('logsSection')?.style.display === 'block') {
        loadLogs();
    }
}, 10000);


// ==============================
// ACCOUNT PROFILE DROPDOWN
// ==============================

const profileButton = $('profileButton');
const profileMenu = $('profileMenu');

profileButton?.addEventListener('click', event => {
    event.stopPropagation();

    profileMenu?.classList.toggle('show');
});

profileMenu?.addEventListener('click', event => {
    event.stopPropagation();
});

document.addEventListener('click', event => {
    if (
        profileMenu &&
        !profileMenu.contains(event.target) &&
        !profileButton?.contains(event.target)
    ) {
        profileMenu.classList.remove('show');
    }
});


// ==============================
// LOGOUT FUNCTION
// ==============================

function logoutDashboard() {
    const confirmed = confirm('Are you sure you want to logout?');

    if (!confirmed) return;

    profileMenu?.classList.remove('show');

    hideAllPages();

    const sidebar = document.querySelector('.sidebar');
    const topbar = document.querySelector('.topbar');
    const logoutScreen = $('logoutScreen');

    if (sidebar) sidebar.style.display = 'none';
    if (topbar) topbar.style.display = 'none';

    if (logoutScreen) {
        logoutScreen.classList.add('show');
    } else {
        showToast('Logout screen not found. Check index.html.');
    }
}


// SIDEBAR LOGOUT BUTTON

$('logoutButton')?.addEventListener(
    'click',
    logoutDashboard
);


// PROFILE DROPDOWN LOGOUT BUTTON

$('profileLogout')?.addEventListener(
    'click',
    logoutDashboard
);


// ==============================
// RETURN TO DASHBOARD
// ==============================

$('returnDashboard')?.addEventListener('click', () => {
    $('logoutScreen')?.classList.remove('show');

    const sidebar = document.querySelector('.sidebar');
    const topbar = document.querySelector('.topbar');

    if (sidebar) sidebar.style.display = '';
    if (topbar) topbar.style.display = '';

    showDashboard();
});
