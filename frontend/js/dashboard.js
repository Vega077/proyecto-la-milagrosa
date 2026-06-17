// ============================================================
// La Milagrosa - Dashboard JS completo
// ============================================================

let currentSection = 'inicio';
let currentUser = null;

// ============================================================
// TELÉFONO — países, dígitos exactos y utilidades
// ============================================================
const PHONE_COUNTRIES = [
    { code: '+57',  flag: '🇨🇴', name: 'Colombia',       digits: 10 },
    { code: '+58',  flag: '🇻🇪', name: 'Venezuela',      digits: 10 },
    { code: '+1',   flag: '🇺🇸', name: 'EE.UU./Canadá',  digits: 10 },
    { code: '+52',  flag: '🇲🇽', name: 'México',         digits: 10 },
    { code: '+34',  flag: '🇪🇸', name: 'España',         digits: 9  },
    { code: '+55',  flag: '🇧🇷', name: 'Brasil',         digits: 11 },
    { code: '+54',  flag: '🇦🇷', name: 'Argentina',      digits: 10 },
    { code: '+56',  flag: '🇨🇱', name: 'Chile',          digits: 9  },
    { code: '+51',  flag: '🇵🇪', name: 'Perú',           digits: 9  },
    { code: '+593', flag: '🇪🇨', name: 'Ecuador',        digits: 9  },
    { code: '+507', flag: '🇵🇦', name: 'Panamá',         digits: 8  },
    { code: '+591', flag: '🇧🇴', name: 'Bolivia',        digits: 8  },
    { code: '+595', flag: '🇵🇾', name: 'Paraguay',       digits: 9  },
    { code: '+598', flag: '🇺🇾', name: 'Uruguay',        digits: 8  },
];

function phoneSelectOptionsHTML(selectedCode = '+57') {
    return PHONE_COUNTRIES.map(c =>
        `<option value="${c.code}" data-digits="${c.digits}" ${c.code === selectedCode ? 'selected' : ''}>${c.flag} ${c.code} — ${c.name}</option>`
    ).join('');
}

function phoneInputHTML(baseId, storedValue = '') {
    const parsed = parseStoredPhone(storedValue);
    const country = PHONE_COUNTRIES.find(c => c.code === parsed.code) || PHONE_COUNTRIES[0];
    return `
        <div class="phone-input-wrap">
            <select class="phone-country-select" id="${baseId}Country"
                    onchange="onPhoneCountryChange('${baseId}')">
                ${phoneSelectOptionsHTML(parsed.code)}
            </select>
            <div class="phone-number-field">
                <input type="tel" class="phone-number-input" id="${baseId}Number"
                       value="${escHtml(parsed.number)}"
                       placeholder="${'0'.repeat(country.digits)}"
                       maxlength="${country.digits}"
                       oninput="validatePhoneInput('${baseId}')">
                <span class="phone-digit-hint" id="${baseId}Hint"
                      style="color:${parsed.number.length === country.digits && parsed.number.length > 0 ? '#4caf50' : 'var(--color-gray)'};">
                    ${parsed.number.length}/${country.digits}
                </span>
            </div>
        </div>
        <p class="phone-validation-msg" id="${baseId}Msg" style="display:none;"></p>`;
}

function parseStoredPhone(stored = '') {
    if (!stored) return { code: '+57', number: '' };
    const s = stored.trim();
    // Try longest code first to avoid '+1' matching '+593'
    const sorted = [...PHONE_COUNTRIES].sort((a, b) => b.code.length - a.code.length);
    for (const c of sorted) {
        if (s.startsWith(c.code + ' ')) return { code: c.code, number: s.slice(c.code.length + 1) };
        if (s.startsWith(c.code))       return { code: c.code, number: s.slice(c.code.length) };
    }
    return { code: '+57', number: s };
}

function getPhoneValue(baseId) {
    const sel = document.getElementById(`${baseId}Country`);
    const inp = document.getElementById(`${baseId}Number`);
    if (!sel || !inp) return '';
    const number = inp.value.replace(/\D/g, '');
    return number ? `${sel.value} ${number}` : '';
}

function setPhoneValue(baseId, storedValue) {
    const parsed = parseStoredPhone(storedValue);
    const selEl  = document.getElementById(`${baseId}Country`);
    const inpEl  = document.getElementById(`${baseId}Number`);
    if (selEl) selEl.value = parsed.code;
    if (inpEl) inpEl.value = parsed.number;
    onPhoneCountryChange(baseId);
}

function onPhoneCountryChange(baseId) {
    const sel = document.getElementById(`${baseId}Country`);
    const inp = document.getElementById(`${baseId}Number`);
    if (!sel || !inp) return;
    const country = PHONE_COUNTRIES.find(c => c.code === sel.value) || PHONE_COUNTRIES[0];
    inp.maxLength   = country.digits;
    inp.placeholder = '0'.repeat(country.digits);
    inp.value       = inp.value.replace(/\D/g, '').slice(0, country.digits);
    validatePhoneInput(baseId);
}

function validatePhoneInput(baseId) {
    const sel   = document.getElementById(`${baseId}Country`);
    const inp   = document.getElementById(`${baseId}Number`);
    const hint  = document.getElementById(`${baseId}Hint`);
    const msg   = document.getElementById(`${baseId}Msg`);
    if (!sel || !inp) return true;

    const country = PHONE_COUNTRIES.find(c => c.code === sel.value) || PHONE_COUNTRIES[0];
    inp.value = inp.value.replace(/\D/g, '').slice(0, country.digits);
    const len = inp.value.length;

    if (hint) {
        hint.textContent = `${len}/${country.digits}`;
        hint.style.color = len === 0 ? 'var(--color-gray)' : len === country.digits ? '#4caf50' : 'var(--color-gold)';
    }
    if (msg) {
        if (len === 0 || len === country.digits) {
            msg.style.display = 'none';
            inp.style.borderColor = len === country.digits && len > 0 ? '#4caf50' : '';
        } else {
            msg.textContent = `${country.flag} ${country.name} requiere exactamente ${country.digits} dígitos (llevas ${len})`;
            msg.style.display = 'block';
            inp.style.borderColor = 'var(--color-red)';
        }
    }
    return len === 0 || len === country.digits;
}

function isPhoneValid(baseId) {
    const sel = document.getElementById(`${baseId}Country`);
    const inp = document.getElementById(`${baseId}Number`);
    if (!sel || !inp) return true;
    const len = inp.value.replace(/\D/g, '').length;
    if (len === 0) return true;
    const country = PHONE_COUNTRIES.find(c => c.code === sel.value) || PHONE_COUNTRIES[0];
    return len === country.digits;
}

// ============================================================
// VALIDACIONES DE CAMPO — email, nombre, edad
// ============================================================
function validateEmailFormat(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function attachEmailValidator(inputId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    const indicator = document.createElement('p');
    indicator.className = 'field-indicator';
    inp.parentNode.insertBefore(indicator, inp.nextSibling);
    inp.addEventListener('input', () => {
        const val = inp.value.trim();
        if (!val) { indicator.textContent = ''; inp.style.borderColor = ''; return; }
        const ok = validateEmailFormat(val);
        indicator.textContent = ok ? '✓ Correo válido' : '✗ Formato inválido  (ej: usuario@dominio.com)';
        indicator.style.color = ok ? '#4caf50' : 'var(--color-red)';
        inp.style.borderColor  = ok ? '#4caf50' : 'var(--color-red)';
    });
}

function attachCharCounter(inputId, max = 50) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.maxLength = max;
    const counter = document.createElement('p');
    counter.className = 'char-counter';
    inp.parentNode.insertBefore(counter, inp.nextSibling);
    const update = () => {
        const len = inp.value.length;
        counter.textContent = `${len} / ${max} caracteres`;
        counter.style.color = len >= max ? 'var(--color-red)' : len >= max * 0.85 ? '#ff9800' : 'var(--color-gray)';
    };
    inp.addEventListener('input', update);
    update();
}

function validateAge(val) {
    if (!val && val !== 0) return true;
    const n = parseInt(val);
    return !isNaN(n) && n >= 15 && n <= 100;
}
let modalSaveHandler = () => {};
let inventarioFilter = '';
let currentInvTab = 'stock';
let allStock = [];
let pedidoFilter = '';
let pedidoSearch = '';
let ventaSearch = '';
let facturaFilter = 'pendiente';
let facturaSearch = '';
let _facturaInterval = null;
let _factTimerInterval = null;
let allInventario = [];
let allPedidos = [];
let allVentas = [];
window._recentMesas = { sala1: [], sala2: [], terraza: [] };
let allFacturas = [];
let chartVentas = null;
let chartView = 'semanal';
let _lastVentasPorDia = [];
let chartPedidos = null;
let chartProductos = null;

// ============================================================
// INIT
// ============================================================
// Interceptor global: redirige al login en 401 y muestra toast en 403
(function () {
    const _fetch = window.fetch;
    window.fetch = async function (...args) {
        const res = await _fetch(...args);
        if (res.status === 401 && !args[0].toString().includes('/api/auth/')) {
            window.location.href = '/login';
        }
        if (res.status === 403) {
            const clone = res.clone();
            clone.json().then(d => showToast(d.error || 'Acceso denegado.', 'error')).catch(() => {});
        }
        return res;
    };
})();

document.addEventListener('DOMContentLoaded', () => {
    setTheme('dark');
    checkAuth();
    initSidebar();
    initNavigation();
    setDefaultDates();
    document.getElementById('refreshBtn').addEventListener('click', () => loadSection(currentSection));
    // Fix: modalSaveHandler es let, no accesible desde onclick inline → event listener
    document.getElementById('modalSaveBtn').addEventListener('click', () => modalSaveHandler());
});

function setDefaultDates() {
    const today = new Date().toISOString().split('T')[0];
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toISOString().split('T')[0];
    const el = (id) => document.getElementById(id);
    if (el('ventaFechaInicio')) el('ventaFechaInicio').value = firstOfMonth;
    if (el('ventaFechaFin')) el('ventaFechaFin').value = today;
    if (el('statInicio')) el('statInicio').value = firstOfMonth;
    if (el('statFin')) el('statFin').value = today;
}

// ============================================================
// AUTH
// ============================================================
async function checkAuth() {
    try {
        const res = await fetch('/api/auth/check');
        const data = await res.json();
        if (!data.autenticado) { window.location.href = '/login'; return; }
        currentUser = data.usuario;
        document.getElementById('userName').textContent = data.usuario.nombre;
        applySidebarRol(data.usuario.rol, data.usuario.nombre);
        // Show admin-only nav items (administrador + superadmin)
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = isAdmin() ? '' : 'none';
        });
        // Show cajero-only nav items (administrador, superadmin y cajero)
        document.querySelectorAll('.cajero-only').forEach(el => {
            el.style.display = (isAdmin() || currentUser?.rol === 'cajero') ? '' : 'none';
        });
        // Load photo for sidebar avatar in background
        fetch(`/api/usuarios/${data.usuario.id}`)
            .then(r => r.json())
            .then(u => { if (u.foto_perfil) updateProfileAvatar(u.nombre, u.foto_perfil); })
            .catch(() => {});
        initA11y();
        initInactivityTimer();
        loadSection('inicio');
    } catch (e) {
        window.location.href = '/login';
    }
}

// ============================================================
// NAVEGACIÓN
// ============================================================
function initNavigation() {
    document.querySelectorAll('.sidebar-nav-item[data-section]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.getAttribute('data-section');
            navigateTo(section);
            if (window.innerWidth <= 1024) {
                document.getElementById('sidebar').classList.remove('open');
                document.getElementById('sidebarOverlay').classList.remove('active');
            }
        });
    });

    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        confirmarLogout();
    });
}

function navigateTo(section) {
    document.querySelectorAll('.sidebar-nav-item[data-section]').forEach(i => i.classList.remove('active'));
    const navItem = document.querySelector(`.sidebar-nav-item[data-section="${section}"]`);
    if (navItem) navItem.classList.add('active');
    document.querySelectorAll('.section-content').forEach(s => s.style.display = 'none');
    const sectionEl = document.getElementById(`section-${section}`);
    if (sectionEl) sectionEl.style.display = 'block';
    currentSection = section;
    const titles = {
        inicio: ['Inicio', 'Bienvenido al sistema de gestión'],
        usuarios: ['Usuarios', 'Gestión de usuarios del sistema'],
        productos: ['Productos', 'Catálogo de productos'],
        inventario: ['Inventario', 'Control de stock y movimientos'],
        pedidos: ['Pedidos', 'Gestión de pedidos'],
        cocina:  ['Cocina', 'Vista en tiempo real para el equipo de cocina'],
        ventas:  ['Ventas', 'Registro de ventas'],
        facturacion: ['Facturación', 'Pedidos activos pendientes de cobro · la jornada se reinicia a las 02:00 AM'],
        estadisticas: ['Estadísticas', 'Reportes y análisis del negocio'],
        configuracion: ['Configuración', 'Ajustes del sistema y perfil'],
        empleados: ['Empleados', 'Registro y fichas laborales'],
        auditoria: ['Auditoría', 'Historial de acciones del sistema'],
        mesas:     ['Mesas', 'Estado en tiempo real de las mesas del restaurante']
    };
    const [title, subtitle] = titles[section] || ['', ''];
    document.getElementById('pageTitle').textContent = title;
    document.getElementById('pageSubtitle').textContent = subtitle;
    loadSection(section);
}

async function loadSection(section) {
    if (currentSection === 'cocina'      && section !== 'cocina')      stopCocinaAutoRefresh();
    if (currentSection === 'facturacion' && section !== 'facturacion') stopFacturacionAutoRefresh();
    if (currentSection === 'mesas'       && section !== 'mesas')       stopMesasAutoRefresh();
    switch (section) {
        case 'inicio':        await loadInicio(); break;
        case 'usuarios':      await loadUsuarios(); break;
        case 'productos':     await loadProductos(); break;
        case 'inventario':    await loadInventario(); break;
        case 'pedidos':       await loadPedidos(); break;
        case 'cocina':        await loadCocina(); initCocinaAutoRefresh(); break;
        case 'mesas':         await loadMesas(); initMesasAutoRefresh(); break;
        case 'ventas':        await loadVentas(); break;
        case 'facturacion':   await loadFacturacion(); initFacturacionAutoRefresh(); break;
        case 'estadisticas':  await loadEstadisticas(); break;
        case 'configuracion': loadConfiguracion(); break;
        case 'empleados':     await loadEmpleados(); break;
        case 'proveedores':   await loadProveedores(); break;
        case 'auditoria':     await loadAuditoria(1); break;
    }
}

// ============================================================
// SIDEBAR
// ============================================================
function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    document.getElementById('mobileMenuToggle').addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('active');
    });
    overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
    });
}

// ============================================================
// INICIO
// ============================================================
async function loadInicio() {
    try {
        const [res, resStock, resP] = await Promise.all([
            fetch('/api/dashboard/stats'),
            fetch('/api/inventario/stock'),
            fetch('/api/pedidos?limit=5')
        ]);
        const data = await res.json();
        document.getElementById('ventasHoy').textContent    = formatCurrency(data.totalVentasHoy);
        document.getElementById('pedidosHoy').textContent   = data.pedidosHoy;
        document.getElementById('totalProductos').textContent = data.totalProductos;
        if (resStock.ok) {
            const stockData = await resStock.json();
            const alertas = (Array.isArray(stockData) ? stockData : []).filter(s => {
                const actual = parseFloat(s.stock_actual) || 0;
                const minimo = parseFloat(s.stock_minimo) || 0;
                return actual <= 0 || (minimo > 0 && actual <= minimo);
            });
            document.getElementById('stockBajo').textContent = alertas.length;
            renderMPStockBajoTable(alertas);
        } else {
            document.getElementById('stockBajo').textContent = data.productosBajoStock;
        }

        if (resP.ok) {
            const pedidos = await resP.json();
            renderRecentPedidos(pedidos.slice(0, 5));
        }
    } catch (e) {
        console.error('Error cargando inicio:', e);
    }
}

function renderMPStockBajoTable(alertas) {
    const tbody = document.getElementById('mpStockBajoTable');
    if (!tbody) return;
    if (!alertas.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted"><i class="fas fa-check-circle" style="color:#4caf50;margin-right:6px;"></i>Todo el inventario está en niveles normales</td></tr>';
        return;
    }
    tbody.innerHTML = alertas.map(s => {
        const actual = parseFloat(s.stock_actual) || 0;
        const minimo = parseFloat(s.stock_minimo) || 0;
        const critico = actual <= 0;
        return `
        <tr style="background:${critico ? 'rgba(196,30,58,0.05)' : 'rgba(255,152,0,0.04)'};">
            <td><strong>${escHtml(s.nombre)}</strong></td>
            <td style="color:var(--color-gray);">${s.unidad}</td>
            <td><strong style="color:${critico ? '#c41e3a' : '#ff9800'};">${actual} ${s.unidad}</strong></td>
            <td style="color:var(--color-gray);">${minimo > 0 ? minimo + ' ' + s.unidad : '—'}</td>
            <td><span class="badge ${critico ? 'badge-danger' : ''}" style="${!critico ? 'background:rgba(255,152,0,0.15);color:#ff9800;border:1px solid rgba(255,152,0,0.3);' : ''}">
                <i class="fas fa-${critico ? 'times' : 'exclamation'}-circle"></i> ${critico ? 'AGOTADO' : 'BAJO'}
            </span></td>
        </tr>`;
    }).join('');
}

function renderRecentPedidos(pedidos) {
    const tbody = document.getElementById('recentPedidosTable');
    if (!pedidos.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Sin pedidos recientes</td></tr>';
        return;
    }
    tbody.innerHTML = pedidos.map(p => `
        <tr>
            <td>#${p.id}</td>
            <td>${p.cliente}</td>
            <td>${badgeEstadoPedido(p.estado)}</td>
            <td>${formatCurrency(p.total)}</td>
            <td>${formatDate(p.fecha)}</td>
        </tr>`).join('');
}

// ============================================================
// USUARIOS
// ============================================================
let _usuariosDebounceTimer = null;

function onUsuarioSearch() {
    clearTimeout(_usuariosDebounceTimer);
    _usuariosDebounceTimer = setTimeout(() => {
        const q   = (document.getElementById('searchUsuarios')?.value || '').trim();
        const rol = document.getElementById('filterRolUsuarios')?.value || '';
        loadUsuarios(q, rol);
    }, 300);
}

async function loadUsuarios(q = '', rol = '') {
    try {
        const params = new URLSearchParams();
        if (q)   params.append('q', q);
        if (rol) params.append('rol', rol);
        const qs = params.toString();
        const res = await fetch('/api/usuarios' + (qs ? '?' + qs : ''));
        const data = await res.json();
        const tbody = document.getElementById('bodyUsuarios');
        if (!data.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay usuarios registrados</td></tr>';
            return;
        }
        tbody.innerHTML = data.map(u => {
            const esSuperAdmin   = u.rol === 'superadmin';
            const esAdmin        = u.rol === 'administrador';
            const puedeEditar    = isSuperAdmin() || (!esSuperAdmin && !esAdmin);
            const puedeEliminar  = isSuperAdmin() ? !esSuperAdmin : (!esSuperAdmin && !esAdmin);
            return `
            <tr${esSuperAdmin ? ' style="background:rgba(212,175,55,0.04);"' : ''}>
                <td>${u.id}</td>
                <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                        ${esSuperAdmin ? '<i class="fas fa-crown" style="color:var(--color-gold);font-size:13px;flex-shrink:0;" title="Super Administrador"></i>' : ''}
                        <div>
                            <strong>${escHtml(u.nombre)}</strong>
                            ${esSuperAdmin ? '<br><span class="superadmin-owner-label">Propietario del negocio</span>' : ''}
                        </div>
                    </div>
                </td>
                <td>${escHtml(u.correo)}</td>
                <td>${badgeRol(u.rol)}</td>
                <td>${formatDate(u.created_at)}</td>
                <td class="actions-cell">
                    ${puedeEditar
                        ? `<button class="btn-action btn-edit" onclick="openEditUsuario(${u.id})" title="Editar"><i class="fas fa-edit"></i></button>`
                        : '<span title="Sin permiso" style="opacity:0.3;padding:0 6px;"><i class="fas fa-lock"></i></span>'}
                    ${puedeEliminar
                        ? `<button class="btn-action btn-delete" onclick="confirmDelete('usuario', ${u.id}, '${escHtml(u.nombre)}')" title="Eliminar"><i class="fas fa-trash"></i></button>`
                        : ''}
                </td>
            </tr>`;
        }).join('');
    } catch (e) {
        showToast('Error al cargar usuarios', 'error');
    }
}

function openCreateUsuario() {
    document.getElementById('modalTitle').textContent = 'Nuevo Usuario';
    document.getElementById('modalBody').innerHTML = `
        <div class="form-group">
            <label class="form-label">Nombre Completo *</label>
            <input type="text" class="form-input" id="fNombre" placeholder="Ej: Juan Pérez" maxlength="50">
        </div>
        <div class="form-group">
            <label class="form-label">Correo Electrónico *</label>
            <input type="email" class="form-input" id="fCorreo" placeholder="juan@ejemplo.com">
        </div>
        <div class="form-group">
            <label class="form-label">Contraseña *</label>
            <input type="password" class="form-input" id="fPassword" placeholder="Mínimo 6 caracteres">
        </div>
        <div class="form-group">
            <label class="form-label">Rol *</label>
            <select class="form-select" id="fRol">
                ${rolOptionsHTML()}
            </select>
        </div>`;
    attachCharCounter('fNombre', 50);
    attachEmailValidator('fCorreo');
    modalSaveHandler = saveCreateUsuario;
    openModal();
}

async function saveCreateUsuario() {
    const body = {
        nombre: document.getElementById('fNombre').value.trim(),
        correo: document.getElementById('fCorreo').value.trim(),
        contraseña: document.getElementById('fPassword').value,
        rol: document.getElementById('fRol').value
    };
    if (!body.nombre || !body.correo || !body.contraseña) {
        showToast('Completa todos los campos requeridos', 'error'); return;
    }
    if (body.nombre.length > 50) { showToast('El nombre no puede superar 50 caracteres', 'error'); return; }
    if (!validateEmailFormat(body.correo)) { showToast('El correo electrónico no tiene un formato válido', 'error'); return; }
    try {
        const res = await fetch('/api/usuarios', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al crear usuario', 'error'); return; }
        showToast('Usuario creado exitosamente');
        closeModal();
        loadUsuarios();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

async function openEditUsuario(id) {
    try {
        const res = await fetch(`/api/usuarios/${id}`);
        const u = await res.json();
        document.getElementById('modalTitle').textContent = 'Editar Usuario';
        document.getElementById('modalBody').innerHTML = `
            <div class="form-group">
                <label class="form-label">Nombre Completo *</label>
                <input type="text" class="form-input" id="fNombre" value="${escHtml(u.nombre)}" maxlength="50">
            </div>
            <div class="form-group">
                <label class="form-label">Correo Electrónico *</label>
                <input type="email" class="form-input" id="fCorreo" value="${escHtml(u.correo)}">
            </div>
            <div class="form-group">
                <label class="form-label">Rol *</label>
                <select class="form-select" id="fRol" ${u.rol === 'superadmin' ? 'disabled' : ''}>
                    ${rolOptionsHTML(u.rol)}
                </select>
                ${u.rol === 'superadmin' ? '<p style="font-size:11px;color:var(--color-gray);margin-top:4px;"><i class="fas fa-lock"></i> El rol de super administrador no puede cambiarse.</p>' : ''}
            </div>`;
        attachCharCounter('fNombre', 50);
        attachEmailValidator('fCorreo');
        modalSaveHandler = () => saveEditUsuario(id);
        openModal();
    } catch (e) { showToast('Error al cargar usuario', 'error'); }
}

async function saveEditUsuario(id) {
    const body = {
        nombre: document.getElementById('fNombre').value.trim(),
        correo: document.getElementById('fCorreo').value.trim(),
        rol: document.getElementById('fRol').value
    };
    if (!body.nombre || !body.correo) { showToast('Completa todos los campos', 'error'); return; }
    try {
        const res = await fetch(`/api/usuarios/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al actualizar', 'error'); return; }
        showToast('Usuario actualizado exitosamente');
        closeModal();
        loadUsuarios();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

// ============================================================
// PRODUCTOS
// ============================================================
let _allProductos = [];
let _catFilter = '';

async function loadProductos() {
    try {
        const res = await fetch('/api/productos');
        _allProductos = await res.json();
        const activos = _allProductos.filter(p => p.activo !== 0);
        const cats    = new Set(activos.map(p => p.categoria).filter(Boolean));
        const precios = activos.map(p => parseFloat(p.precio) || 0);
        const promedio = precios.length ? precios.reduce((a, b) => a + b, 0) / precios.length : 0;
        document.getElementById('pTotalCount').textContent    = _allProductos.length;
        document.getElementById('pCategorias').textContent    = cats.size;
        document.getElementById('pPrecioPromedio').textContent = formatCurrency(promedio);
        document.getElementById('pActivosCount').textContent  = activos.length;
        renderProductos();
    } catch (e) { showToast('Error al cargar productos', 'error'); }
}

function renderProductos() {
    const grid      = document.getElementById('productosGrid');
    const searchVal = (document.getElementById('searchProductos').value || '').toLowerCase();
    const soloInact = _catFilter === '__inactivos';

    const filtered = _allProductos.filter(p => {
        const esActivo = p.activo !== 0;
        if (soloInact) return !esActivo;                                  // solo inactivos
        const matchCat = !_catFilter || (p.categoria || '').toLowerCase() === _catFilter;
        const matchSearch = !searchVal ||
            p.nombre.toLowerCase().includes(searchVal) ||
            (p.descripcion || '').toLowerCase().includes(searchVal) ||
            (p.categoria || '').toLowerCase().includes(searchVal);
        return matchCat && matchSearch;                                    // todos (activos e inactivos)
    });

    if (!filtered.length) {
        grid.innerHTML = `<div class="empty-state">
            <i class="fas fa-utensils"></i>
            <p>${soloInact ? 'No hay productos inactivos' : 'No se encontraron productos'}</p>
        </div>`;
        return;
    }
    grid.innerHTML = filtered.map(p => productCardHTML(p)).join('');
}

function filterProductos() { renderProductos(); }

function setCatFilter(btn, cat) {
    document.querySelectorAll('#catTabs .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    _catFilter = cat;
    renderProductos();
}

function productCardHTML(p) {
    const catMap = {
        'hamburguesa':    { icon: 'fa-hamburger',    color: '#d4af37', bg: 'rgba(212,175,55,0.12)'  },
        'bebida':         { icon: 'fa-glass-water',   color: '#2196f3', bg: 'rgba(33,150,243,0.12)'  },
        'acompanamiento': { icon: 'fa-french-fries',  color: '#ffc107', bg: 'rgba(255,193,7,0.12)'   },
        'postre':         { icon: 'fa-ice-cream',     color: '#e91e63', bg: 'rgba(233,30,99,0.12)'   },
        'otro':           { icon: 'fa-utensils',      color: '#9c27b0', bg: 'rgba(156,39,176,0.12)'  }
    };
    const c = catMap[(p.categoria || '').toLowerCase()] || { icon: 'fa-utensils', color: '#808080', bg: 'rgba(128,128,128,0.1)' };

    const esActivo = p.activo !== 0;
    return `
    <div class="product-card${esActivo ? '' : ' product-card--inactive'}" data-id="${p.id}" data-cat="${(p.categoria||'').toLowerCase()}">
        ${!esActivo ? `<div class="product-inactive-banner"><i class="fas fa-eye-slash"></i> Inactivo — no visible en pedidos</div>` : ''}
        <div class="product-card-img" style="background:${c.bg};">
            ${p.imagen
                ? `<img src="${escHtml(p.imagen)}" alt="${escHtml(p.nombre)}"
                        onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
                   <div class="product-img-icon" style="display:none;color:${c.color};"><i class="fas ${c.icon}"></i></div>`
                : `<div class="product-img-icon" style="color:${c.color};"><i class="fas ${c.icon}"></i></div>`
            }
        </div>
        <div class="product-card-body">
            <div class="product-card-meta">
                ${p.categoria ? `<span class="badge badge-info">${capitalize(p.categoria)}</span>` : ''}
            </div>
            <h3 class="product-name">${escHtml(p.nombre)}</h3>
            ${p.descripcion
                ? `<p class="product-desc">${escHtml(p.descripcion.length > 90 ? p.descripcion.substring(0,90)+'…' : p.descripcion)}</p>`
                : '<p class="product-desc product-desc--empty">Sin descripción</p>'}
            <div class="product-price" style="color:${c.color};">${formatCurrency(p.precio)}</div>
        </div>
        <div class="product-card-footer">
            ${esActivo
                ? `<button class="btn-card-toggle btn-card-toggle--off" onclick="toggleProductoActivo(${p.id}, false)" title="Desactivar producto">
                       <i class="fas fa-eye-slash"></i>
                   </button>`
                : `<button class="btn-card-toggle btn-card-toggle--on" onclick="toggleProductoActivo(${p.id}, true)" title="Activar producto">
                       <i class="fas fa-eye"></i> Activar
                   </button>`
            }
            <button class="btn-card-edit" onclick="openEditProducto(${p.id})">
                <i class="fas fa-edit"></i> ${esActivo ? 'Editar' : ''}
            </button>
            <button class="btn-card-delete" onclick="confirmDelete('producto', ${p.id}, '${escHtml(p.nombre)}')">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    </div>`;
}

async function toggleProductoActivo(id, activar) {
    const producto = _allProductos.find(p => p.id === id);
    const nombre   = producto?.nombre || 'este producto';
    const accion   = activar ? 'activar' : 'desactivar';
    document.getElementById('confirmMsg').innerHTML =
        `¿${capitalize(accion)} <strong style="color:var(--color-gold);">${escHtml(nombre)}</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">
             ${activar
                ? 'Volverá a aparecer en el formulario de pedidos.'
                : 'No aparecerá en el formulario de pedidos hasta que se reactive.'}
         </span>`;
    document.getElementById('confirmOkBtn').innerHTML =
        `<i class="fas fa-${activar ? 'eye' : 'eye-slash'}"></i> ${capitalize(accion)}`;
    document.getElementById('confirmOkBtn').className = activar ? 'btn btn-primary' : 'btn btn-danger';
    document.getElementById('confirmOkBtn').onclick = async () => {
        closeConfirm();
        try {
            const res  = await fetch(`/api/productos/${id}/activo`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ activo: activar })
            });
            const data = await res.json();
            if (!res.ok) { showToast(data.error || 'Error al cambiar estado', 'error'); return; }
            showToast(data.mensaje);
            await loadProductos();
        } catch (_) { showToast('Error de conexión', 'error'); }
    };
    document.getElementById('confirmModal').classList.add('active');
}

function openCreateProducto() {
    document.getElementById('modalTitle').textContent = 'Nuevo Producto';
    document.getElementById('modalBody').innerHTML = productFormHTML({});
    modalSaveHandler = saveCreateProducto;
    openModal();
}

function productFormHTML(p) {
    return `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            <div class="form-group">
                <label class="form-label">Nombre *</label>
                <input type="text" class="form-input" id="fNombre" value="${escHtml(p.nombre||'')}" placeholder="Nombre del producto">
            </div>
            <div class="form-group">
                <label class="form-label">Categoría</label>
                <select class="form-select" id="fCategoria">
                    <option value="">Sin categoría</option>
                    ${['hamburguesa','bebida','acompanamiento','postre','otro'].map(c =>
                        `<option value="${c}" ${(p.categoria||'').toLowerCase()===c?'selected':''}>${capitalize(c)}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Precio *</label>
                <input type="number" class="form-input" id="fPrecio" value="${p.precio||''}" placeholder="0.00" step="0.01" min="0">
            </div>
        </div>
        <input type="hidden" id="fStock" value="${p.stock !== undefined ? p.stock : 0}">
        <div class="form-group">
            <label class="form-label">Descripción</label>
            <textarea class="form-input" id="fDescripcion" rows="3" placeholder="Descripción del producto">${escHtml(p.descripcion||'')}</textarea>
        </div>
        <div class="form-group">
            <label class="form-label">URL de Imagen</label>
            <input type="text" class="form-input" id="fImagen" value="${escHtml(p.imagen||'')}" placeholder="https://...">
        </div>`;
}

async function saveCreateProducto() {
    const body = {
        nombre: document.getElementById('fNombre').value.trim(),
        descripcion: document.getElementById('fDescripcion').value.trim(),
        precio: parseFloat(document.getElementById('fPrecio').value),
        stock: parseInt(document.getElementById('fStock').value) || 0,
        categoria: document.getElementById('fCategoria').value,
        imagen: document.getElementById('fImagen').value.trim()
    };
    if (!body.nombre || isNaN(body.precio)) { showToast('Nombre y precio son requeridos', 'error'); return; }
    try {
        const res = await fetch('/api/productos', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al crear producto', 'error'); return; }
        showToast('Producto creado exitosamente');
        closeModal();
        loadProductos();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

async function openEditProducto(id) {
    try {
        const res = await fetch(`/api/productos/${id}`);
        const p = await res.json();
        document.getElementById('modalTitle').textContent = 'Editar Producto';
        document.getElementById('modalBody').innerHTML = productFormHTML(p);
        modalSaveHandler = () => saveEditProducto(id);
        openModal();
    } catch (e) { showToast('Error al cargar producto', 'error'); }
}

async function saveEditProducto(id) {
    const body = {
        nombre: document.getElementById('fNombre').value.trim(),
        descripcion: document.getElementById('fDescripcion').value.trim(),
        precio: parseFloat(document.getElementById('fPrecio').value),
        stock: parseInt(document.getElementById('fStock').value) || 0,
        categoria: document.getElementById('fCategoria').value,
        imagen: document.getElementById('fImagen').value.trim()
    };
    if (!body.nombre || isNaN(body.precio)) { showToast('Nombre y precio son requeridos', 'error'); return; }
    try {
        const res = await fetch(`/api/productos/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al actualizar', 'error'); return; }
        showToast('Producto actualizado exitosamente');
        closeModal();
        loadProductos();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

// ============================================================
// INVENTARIO
// ============================================================
function setInventarioTab(btn, tab) {
    document.querySelectorAll('[data-inv-tab]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentInvTab = tab;
    ['stock', 'movimientos', 'vencimientos'].forEach(t => {
        const el = document.getElementById(`inv-tab-${t}`);
        if (el) el.style.display = t === tab ? '' : 'none';
    });
    if (tab === 'vencimientos') loadVencimientos();
}

async function loadInventario() {
    try {
        const [resStock, resMov, resVenc] = await Promise.all([
            fetch('/api/inventario/stock'),
            fetch('/api/inventario'),
            fetch('/api/inventario/vencimientos?dias=14')
        ]);
        if (resStock.ok) {
            const sd = await resStock.json();
            allStock = Array.isArray(sd) ? sd : [];
        }
        if (resMov.ok) {
            const md = await resMov.json();
            allInventario = Array.isArray(md) ? md : [];
        }
        renderStock();
        renderInventario();
        // Movement stats
        const hoy = new Date().toISOString().split('T')[0];
        const hoyMovs = allInventario.filter(m => {
            if (!m.fecha) return false;
            const fs = typeof m.fecha === 'string' ? m.fecha : new Date(m.fecha).toISOString();
            return fs.startsWith(hoy);
        });
        document.getElementById('entradasHoy').textContent     = hoyMovs.filter(m => m.movimiento === 'entrada').length;
        document.getElementById('salidasHoy').textContent      = hoyMovs.filter(m => m.movimiento === 'salida').length;
        document.getElementById('totalMovimientos').textContent = allInventario.length;
        // Vencimientos badge
        if (resVenc.ok) {
            const vd = await resVenc.json();
            const badge = document.getElementById('vencimientosBadge');
            if (badge) {
                if (vd.length) { badge.textContent = vd.length; badge.style.display = 'inline'; }
                else badge.style.display = 'none';
            }
            if (currentInvTab === 'vencimientos') renderVencimientos(vd);
        }
    } catch (e) { showToast('Error al cargar inventario', 'error'); }
}

async function loadVencimientos() {
    try {
        const res = await fetch('/api/inventario/vencimientos?dias=14');
        if (!res.ok) return;
        renderVencimientos(await res.json());
    } catch (_) {}
}

function renderVencimientos(lista) {
    const tbody = document.getElementById('bodyVencimientos');
    if (!tbody) return;
    if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted"><i class="fas fa-check-circle" style="color:#4caf50;"></i> Sin ingredientes próximos a vencer en los próximos 14 días</td></tr>';
        return;
    }
    tbody.innerHTML = lista.map(v => {
        const dias = parseInt(v.dias_restantes);
        const color = dias <= 3 ? '#c41e3a' : dias <= 7 ? '#ff9800' : '#ffc107';
        const icon  = dias <= 3 ? 'fa-times-circle' : dias <= 7 ? 'fa-exclamation-triangle' : 'fa-clock';
        const fechaStr = v.fecha_vencimiento ? new Date(v.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-CO') : '—';
        return `<tr style="border-left:3px solid ${color};">
            <td><strong>${escHtml(v.materia_prima_nombre)}</strong><br><span style="font-size:11px;color:var(--color-gray);">${v.unidad}</span></td>
            <td>${parseFloat(v.cantidad)} ${escHtml(v.unidad)}</td>
            <td>${v.costo_unitario ? formatCurrency(v.costo_unitario) : '<span style="color:var(--color-gray);">—</span>'}</td>
            <td style="font-weight:600;">${fechaStr}</td>
            <td><span style="color:${color};font-weight:700;font-size:14px;"><i class="fas ${icon}"></i> ${dias} día${dias !== 1 ? 's' : ''}</span></td>
            <td>${v.proveedor_nombre ? escHtml(v.proveedor_nombre) : '<span style="color:var(--color-gray);">—</span>'}</td>
        </tr>`;
    }).join('');
}

function renderStock() {
    const tbody = document.getElementById('bodyStock');
    if (!tbody) return;
    if (!allStock.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Sin materias primas registradas. Registra un movimiento para comenzar.</td></tr>';
        ['stockTotalMP','stockOk','stockBajoCount','stockCritico'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = 0; });
        return;
    }
    let ok = 0, bajo = 0, critico = 0;
    tbody.innerHTML = allStock.map(s => {
        const actual = parseFloat(s.stock_actual) || 0;
        const minimo = parseFloat(s.stock_minimo) || 0;
        let estadoBadge, rowBg = '';
        if (actual <= 0) {
            estadoBadge = '<span class="badge badge-danger"><i class="fas fa-times-circle"></i> Crítico</span>';
            rowBg = 'background:rgba(196,30,58,0.06);';
            critico++;
        } else if (minimo > 0 && actual <= minimo) {
            estadoBadge = '<span class="badge" style="background:rgba(255,152,0,0.15);color:#ff9800;border:1px solid rgba(255,152,0,0.3);"><i class="fas fa-exclamation-triangle"></i> Bajo</span>';
            rowBg = 'background:rgba(255,152,0,0.04);';
            bajo++;
        } else {
            estadoBadge = '<span class="badge badge-success"><i class="fas fa-check-circle"></i> OK</span>';
            ok++;
        }
        const stockColor = actual <= 0 ? '#c41e3a' : (minimo > 0 && actual <= minimo) ? '#ff9800' : 'var(--color-gold)';
        const nombreSafe = escHtml(s.nombre).replace(/'/g, "\\'");
        return `
        <tr style="${rowBg}">
            <td><strong>${escHtml(s.nombre)}</strong></td>
            <td style="color:var(--color-gray);">${s.unidad}</td>
            <td style="color:#4caf50;font-weight:600;">+${parseFloat(s.total_entradas)}</td>
            <td style="color:#c41e3a;font-weight:600;">-${parseFloat(s.total_salidas)}</td>
            <td><strong style="font-size:16px;color:${stockColor};">${actual} <span style="font-size:12px;font-weight:400;color:var(--color-gray);">${s.unidad}</span></strong></td>
            <td>
                <div style="display:flex;align-items:center;gap:6px;">
                    <span style="color:var(--color-gray);font-size:13px;">${minimo > 0 ? minimo + ' ' + s.unidad : '—'}</span>
                    <button class="btn-action" onclick="editStockMinimo(${s.id},'${nombreSafe}',${minimo},'${s.unidad}')" title="Establecer mínimo"><i class="fas fa-sliders-h"></i></button>
                </div>
            </td>
            <td>${estadoBadge}</td>
        </tr>`;
    }).join('');
    document.getElementById('stockTotalMP').textContent  = allStock.length;
    document.getElementById('stockOk').textContent       = ok;
    document.getElementById('stockBajoCount').textContent = bajo;
    document.getElementById('stockCritico').textContent  = critico;
}

function editStockMinimo(id, nombre, actual, unidad) {
    document.getElementById('modalTitle').textContent = 'Establecer Stock Mínimo';
    document.getElementById('modalBody').innerHTML = `
        <p style="color:var(--color-gray);margin-bottom:16px;">
            Define el nivel mínimo de <strong>${escHtml(nombre)}</strong>. Cuando el stock baje de este nivel se mostrará una alerta en el inicio.
        </p>
        <div class="form-group">
            <label class="form-label">Stock Mínimo (${escHtml(unidad)})</label>
            <input type="number" class="form-input" id="fStockMinimo" value="${actual}" min="0" step="0.01" placeholder="0">
            <p style="font-size:12px;color:var(--color-gray);margin-top:4px;">Usa 0 para no definir un mínimo.</p>
        </div>`;
    modalSaveHandler = () => saveStockMinimo(id);
    openModal();
}

async function saveStockMinimo(id) {
    const valor = parseFloat(document.getElementById('fStockMinimo')?.value);
    if (isNaN(valor) || valor < 0) { showToast('Ingresa un valor válido', 'error'); return; }
    try {
        const res = await fetch(`/api/materias-primas/${id}/stock-minimo`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stock_minimo: valor })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al actualizar', 'error'); return; }
        showToast('Stock mínimo actualizado');
        closeModal();
        loadInventario();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

const MOTIVO_LABELS = {
    consumo: 'Consumo', merma: 'Merma', vencimiento: 'Vencimiento',
    devolucion: 'Devolución', ajuste: 'Ajuste', otro: 'Otro'
};

function renderInventario() {
    const filtered = inventarioFilter ? allInventario.filter(m => m.movimiento === inventarioFilter) : allInventario;
    const tbody = document.getElementById('bodyInventario');
    if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted">Sin movimientos registrados</td></tr>';
        return;
    }
    tbody.innerHTML = filtered.map(m => {
        const esEntrada = m.movimiento === 'entrada';
        // Info cell: proveedor for entradas, motivo for salidas
        let infoCell = '';
        if (esEntrada && m.proveedor_nombre) {
            infoCell = `<span style="color:var(--color-gold);font-size:12px;"><i class="fas fa-truck"></i> ${escHtml(m.proveedor_nombre)}</span>`;
        } else if (!esEntrada && m.motivo_tipo) {
            const mLabel = MOTIVO_LABELS[m.motivo_tipo] || m.motivo_tipo;
            infoCell = `<span class="badge badge-secondary" style="font-size:11px;">${mLabel}</span>`;
            if (m.descripcion) infoCell += `<br><span style="font-size:11px;color:var(--color-gray);">${escHtml(m.descripcion.length > 40 ? m.descripcion.substring(0,40)+'…' : m.descripcion)}</span>`;
        } else if (m.descripcion) {
            infoCell = `<span style="font-size:12px;color:var(--color-gray);">${escHtml(m.descripcion.length > 50 ? m.descripcion.substring(0,50)+'…' : m.descripcion)}</span>`;
        } else { infoCell = '<span style="color:var(--color-gray);">—</span>'; }

        // Vencimiento
        let vencCell = '<span style="color:var(--color-gray);">—</span>';
        if (m.fecha_vencimiento) {
            const dias = Math.ceil((new Date(m.fecha_vencimiento) - new Date()) / 86400000);
            const col  = dias <= 3 ? '#c41e3a' : dias <= 7 ? '#ff9800' : dias <= 14 ? '#ffc107' : '#4caf50';
            vencCell = `<span style="color:${col};font-size:12px;font-weight:600;">${new Date(m.fecha_vencimiento + 'T00:00:00').toLocaleDateString('es-CO')}<br><span style="font-weight:400;font-size:11px;">${dias}d</span></span>`;
        }

        return `<tr>
            <td style="color:var(--color-gray);font-size:12px;">${m.id}</td>
            <td><strong>${escHtml(m.materia_prima_nombre || m.producto_nombre || '—')}</strong></td>
            <td><span class="badge ${esEntrada ? 'badge-success' : 'badge-danger'}">
                <i class="fas fa-arrow-${esEntrada ? 'down' : 'up'}"></i> ${esEntrada ? 'Entrada' : 'Salida'}
            </span></td>
            <td><strong>${parseFloat(m.cantidad)}</strong> <span style="font-size:11px;color:var(--color-gray);">${m.materia_prima_unidad||''}</span></td>
            <td style="font-size:12px;">${m.costo_unitario != null ? formatCurrency(m.costo_unitario) : '<span style="color:var(--color-gray);">—</span>'}</td>
            <td style="font-size:13px;font-weight:600;color:${esEntrada ? '#4caf50' : '#c41e3a'};">${m.impacto_economico != null ? (esEntrada ? '+' : '-') + formatCurrency(Math.abs(m.impacto_economico)) : '<span style="color:var(--color-gray);font-weight:400;">—</span>'}</td>
            <td>${vencCell}</td>
            <td>${infoCell}</td>
            <td>${m.usuario_nombre
                ? `<div style="display:flex;align-items:center;gap:5px;"><div class="user-avatar" style="width:22px;height:22px;font-size:9px;flex-shrink:0;">${m.usuario_nombre.charAt(0).toUpperCase()}</div><span style="font-size:12px;">${escHtml(m.usuario_nombre)}</span></div>`
                : '<span style="color:var(--color-gray);">—</span>'}</td>
            <td style="font-size:12px;white-space:nowrap;">${formatDate(m.fecha)}</td>
        </tr>`;
    }).join('');
}

function setInventarioFilter(btn, filter) {
    document.querySelectorAll('#inv-tab-movimientos .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    inventarioFilter = filter;
    renderInventario();
}

// ============================================================
// INVENTARIO — ENTRADA DE COMPRA (multi-ítem)
// ============================================================
let _entradaItems   = [];
let _entradaItemCtr = 0;
const _UNIDADES = ['unidades','kg','g','litros','ml','porciones','paquetes','cajas'];

function _unidadOpts(sel = 'unidades') {
    return _UNIDADES.map(u => `<option value="${u}" ${u === sel ? 'selected' : ''}>${u}</option>`).join('');
}

function _materialesDatalist() {
    return `<datalist id="materialesList">${allStock.map(s => `<option value="${escHtml(s.nombre)}">`).join('')}</datalist>`;
}

async function openRegistrarEntrada() {
    _entradaItems   = [];
    _entradaItemCtr = 0;
    let proveedoresOpts = '<option value="">— Sin proveedor —</option>';
    try {
        const r = await fetch('/api/proveedores?activo=1');
        if (r.ok) (await r.json()).forEach(p => {
            proveedoresOpts += `<option value="${p.id}">${escHtml(p.nombre)}</option>`;
        });
    } catch (_) {}

    document.getElementById('modalTitle').textContent = '📥 Registrar Entrada de Compra';
    document.getElementById('modalContainer').classList.add('modal-lg');
    document.getElementById('modalBody').innerHTML = `
        ${_materialesDatalist()}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
            <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Proveedor <span style="color:var(--color-gray);font-weight:400;">(opcional)</span></label>
                <select class="form-select" id="fEntradaProveedor">${proveedoresOpts}</select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Notas <span style="color:var(--color-gray);font-weight:400;">(opcional)</span></label>
                <input type="text" class="form-input" id="fEntradaNotas" placeholder="Ej: Compra semanal, pedido especial...">
            </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <p style="font-size:11px;color:var(--color-gold);text-transform:uppercase;font-weight:700;letter-spacing:.8px;margin:0;">
                <i class="fas fa-list"></i> Ingredientes
            </p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="addEntradaItem()">
                <i class="fas fa-plus"></i> Agregar ingrediente
            </button>
        </div>
        <div id="entradaItemsContainer"></div>
        <div style="text-align:right;margin-top:12px;padding:10px 0;border-top:1px solid rgba(245,159,0,.2);">
            <span style="color:var(--color-gray);font-size:13px;">Costo total de la entrada: </span>
            <span id="entradaCostoTotal" style="color:var(--color-gold);font-size:18px;font-weight:700;">${formatCurrency(0)}</span>
        </div>`;
    renderEntradaItems();
    addEntradaItem(); // start with one row
    modalSaveHandler = saveEntrada;
    openModal();
}

function addEntradaItem() {
    const id = ++_entradaItemCtr;
    _entradaItems.push({ id, nombre: '', unidad: 'unidades', cantidad: 1, costo_unitario: 0, fecha_vencimiento: '' });
    renderEntradaItems();
    setTimeout(() => document.getElementById(`eiNombre_${id}`)?.focus(), 40);
}

function removeEntradaItem(id) {
    _entradaItems = _entradaItems.filter(i => i.id !== id);
    renderEntradaItems();
}

function updateEntradaItem(id, field, value) {
    const item = _entradaItems.find(i => i.id === id);
    if (!item) return;
    item[field] = value;
    const sub = parseFloat(item.cantidad || 0) * parseFloat(item.costo_unitario || 0);
    const el  = document.getElementById(`eiSub_${id}`);
    if (el) el.textContent = formatCurrency(sub);
    calcEntradaTotal();
}

function calcEntradaTotal() {
    const total = _entradaItems.reduce((s, i) =>
        s + (parseFloat(i.cantidad || 0) * parseFloat(i.costo_unitario || 0)), 0);
    const el = document.getElementById('entradaCostoTotal');
    if (el) el.textContent = formatCurrency(total);
}

function renderEntradaItems() {
    const container = document.getElementById('entradaItemsContainer');
    if (!container) return;
    if (!_entradaItems.length) {
        container.innerHTML = '<p style="color:var(--color-gray);text-align:center;padding:12px 0;">Usa "Agregar ingrediente" para comenzar</p>';
        return;
    }
    const th = (txt) => `<th style="padding:5px 6px;font-size:10px;text-transform:uppercase;color:var(--color-gray);text-align:left;font-weight:600;">${txt}</th>`;
    container.innerHTML = `
        <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;">
            <thead><tr>
                ${th('Ingrediente')}${th('Unidad')}${th('Cantidad')}${th('Costo/Unidad')}${th('Subtotal')}${th('Vencimiento')}${th('')}
            </tr></thead>
            <tbody>
                ${_entradaItems.map(item => {
                    const sub = parseFloat(item.cantidad||0) * parseFloat(item.costo_unitario||0);
                    return `<tr style="border-top:1px solid rgba(255,255,255,0.05);">
                        <td style="padding:5px 4px;min-width:160px;">
                            <input type="text" class="form-input" id="eiNombre_${item.id}"
                                   value="${escHtml(item.nombre)}" placeholder="Nombre del ingrediente"
                                   style="padding:8px;font-size:13px;" list="materialesList"
                                   oninput="updateEntradaItem(${item.id},'nombre',this.value)">
                        </td>
                        <td style="padding:5px 4px;min-width:110px;">
                            <select class="form-select" style="padding:8px;font-size:13px;"
                                    onchange="updateEntradaItem(${item.id},'unidad',this.value)">
                                ${_unidadOpts(item.unidad)}
                            </select>
                        </td>
                        <td style="padding:5px 4px;width:90px;">
                            <input type="number" class="form-input" value="${item.cantidad}" min="0.01" step="0.01"
                                   style="padding:8px;font-size:13px;text-align:right;"
                                   oninput="updateEntradaItem(${item.id},'cantidad',this.value)">
                        </td>
                        <td style="padding:5px 4px;width:120px;">
                            <input type="number" class="form-input" value="${item.costo_unitario}" min="0" step="1"
                                   placeholder="$0" style="padding:8px;font-size:13px;text-align:right;"
                                   oninput="updateEntradaItem(${item.id},'costo_unitario',this.value)">
                        </td>
                        <td style="padding:5px 10px;text-align:right;color:var(--color-gold);font-weight:600;font-size:13px;width:100px;"
                            id="eiSub_${item.id}">${formatCurrency(sub)}</td>
                        <td style="padding:5px 4px;width:145px;">
                            <input type="date" class="form-input" value="${item.fecha_vencimiento||''}"
                                   style="padding:8px;font-size:12px;"
                                   oninput="updateEntradaItem(${item.id},'fecha_vencimiento',this.value)">
                        </td>
                        <td style="padding:5px 4px;width:36px;">
                            <button type="button" class="btn-action btn-delete"
                                    onclick="removeEntradaItem(${item.id})"
                                    style="width:30px;height:30px;" title="Quitar">
                                <i class="fas fa-times"></i>
                            </button>
                        </td>
                    </tr>`;
                }).join('')}
            </tbody>
        </table></div>`;
    calcEntradaTotal();
}

async function saveEntrada() {
    const proveedor_id = document.getElementById('fEntradaProveedor')?.value || null;
    const notas        = document.getElementById('fEntradaNotas')?.value.trim() || null;
    if (!_entradaItems.length) { showToast('Agrega al menos un ingrediente', 'error'); return; }
    const items = [];
    for (const item of _entradaItems) {
        if (!item.nombre.trim()) { showToast('Todos los ingredientes deben tener nombre', 'error'); return; }
        if (!item.cantidad || parseFloat(item.cantidad) <= 0) { showToast(`Cantidad inválida para "${item.nombre}"`, 'error'); return; }
        items.push({
            nombre_material:  item.nombre.trim(),
            unidad:           item.unidad,
            cantidad:         parseFloat(item.cantidad),
            costo_unitario:   parseFloat(item.costo_unitario) || 0,
            fecha_vencimiento: item.fecha_vencimiento || null
        });
    }
    const costo_total = items.reduce((s, i) => s + i.cantidad * i.costo_unitario, 0);
    document.getElementById('confirmMsg').innerHTML =
        `¿Registrar entrada con <strong style="color:var(--color-gold);">${items.length} ingrediente(s)</strong>?<br>
         <span style="color:var(--color-gold);font-weight:700;font-size:16px;">${formatCurrency(costo_total)}</span>
         <span style="font-size:12px;color:var(--color-gray);"> costo total</span>`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-check"></i> Registrar Entrada';
    document.getElementById('confirmOkBtn').className = 'btn btn-primary';
    document.getElementById('confirmOkBtn').onclick = () => { closeConfirm(); executeEntrada(proveedor_id, notas, items); };
    document.getElementById('confirmModal').classList.add('active');
}

async function executeEntrada(proveedor_id, notas, items) {
    try {
        const res = await fetch('/api/inventario/entrada', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ proveedor_id, notas, items })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al registrar entrada', 'error'); return; }
        showToast(data.mensaje || 'Entrada registrada exitosamente');
        closeModal();
        await loadInventario();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

// ============================================================
// INVENTARIO — SALIDA MANUAL (multi-ítem)
// ============================================================
let _salidaItems   = [];
let _salidaItemCtr = 0;
const _MOTIVOS_SALIDA = [
    { val: 'consumo',    label: '🍳 Consumo en producción' },
    { val: 'merma',      label: '⚠️ Merma / Pérdida' },
    { val: 'vencimiento',label: '📅 Vencimiento' },
    { val: 'devolucion', label: '↩️ Devolución a proveedor' },
    { val: 'ajuste',     label: '⚖️ Ajuste de inventario' },
    { val: 'otro',       label: '📋 Otro' },
];

async function openRegistrarSalida() {
    _salidaItems   = [];
    _salidaItemCtr = 0;
    document.getElementById('modalTitle').textContent = '📤 Registrar Salida Manual';
    document.getElementById('modalContainer').classList.remove('modal-lg');
    document.getElementById('modalBody').innerHTML = `
        ${_materialesDatalist()}
        <div class="form-group">
            <label class="form-label">Tipo de salida *</label>
            <select class="form-select" id="fSalidaTipo">
                ${_MOTIVOS_SALIDA.map(m => `<option value="${m.val}">${m.label}</option>`).join('')}
            </select>
        </div>
        <div class="form-group">
            <label class="form-label">Descripción del motivo *</label>
            <input type="text" class="form-input" id="fSalidaDesc"
                   placeholder="Describe el motivo detalladamente...">
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <p style="font-size:11px;color:var(--color-red-light);text-transform:uppercase;font-weight:700;letter-spacing:.8px;margin:0;">
                <i class="fas fa-arrow-up"></i> Ingredientes a retirar
            </p>
            <button type="button" class="btn btn-secondary btn-sm" onclick="addSalidaItem()">
                <i class="fas fa-plus"></i> Agregar
            </button>
        </div>
        <div id="salidaItemsContainer"></div>`;
    renderSalidaItems();
    addSalidaItem();
    modalSaveHandler = saveSalida;
    openModal();
}

function addSalidaItem() {
    const id = ++_salidaItemCtr;
    _salidaItems.push({ id, nombre: '', cantidad: 1 });
    renderSalidaItems();
    setTimeout(() => document.getElementById(`siNombre_${id}`)?.focus(), 40);
}

function removeSalidaItem(id) {
    _salidaItems = _salidaItems.filter(i => i.id !== id);
    renderSalidaItems();
}

function updateSalidaItem(id, field, value) {
    const item = _salidaItems.find(i => i.id === id);
    if (item) item[field] = value;
}

function renderSalidaItems() {
    const container = document.getElementById('salidaItemsContainer');
    if (!container) return;
    if (!_salidaItems.length) {
        container.innerHTML = '<p style="color:var(--color-gray);text-align:center;padding:12px 0;">Agrega los materiales que se retiran</p>';
        return;
    }
    const th = (txt) => `<th style="padding:5px 6px;font-size:10px;text-transform:uppercase;color:var(--color-gray);text-align:left;font-weight:600;">${txt}</th>`;
    container.innerHTML = `
        <table style="width:100%;border-collapse:collapse;">
            <thead><tr>${th('Ingrediente')}${th('Cantidad')}${th('')}</tr></thead>
            <tbody>
                ${_salidaItems.map(item => `
                    <tr style="border-top:1px solid rgba(255,255,255,0.05);">
                        <td style="padding:5px 4px;">
                            <input type="text" class="form-input" id="siNombre_${item.id}"
                                   value="${escHtml(item.nombre)}" placeholder="Material o ingrediente"
                                   style="padding:8px;font-size:13px;" list="materialesList"
                                   oninput="updateSalidaItem(${item.id},'nombre',this.value)">
                        </td>
                        <td style="padding:5px 4px;width:110px;">
                            <input type="number" class="form-input" value="${item.cantidad}" min="0.01" step="0.01"
                                   style="padding:8px;font-size:13px;text-align:right;"
                                   oninput="updateSalidaItem(${item.id},'cantidad',this.value)">
                        </td>
                        <td style="padding:5px 4px;width:36px;">
                            <button type="button" class="btn-action btn-delete"
                                    onclick="removeSalidaItem(${item.id})"
                                    style="width:30px;height:30px;" title="Quitar">
                                <i class="fas fa-times"></i>
                            </button>
                        </td>
                    </tr>`).join('')}
            </tbody>
        </table>`;
}

async function saveSalida() {
    const motivo_tipo = document.getElementById('fSalidaTipo')?.value;
    const descripcion = document.getElementById('fSalidaDesc')?.value.trim();
    if (!descripcion) { showToast('La descripción del motivo es requerida', 'error'); return; }
    if (!_salidaItems.length) { showToast('Agrega al menos un ingrediente', 'error'); return; }
    const items = [];
    for (const item of _salidaItems) {
        if (!item.nombre.trim()) { showToast('Todos los ingredientes deben tener nombre', 'error'); return; }
        if (!item.cantidad || parseFloat(item.cantidad) <= 0) { showToast(`Cantidad inválida para "${item.nombre}"`, 'error'); return; }
        items.push({ nombre_material: item.nombre.trim(), cantidad: parseFloat(item.cantidad) });
    }
    const mLabel = _MOTIVOS_SALIDA.find(m => m.val === motivo_tipo)?.label || motivo_tipo;
    document.getElementById('confirmMsg').innerHTML =
        `¿Registrar salida de <strong style="color:var(--color-red-light);">${items.length} ingrediente(s)</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">${mLabel} — ${escHtml(descripcion)}</span>`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-arrow-up"></i> Registrar Salida';
    document.getElementById('confirmOkBtn').className = 'btn btn-danger';
    document.getElementById('confirmOkBtn').onclick = () => { closeConfirm(); executeSalida(motivo_tipo, descripcion, items); };
    document.getElementById('confirmModal').classList.add('active');
}

async function executeSalida(motivo_tipo, descripcion, items) {
    try {
        const res = await fetch('/api/inventario/salida', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ motivo_tipo, descripcion, items })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al registrar salida', 'error'); return; }
        showToast(data.mensaje || 'Salida registrada exitosamente');
        closeModal();
        await loadInventario();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

// ── legacy stub (kept so any remaining reference doesn't crash) ──
async function openCreateMovimiento() {
    // Removed — historial es inmutable: solo INSERT, sin UPDATE ni DELETE.
    // Usa openRegistrarEntrada() y openRegistrarSalida()
    showToast('Usa los botones "Registrar Entrada" o "Registrar Salida"', 'error');
}

function toggleProveedorSection() {}

let _materialTimer = null;

async function buscarMaterial(q) {
    clearTimeout(_materialTimer);
    const dropdown = document.getElementById('materialDropdown');
    if (!dropdown) return;
    if (!q || q.trim().length < 1) { dropdown.style.display = 'none'; return; }
    _materialTimer = setTimeout(async () => {
        try {
            const res = await fetch(`/api/materias-primas/search?q=${encodeURIComponent(q.trim())}`);
            const results = await res.json();
            const qSafe = escHtml(q.trim());
            let html = results.map(r => `
                <div class="autocomplete-item" onmousedown="selectMaterial('${escHtml(r.nombre)}','${r.unidad}')">
                    <i class="fas fa-box-open"></i>
                    <span>${escHtml(r.nombre)}</span>
                    <span class="autocomplete-unit">${r.unidad}</span>
                </div>`).join('');
            html += `<div class="autocomplete-item autocomplete-new" onmousedown="selectMaterial('${qSafe}','')">
                        <i class="fas fa-plus"></i> Registrar "<strong>${qSafe}</strong>" como nueva materia prima
                     </div>`;
            dropdown.innerHTML = html;
            dropdown.style.display = 'block';
        } catch(e) { /* silencioso */ }
    }, 220);
}

function selectMaterial(nombre, unidad) {
    const input = document.getElementById('fMaterialNombre');
    const sel   = document.getElementById('fUnidad');
    const drop  = document.getElementById('materialDropdown');
    if (input) input.value = nombre;
    if (sel && unidad) {
        const opt = Array.from(sel.options).find(o => o.value === unidad);
        if (opt) sel.value = unidad;
    }
    if (drop) drop.style.display = 'none';
}

async function saveMovimiento() {
    // Removed — historial es inmutable: solo INSERT.
    showToast('Usa "Registrar Entrada" o "Registrar Salida"', 'error');
}

// ── (old openCreateMovimiento body removed — use openRegistrarEntrada/openRegistrarSalida) ──
async function _REMOVED_placeholder() {
    document.getElementById('modalBody').innerHTML = `
        <div class="form-group">
            <!-- removed -->
        </div>`;
}

// ============================================================
// COCINA — Kitchen Display System
// ============================================================
let _cocinaVista    = 'domicilio';
let _cocinaData     = [];
let _cocinaInterval = null;
let _cocinaTimerInt = null;
let _cocinaSeconds  = 0;

const _DOM_UBI  = ['domicilio_envio', 'domicilio_recoge'];
const _MESA_UBI = ['sala1', 'sala2', 'terraza'];

async function loadCocina() {
    try {
        const icon = document.getElementById('cocinaRefreshIcon');
        if (icon) { icon.classList.add('fa-spin'); }
        const res = await fetch('/api/cocina');
        if (!res.ok) { if (icon) icon.classList.remove('fa-spin'); return; }
        _cocinaData    = await res.json();
        _cocinaSeconds = 0;
        const upEl = document.getElementById('cocinaLastUpdate');
        if (upEl) upEl.textContent = '0s';
        if (icon) icon.classList.remove('fa-spin');
        renderCocina();
    } catch (_) { showToast('Error al cargar cocina', 'error'); }
}

function setCocinaVista(btn, vista) {
    document.querySelectorAll('#cocinaVistaTabs .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    _cocinaVista = vista;
    renderCocina();
}

function renderCocina() {
    const grid = document.getElementById('cocinaGrid');
    if (!grid) return;
    const lista = _cocinaData.filter(p =>
        (_cocinaVista === 'domicilio' ? _DOM_UBI : _MESA_UBI).includes(p.ubicacion)
    );

    if (!lista.length) {
        const iconImg = _cocinaVista === 'domicilio' ? 'fa-motorcycle' : 'fa-chair';
        grid.innerHTML = `
            <div class="kitchen-empty">
                <i class="fas ${iconImg}" style="font-size:52px;opacity:.25;margin-bottom:16px;"></i>
                <p style="font-size:17px;font-weight:700;">Sin pedidos pendientes</p>
                <p style="font-size:13px;opacity:.6;margin-top:4px;">Los nuevos pedidos aparecerán aquí automáticamente</p>
            </div>`;
        return;
    }

    grid.innerHTML = lista.map(p => {
        const minutos    = Math.floor((Date.now() - new Date(p.fecha).getTime()) / 60000);
        const esUrgente  = minutos > 20;
        const todosListos = p.items.length > 0 && p.items.every(i => i.listo);
        const timerCls   = minutos < 10 ? 'kitchen-timer--ok' : minutos < 20 ? 'kitchen-timer--warn' : 'kitchen-timer--rojo';
        const cardBorder = todosListos ? 'kitchen-card--done' : esUrgente ? 'kitchen-card--urgente' : '';

        const itemsHTML = p.items.map(item => {
            const cls = item.listo ? 'kitchen-item--listo' : esUrgente ? 'kitchen-item--urgente' : '';
            return `
            <div class="kitchen-item ${cls}" id="ki_${item.id}">
                <button class="kitchen-btn-check ${item.listo ? 'checked' : ''}"
                        onclick="toggleItemListo(${item.id}, ${item.listo ? 1 : 0}, ${p.id})"
                        title="${item.listo ? 'Desmarcar' : 'Marcar como listo'}">
                    <i class="fas ${item.listo ? 'fa-check-circle' : 'fa-circle'}"></i>
                </button>
                <span class="kitchen-qty">${item.cantidad}×</span>
                <span class="kitchen-name">${escHtml(item.producto_nombre)}</span>
                ${item.observacion ? `<span class="kitchen-item-obs"><i class="fas fa-comment-alt" style="font-size:9px;margin-right:3px;opacity:.7;"></i>${escHtml(item.observacion)}</span>` : ''}
            </div>`;
        }).join('');

        return `
        <div class="kitchen-card ${cardBorder}" id="kc_${p.id}" data-fecha="${p.fecha}">
            <div class="kitchen-header">
                <div style="display:flex;align-items:center;gap:8px;">
                    <span class="kitchen-num">#${p.id}</span>
                    ${badgeUbicacion(p.ubicacion, p.mesa_numero)}
                </div>
                <span class="kitchen-timer ${timerCls}" data-fecha="${p.fecha}">
                    ${minutos}<small> min</small>
                </span>
            </div>
            <div class="kitchen-client">
                <i class="fas fa-user" style="font-size:11px;color:var(--color-gray);margin-right:5px;"></i>${escHtml(p.cliente)}
            </div>
            ${p.numero_seguimiento ? `<div class="kitchen-tracking"><i class="fas fa-tag"></i> ${p.numero_seguimiento}</div>` : ''}
            ${p.cliente_direccion ? `<div class="kitchen-address"><i class="fas fa-map-marker-alt"></i> ${escHtml(p.cliente_direccion)}</div>` : ''}
            <div class="kitchen-items-list">${itemsHTML}</div>
            ${todosListos ? `
            <button class="kitchen-done-btn" onclick="cocinaEntregarPedido(${p.id}, '${p.ubicacion}')">
                <i class="fas fa-check-double"></i> Todo listo — Marcar para entrega
            </button>` : ''}
        </div>`;
    }).join('');
}

async function toggleItemListo(detalle_id, actualmente, pedido_id) {
    const endpoint = actualmente
        ? `/api/cocina/items/${detalle_id}/no-listo`
        : `/api/cocina/items/${detalle_id}/listo`;
    try {
        await fetch(endpoint, { method: 'PATCH' });
        // Actualizar estado local sin recargar red
        const pedido = _cocinaData.find(p => p.id === pedido_id);
        if (pedido) {
            const item = pedido.items.find(i => i.id === detalle_id);
            if (item) item.listo = !actualmente;
        }
        renderCocina();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

async function cocinaEntregarPedido(pedido_id, ubicacion) {
    const nuevoEstado = ubicacion === 'domicilio_envio' ? 'enviado' : 'completado';
    try {
        const res = await fetch(`/api/pedidos/${pedido_id}/estado`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado: nuevoEstado })
        });
        if (!res.ok) {
            const d = await res.json();
            showToast(d.error || 'Error al actualizar', 'error'); return;
        }
        _cocinaData = _cocinaData.filter(p => p.id !== pedido_id);
        renderCocina();
        showToast(nuevoEstado === 'enviado' ? '🏍 Pedido enviado a domicilio' : '✓ Pedido marcado como completado');
    } catch (_) { showToast('Error de conexión', 'error'); }
}

function actualizarTimersCocina() {
    _cocinaSeconds += 30;
    const upEl = document.getElementById('cocinaLastUpdate');
    if (upEl) upEl.textContent = _cocinaSeconds < 60 ? `${_cocinaSeconds}s` : `${Math.floor(_cocinaSeconds/60)}m`;

    document.querySelectorAll('.kitchen-timer[data-fecha]').forEach(el => {
        const min = Math.floor((Date.now() - new Date(el.dataset.fecha).getTime()) / 60000);
        el.innerHTML = `${min}<small> min</small>`;
        el.className = `kitchen-timer ${min < 10 ? 'kitchen-timer--ok' : min < 20 ? 'kitchen-timer--warn' : 'kitchen-timer--rojo'}`;
    });
    document.querySelectorAll('.kitchen-card[data-fecha]').forEach(card => {
        if (card.classList.contains('kitchen-card--done')) return;
        const min = Math.floor((Date.now() - new Date(card.dataset.fecha).getTime()) / 60000);
        card.classList.toggle('kitchen-card--urgente', min > 20);
    });
}

function initCocinaAutoRefresh() {
    clearInterval(_cocinaInterval);
    clearInterval(_cocinaTimerInt);
    _cocinaSeconds  = 0;
    _cocinaInterval = setInterval(loadCocina,              30000);
    _cocinaTimerInt = setInterval(actualizarTimersCocina,  30000);
}

function stopCocinaAutoRefresh() {
    clearInterval(_cocinaInterval);
    clearInterval(_cocinaTimerInt);
}

// ============================================================
// MESAS — Estado en tiempo real
// ============================================================
let _mesasData        = [];
let _mesasInterval    = null;
let _mesasColorInt    = null;
let _mesasSeconds     = 0;
window._mesaEstados   = {};   // { mesa_numero: 'reserva'|'mantenimiento'|null }

const _SALAS_INFO = [
    { id: 'sala1',   label: 'Sala 1',  icon: 'fa-door-open', from: 1,  to: 5  },
    { id: 'sala2',   label: 'Sala 2',  icon: 'fa-door-open', from: 6,  to: 10 },
    { id: 'terraza', label: 'Terraza', icon: 'fa-sun',       from: 11, to: 23 }
];

async function loadMesas() {
    const icon = document.getElementById('mesasRefreshIcon');
    if (icon) icon.classList.add('fa-spin');
    try {
        const res = await fetch('/api/mesas/estado');
        if (!res.ok) return;
        _mesasData    = await res.json();
        _mesasSeconds = 0;
        // Actualizar cache global de estados manuales
        window._mesaEstados = {};
        _mesasData.forEach(m => {
            if (m.estado_manual) window._mesaEstados[m.mesa_numero] = m.estado_manual;
        });
        renderMesas();
    } catch (_) {}
    if (icon) icon.classList.remove('fa-spin');
}

function renderMesas() {
    const container = document.getElementById('mesasContainer');
    if (!container) return;

    container.innerHTML = _SALAS_INFO.map(sala => {
        const cards = [];
        for (let n = sala.from; n <= sala.to; n++) {
            const m = _mesasData.find(x => x.mesa_numero === n);
            cards.push(buildMesaCard(n, m?.ultima_fecha || null, m?.estado_manual || null, m?.notas || null));
        }
        return `
        <div class="mesas-sala" style="margin-bottom:32px;">
            <h3 class="mesas-sala-title">
                <i class="fas ${sala.icon}"></i> ${sala.label}
            </h3>
            <div class="mesas-grid">${cards.join('')}</div>
        </div>`;
    }).join('');
}

function mesaColorInfo(ultima_fecha, estado_manual) {
    // Estados manuales tienen prioridad visual
    if (estado_manual === 'mantenimiento') {
        return { color: 'hsl(35,85%,48%)', bg: 'hsla(35,85%,48%,.16)', estado: 'Mantenimiento', tiempo: null, manual: true };
    }
    if (estado_manual === 'reserva') {
        return { color: 'hsl(220,65%,55%)', bg: 'hsla(220,65%,55%,.16)', estado: 'Reservada', tiempo: null, manual: true };
    }
    if (!ultima_fecha) {
        return { color: 'hsl(130,55%,38%)', bg: 'hsla(130,55%,38%,.14)', estado: 'Libre', tiempo: null, manual: false };
    }
    const mins = (Date.now() - new Date(ultima_fecha).getTime()) / 60000;
    if (mins >= 30) {
        return { color: 'hsl(130,55%,38%)', bg: 'hsla(130,55%,38%,.14)', estado: 'Libre', tiempo: null, manual: false };
    }
    const p   = mins / 30;
    const hue = Math.round(p * 130);
    const sat = Math.round(75 - p * 15);
    const lig = Math.round(45 - p * 7);
    const m   = Math.floor(mins);
    const s   = Math.floor((mins - m) * 60);
    return {
        color: `hsl(${hue},${sat}%,${lig}%)`,
        bg:    `hsla(${hue},${sat}%,${lig}%,.18)`,
        estado: 'Ocupada',
        tiempo: m > 0 ? `hace ${m} min` : `hace ${s} seg`,
        manual: false
    };
}

function canManageMesas() {
    const rol = currentUser?.rol;
    return rol === 'administrador' || rol === 'superadmin' || rol === 'mesero' || rol === 'cajero';
}

function buildMesaCard(numero, ultima_fecha, estado_manual, notas) {
    const { color, bg, estado, tiempo } = mesaColorInfo(ultima_fecha, estado_manual);

    const iconClass = estado_manual === 'mantenimiento' ? 'fa-wrench'
                    : estado_manual === 'reserva'        ? 'fa-bookmark'
                    : 'fa-chair';

    const estadoIcon = estado_manual === 'mantenimiento' ? 'fa-tools'
                     : estado_manual === 'reserva'        ? 'fa-calendar-check'
                     : '';

    const notaHTML = notas
        ? `<div class="mesa-nota" title="${escHtml(notas)}"><i class="fas fa-sticky-note"></i> ${escHtml(notas)}</div>`
        : '';

    const btnsMgmt = canManageMesas() ? buildMesaMgmtBtns(numero, estado_manual) : '';

    return `
    <div class="mesa-card${estado_manual ? ' mesa-card--manual' : ''}" id="mesa-card-${numero}"
         data-fecha="${ultima_fecha || ''}"
         data-manual="${estado_manual || ''}"
         style="border-color:${color};background:${bg};">
        <div class="mesa-num" style="color:var(--color-white);">${numero}</div>
        <i class="fas ${iconClass} mesa-icon" style="color:${color};"></i>
        <div class="mesa-estado" style="color:${color};">
            ${estadoIcon ? `<i class="fas ${estadoIcon}" style="font-size:9px;margin-right:3px;"></i>` : ''}${estado}
        </div>
        <div class="mesa-tiempo">${tiempo || ''}</div>
        ${notaHTML}
        ${btnsMgmt}
    </div>`;
}

function buildMesaMgmtBtns(numero, estado_manual) {
    if (estado_manual === 'mantenimiento') {
        return `<div class="mesa-btns">
            <button class="mesa-btn mesa-btn--clear" onclick="clearEstadoMesa(${numero})" title="Liberar mesa">
                <i class="fas fa-check"></i> Liberar
            </button>
        </div>`;
    }
    if (estado_manual === 'reserva') {
        return `<div class="mesa-btns">
            <button class="mesa-btn mesa-btn--mant" onclick="setEstadoMesa(${numero},'mantenimiento')" title="Poner en mantenimiento">
                <i class="fas fa-tools"></i>
            </button>
            <button class="mesa-btn mesa-btn--clear" onclick="clearEstadoMesa(${numero})" title="Liberar reserva">
                <i class="fas fa-times"></i> Liberar
            </button>
        </div>`;
    }
    // Libre u ocupada
    return `<div class="mesa-btns">
        <button class="mesa-btn mesa-btn--reserva" onclick="setEstadoMesa(${numero},'reserva')" title="Marcar como reservada">
            <i class="fas fa-bookmark"></i> Reserva
        </button>
        <button class="mesa-btn mesa-btn--mant" onclick="setEstadoMesa(${numero},'mantenimiento')" title="Poner en mantenimiento">
            <i class="fas fa-tools"></i> Mant.
        </button>
    </div>`;
}

function setEstadoMesa(numero, estado) {
    const esReserva   = estado === 'reserva';
    const color       = esReserva ? '#6688cc' : '#f59f00';
    const icon        = esReserva ? 'fa-bookmark' : 'fa-tools';
    const titulo      = esReserva ? `Reservar Mesa ${numero}` : `Mantenimiento — Mesa ${numero}`;
    const descripcion = esReserva
        ? 'La mesa quedará marcada como <strong>reservada</strong>. Los pedidos en ella pedirán confirmación.'
        : 'La mesa quedará <strong>bloqueada</strong>. No podrá recibir nuevos pedidos hasta que sea liberada.';
    const placeholder = esReserva ? 'Ej: Reserva para las 8 pm — 4 personas' : 'Ej: Silla rota, limpieza profunda...';

    document.getElementById('confirmMsg').innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
            <div style="width:42px;height:42px;border-radius:50%;background:${color}22;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                <i class="fas ${icon}" style="font-size:18px;color:${color};"></i>
            </div>
            <div>
                <div style="font-size:15px;font-weight:700;color:var(--color-white);">${titulo}</div>
                <div style="font-size:12px;color:var(--color-gray);margin-top:2px;">${descripcion}</div>
            </div>
        </div>`;

    document.getElementById('confirmExtra').innerHTML = `
        <div>
            <label style="font-size:11px;color:${color};text-transform:uppercase;font-weight:700;letter-spacing:.7px;display:block;margin-bottom:6px;">
                <i class="fas fa-sticky-note"></i> Nota <span style="font-weight:400;color:var(--color-gray);">(opcional)</span>
            </label>
            <input type="text" id="mesaEstadoNota"
                class="form-input"
                placeholder="${placeholder}"
                maxlength="200"
                style="font-size:13px;"
                onkeydown="if(event.key==='Enter'){document.getElementById('confirmOkBtn').click();}">
        </div>`;

    const btn = document.getElementById('confirmOkBtn');
    btn.innerHTML = `<i class="fas ${icon}"></i> ${esReserva ? 'Reservar mesa' : 'Poner en mantenimiento'}`;
    btn.className = 'btn btn-primary';
    btn.style.background = `linear-gradient(135deg,${color},${color}cc)`;
    btn.style.borderColor = color;
    btn.onclick = async () => {
        const nota = document.getElementById('mesaEstadoNota')?.value.trim() || null;
        closeConfirm();
        try {
            const res = await fetch(`/api/mesas/${numero}/estado`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ estado, notas: nota })
            });
            const data = await res.json();
            if (!res.ok) { showToast(data.error || 'Error', 'error'); return; }
            showToast(`Mesa ${numero} — ${esReserva ? 'Reservada' : 'En mantenimiento'}`);
            await loadMesas();
        } catch (_) { showToast('Error de conexión', 'error'); }
    };

    const titleEl = document.getElementById('confirmTitle');
    if (titleEl) titleEl.innerHTML = `<i class="fas ${icon}" style="color:${color};"></i> ${titulo}`;

    setTimeout(() => document.getElementById('mesaEstadoNota')?.focus(), 80);
    document.getElementById('confirmModal').classList.add('active');
}

async function clearEstadoMesa(numero) {
    try {
        const res = await fetch(`/api/mesas/${numero}/estado`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error', 'error'); return; }
        showToast(`Mesa ${numero} liberada`);
        await loadMesas();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

function actualizarColorMesas() {
    _mesasSeconds++;
    const upEl = document.getElementById('mesasLastUpdate');
    if (upEl) upEl.textContent = `${_mesasSeconds}s`;

    document.querySelectorAll('.mesa-card').forEach(card => {
        const manual = card.getAttribute('data-manual') || null;
        if (manual) return; // estados manuales no cambian de color con el tiempo
        const fecha  = card.getAttribute('data-fecha') || null;
        const { color, bg, estado, tiempo } = mesaColorInfo(fecha || null, null);
        card.style.borderColor = color;
        card.style.background  = bg;
        const iconEl   = card.querySelector('.mesa-icon');
        const estadoEl = card.querySelector('.mesa-estado');
        const tiempoEl = card.querySelector('.mesa-tiempo');
        if (iconEl)   iconEl.style.color = color;
        if (estadoEl) { estadoEl.style.color = color; estadoEl.textContent = estado; }
        if (tiempoEl) tiempoEl.textContent = tiempo || '';
    });
}

function initMesasAutoRefresh() {
    clearInterval(_mesasInterval);
    clearInterval(_mesasColorInt);
    _mesasSeconds  = 0;
    _mesasInterval = setInterval(loadMesas,            30000);
    _mesasColorInt = setInterval(actualizarColorMesas,  5000);
}

function stopMesasAutoRefresh() {
    clearInterval(_mesasInterval);
    clearInterval(_mesasColorInt);
}

// ============================================================
// PEDIDOS
// ============================================================
async function loadPedidos() {
    try {
        const url = pedidoFilter ? `/api/pedidos?estado=${pedidoFilter}` : '/api/pedidos';
        const res = await fetch(url);
        allPedidos = await res.json();
        renderPedidos();
    } catch (e) { showToast('Error al cargar pedidos', 'error'); }
}

function filterPedidos(value) {
    pedidoSearch = value.trim().toLowerCase();
    renderPedidos();
}

function renderPedidos() {
    const tbody = document.getElementById('bodyPedidos');
    const list = pedidoSearch
        ? allPedidos.filter(p =>
            (p.cliente || '').toLowerCase().includes(pedidoSearch) ||
            (p.numero_seguimiento || '').toLowerCase().includes(pedidoSearch) ||
            (p.fecha || '').includes(pedidoSearch))
        : allPedidos;
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Sin pedidos encontrados</td></tr>';
        return;
    }
    tbody.innerHTML = list.map(p => {
        const esDomEnvio  = p.ubicacion === 'domicilio_envio';
        const esRecibido  = p.estado === 'recibido';
        const esEnviado   = p.estado === 'enviado';
        const minutos     = (Date.now() - new Date(p.fecha).getTime()) / 60000;

        // Lógica unificada de cancelación según rol
        const rol = currentUser?.rol || '';
        const estadoFinal = ['cancelado', 'completado'].includes(p.estado);
        let puedeCancelar = false;
        if (!estadoFinal) {
            if (isAdmin()) {
                puedeCancelar = true;
            } else if (rol === 'cajero') {
                puedeCancelar = ['pendiente', 'en_proceso', 'recibido', 'enviado'].includes(p.estado);
            } else {
                puedeCancelar = ['pendiente', 'en_proceso'].includes(p.estado) && minutos < 10;
            }
        }
        const minRestantes = Math.max(0, Math.ceil(10 - minutos));
        const tooltipCancelar = !isAdmin() && rol !== 'cajero'
            ? `Cancelar (${minRestantes} min restante${minRestantes !== 1 ? 's' : ''})`
            : 'Cancelar pedido';

        let accionesCell;
        if (esDomEnvio && (esRecibido || esEnviado)) {
            // Botones específicos de domicilio con envío
            const btnVer = `<button class="btn-action btn-view" onclick="viewPedido(${p.id})" title="Ver detalle"><i class="fas fa-eye"></i></button>`;
            const btnEnviar = esRecibido
                ? `<button class="btn-action" style="background:rgba(245,159,0,.15);color:var(--color-gold);"
                           onclick="marcarPedidoEnviado(${p.id})" title="Marcar como Enviado">
                       <i class="fas fa-motorcycle"></i>
                   </button>` : '';
            const btnEntregado = esEnviado
                ? `<button class="btn-action" style="background:rgba(76,175,80,.15);color:#4caf50;"
                           onclick="marcarPedidoEntregado(${p.id})" title="Marcar como Entregado">
                       <i class="fas fa-check-double"></i>
                   </button>` : '';
            const btnCancelar = puedeCancelar
                ? `<button class="btn-action btn-delete" onclick="abrirModalCancelacion(${p.id})"
                           title="${tooltipCancelar}">
                       <i class="fas fa-times-circle"></i>
                   </button>` : '';
            accionesCell = btnVer + btnEnviar + btnEntregado + btnCancelar;
        } else {
            accionesCell = `
                <button class="btn-action btn-view" onclick="viewPedido(${p.id})" title="Ver detalle"><i class="fas fa-eye"></i></button>
                ${!estadoFinal ? `<button class="btn-action btn-edit" onclick="openEditPedido(${p.id})" title="Editar"><i class="fas fa-edit"></i></button>` : ''}
                ${puedeCancelar ? `<button class="btn-action btn-delete" onclick="abrirModalCancelacion(${p.id})" title="${tooltipCancelar}"><i class="fas fa-times-circle"></i></button>` : ''}
                ${isAdmin() ? `<button class="btn-action" style="opacity:.6;" onclick="confirmDelete('pedido',${p.id},'Pedido #${p.id}')" title="Eliminar registro"><i class="fas fa-trash"></i></button>` : ''}`;
        }

        return `<tr>
            <td style="color:var(--color-gray);font-size:12px;">#${p.id}</td>
            <td>
                <strong>${escHtml(p.cliente)}</strong>
                ${p.numero_seguimiento
                    ? `<br><span style="font-size:10px;color:var(--color-gold);letter-spacing:.5px;font-weight:600;">
                           <i class="fas fa-tag"></i> ${p.numero_seguimiento}
                       </span>`
                    : ''}
            </td>
            <td>${badgeUbicacion(p.ubicacion, p.mesa_numero)}</td>
            <td><span class="badge badge-info">${p.num_items || 0} items</span></td>
            <td>${badgeEstadoPedido(p.estado)}</td>
            <td>${formatCurrency(p.total)}</td>
            <td style="font-size:12px;white-space:nowrap;">${formatDate(p.fecha)}</td>
            <td class="actions-cell">${accionesCell}</td>
        </tr>`;
    }).join('');
}

async function marcarPedidoEnviado(id) {
    const p = allPedidos.find(x => x.id === id);
    document.getElementById('confirmMsg').innerHTML =
        `¿Marcar el pedido <strong style="color:var(--color-gold);">#${id}</strong> como <strong>Enviado</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">Seguimiento: ${p?.numero_seguimiento || ''}</span>`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-motorcycle"></i> Marcar Enviado';
    document.getElementById('confirmOkBtn').className = 'btn btn-primary';
    document.getElementById('confirmOkBtn').onclick = async () => {
        closeConfirm();
        await _actualizarEstadoPedido(id, 'enviado');
    };
    document.getElementById('confirmModal').classList.add('active');
}

async function marcarPedidoEntregado(id) {
    document.getElementById('confirmMsg').innerHTML =
        `¿Marcar el pedido <strong style="color:var(--color-gold);">#${id}</strong> como <strong>Entregado / Completado</strong>?`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-check-double"></i> Confirmar entrega';
    document.getElementById('confirmOkBtn').className = 'btn btn-primary';
    document.getElementById('confirmOkBtn').onclick = async () => {
        closeConfirm();
        await _actualizarEstadoPedido(id, 'completado');
    };
    document.getElementById('confirmModal').classList.add('active');
}

// Lista de motivos de cancelación predefinidos (sincronizada con el backend)
const MOTIVOS_CANCELACION = [
    { val: 'cliente_solicito',  label: 'El cliente lo solicitó' },
    { val: 'pedido_incorrecto', label: 'Error en el pedido' },
    { val: 'sin_stock',         label: 'Sin stock / Ingrediente no disponible' },
    { val: 'demora_excesiva',   label: 'Demora excesiva' },
    { val: 'otro',              label: 'Otro motivo' },
];

function abrirModalCancelacion(pedidoId) {
    const p = allPedidos.find(x => x.id === pedidoId);
    if (!p) return;

    const minutos    = (Date.now() - new Date(p.fecha).getTime()) / 60000;
    const rol        = currentUser?.rol || '';
    const esAdmin    = isAdmin();
    const esCajero   = rol === 'cajero';
    const restantes  = Math.max(0, Math.ceil(10 - minutos));

    // Validar en el cliente antes de abrir el modal (doble check; el back también valida)
    if (!esAdmin && !esCajero && minutos > 10) {
        showToast(`El plazo de 10 minutos para cancelar ha expirado (llevan ${Math.floor(minutos)} min)`, 'error');
        return;
    }

    let avisoHTML = '';
    if (!esAdmin && !esCajero) {
        avisoHTML = `<div style="background:rgba(255,152,0,.1);border:1px solid rgba(255,152,0,.3);
                                  border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:13px;">
            <i class="fas fa-clock" style="color:#ff9800;margin-right:6px;"></i>
            Tienes <strong style="color:#ff9800;">${restantes} minuto(s)</strong> para cancelar este pedido.
        </div>`;
    }

    document.getElementById('modalTitle').innerHTML =
        `<i class="fas fa-times-circle" style="color:var(--color-red);margin-right:8px;"></i> Cancelar Pedido #${pedidoId}`;
    document.getElementById('modalBody').innerHTML = `
        ${avisoHTML}
        <div style="background:var(--color-black-medium);border-radius:8px;padding:12px 16px;
                    margin-bottom:16px;border-left:3px solid var(--color-red);">
            <p style="margin:0 0 4px;font-weight:700;color:var(--color-white);">${escHtml(p.cliente)}</p>
            <p style="margin:0;font-size:12px;color:var(--color-gray);">
                ${badgeEstadoPedido(p.estado)} &nbsp;·&nbsp; ${formatCurrency(p.total)}
            </p>
        </div>
        <div class="form-group">
            <label class="form-label">Motivo de cancelación *</label>
            <select class="form-select" id="fCancelMotivo" style="padding:12px 14px;font-size:14px;">
                <option value="">— Selecciona un motivo —</option>
                ${MOTIVOS_CANCELACION.map(m => `<option value="${m.val}">${m.label}</option>`).join('')}
            </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">
                Descripción adicional
                <span style="color:var(--color-gray);font-size:10px;font-weight:400;margin-left:4px;">(opcional)</span>
            </label>
            <textarea class="form-input" id="fCancelDesc" rows="3"
                      placeholder="Detalles del motivo..." style="resize:vertical;"></textarea>
        </div>`;

    const saveBtn = document.getElementById('modalSaveBtn');
    saveBtn.innerHTML = '<i class="fas fa-times-circle"></i> Confirmar cancelación';
    saveBtn.className = 'btn btn-danger';
    modalSaveHandler = () => _ejecutarCancelacion(pedidoId);
    openModal();
}

async function _ejecutarCancelacion(pedidoId) {
    const motivo_tipo        = document.getElementById('fCancelMotivo')?.value;
    const motivo_descripcion = document.getElementById('fCancelDesc')?.value.trim();
    if (!motivo_tipo) { showToast('Selecciona un motivo de cancelación', 'error'); return; }
    try {
        const res = await fetch(`/api/pedidos/${pedidoId}/cancelar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ motivo_tipo, motivo_descripcion })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al cancelar el pedido', 'error'); return; }
        showToast('Pedido cancelado correctamente');
        closeModal();
        await loadPedidos();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

async function _actualizarEstadoPedido(id, estado) {
    try {
        const res = await fetch(`/api/pedidos/${id}/estado`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al actualizar estado', 'error'); return; }
        showToast(data.mensaje || 'Estado actualizado');
        await loadPedidos();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

function setPedidoFilter(btn, filter) {
    document.querySelectorAll('#section-pedidos .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    pedidoFilter = filter;
    loadPedidos();
}

async function viewPedido(id) {
    try {
        const res = await fetch(`/api/pedidos/${id}`);
        const p = await res.json();
        document.getElementById('detailModalTitle').textContent = `Pedido #${p.id} - ${p.cliente}`;
        const detallesHTML = p.detalles && p.detalles.length
            ? `<table class="table">
                <thead><tr><th>Producto</th><th>Precio Unit.</th><th>Cantidad</th><th>Subtotal</th></tr></thead>
                <tbody>
                    ${p.detalles.map(d => `
                        <tr>
                            <td>
                                ${escHtml(d.producto_nombre)}
                                ${d.observacion ? `<div style="font-size:11px;color:var(--color-gold);opacity:.8;margin-top:2px;font-style:italic;"><i class="fas fa-comment-alt" style="font-size:9px;margin-right:3px;"></i>${escHtml(d.observacion)}</div>` : ''}
                            </td>
                            <td>${formatCurrency(d.precio_unitario)}</td>
                            <td>${d.cantidad}</td>
                            <td>${formatCurrency(d.subtotal)}</td>
                        </tr>`).join('')}
                </tbody>
               </table>`
            : '<p style="color:var(--color-gray);text-align:center;">Sin items en este pedido</p>';
        const esDom = p.ubicacion === 'domicilio_recoge' || p.ubicacion === 'domicilio_envio';
        document.getElementById('detailModalBody').innerHTML = `
            <div class="detail-grid">
                <div class="detail-item"><span class="detail-label">Cliente</span><span class="detail-value">${escHtml(p.cliente)}</span></div>
                <div class="detail-item"><span class="detail-label">Ubicación</span><span class="detail-value">${badgeUbicacion(p.ubicacion, p.mesa_numero)}</span></div>
                <div class="detail-item"><span class="detail-label">Estado</span><span class="detail-value">${badgeEstadoPedido(p.estado)}</span></div>
                <div class="detail-item"><span class="detail-label">Total</span><span class="detail-value" style="color:var(--color-gold);font-size:18px;font-weight:700;">${formatCurrency(p.total)}</span></div>
                <div class="detail-item"><span class="detail-label">Fecha</span><span class="detail-value">${formatDate(p.fecha)}</span></div>
                ${p.numero_seguimiento ? `
                <div class="detail-item" style="grid-column:1/-1;">
                    <span class="detail-label"><i class="fas fa-tag"></i> N.° Seguimiento</span>
                    <span class="detail-value" style="font-family:monospace;font-size:16px;font-weight:700;color:var(--color-gold);letter-spacing:1px;">${escHtml(p.numero_seguimiento)}</span>
                </div>` : ''}
                ${esDom && p.cliente_celular ? `<div class="detail-item"><span class="detail-label"><i class="fas fa-mobile-alt"></i> Celular</span><span class="detail-value">${escHtml(p.cliente_celular)}</span></div>` : ''}
                ${esDom && p.cliente_direccion ? `<div class="detail-item" style="grid-column:1/-1;"><span class="detail-label"><i class="fas fa-map-marker-alt"></i> Dirección de entrega</span><span class="detail-value">${escHtml(p.cliente_direccion)}</span></div>` : ''}
                ${p.observaciones ? `<div class="detail-item" style="grid-column:1/-1;"><span class="detail-label">Observaciones</span><span class="detail-value">${escHtml(p.observaciones)}</span></div>` : ''}
            </div>
            <h3 style="margin:16px 0 12px;color:var(--color-gold);font-size:14px;text-transform:uppercase;">Items del Pedido</h3>
            ${detallesHTML}
            <div style="text-align:right;margin-top:12px;font-size:18px;font-weight:700;color:var(--color-gold);">
                Total: ${formatCurrency(p.total)}
            </div>`;
        document.getElementById('detailModal').classList.add('active');
    } catch (e) { showToast('Error al cargar detalle del pedido', 'error'); }
}

async function openCreatePedido() {
    try {
        const res = await fetch('/api/productos?activo=1');
        const productos = await res.json().catch(() => []);
        document.getElementById('modalTitle').textContent = 'Nuevo Pedido';
        document.getElementById('modalBody').innerHTML = `
            <div class="form-group">
                <label class="form-label">Nombre del Cliente *</label>
                <input type="text" class="form-input" id="fCliente" placeholder="Nombre del cliente" maxlength="60">
            </div>
            ${ubicacionSelectorHTML('')}
            <div id="clienteDomicilioSection" style="display:none;background:rgba(212,175,55,.06);border:1px solid rgba(212,175,55,.18);border-radius:10px;padding:14px 16px;margin-bottom:14px;">
                <p style="font-size:11px;color:var(--color-gold);text-transform:uppercase;font-weight:700;letter-spacing:.8px;margin:0 0 14px;"><i class="fas fa-motorcycle"></i> Datos del Cliente — Domicilio</p>
                <div class="form-group">
                    <label class="form-label">Celular del Cliente *</label>
                    <div id="fClienteCelularWrap"></div>
                    <div id="clienteLookupStatus" style="min-height:18px;margin-top:6px;font-size:12px;"></div>
                </div>
                <div class="form-group">
                    <label class="form-label">Dirección de entrega <span style="font-weight:400;color:var(--color-gray);">(opcional)</span></label>
                    <input type="text" class="form-input" id="fClienteDireccion" placeholder="Calle, barrio, referencias..." maxlength="255">
                </div>
                <input type="hidden" id="fClienteId" value="">
            </div>
            <div class="form-group">
                <label class="form-label">Estado</label>
                <select class="form-select" id="fEstado">
                    <option value="pendiente">Pendiente</option>
                    <option value="en_proceso">En Proceso</option>
                </select>
            </div>
            <hr style="border-color:rgba(212,175,55,0.2);margin:16px 0;">
            <h4 style="color:var(--color-gold);margin-bottom:12px;">Agregar Productos</h4>
            <div style="display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:end;margin-bottom:6px;">
                <select class="form-select" id="fProductoSel">
                    <option value="">Selecciona producto</option>
                    ${productos.map(p => `<option value="${p.id}" data-precio="${p.precio}">${p.nombre} - ${formatCurrency(p.precio)}</option>`).join('')}
                </select>
                <input type="number" class="form-input" id="fCantSel" value="1" min="1" style="width:80px;">
                <button type="button" class="btn btn-primary btn-sm" onclick="addItemPedido()"><i class="fas fa-plus"></i></button>
            </div>
            <input type="text" class="form-input" id="fObsItemSel" placeholder="Observación para este producto (opcional)..." maxlength="120" style="margin-bottom:12px;font-size:12px;">
            <div id="itemsPedido" class="items-list"></div>
            <div style="text-align:right;margin-top:8px;font-size:18px;font-weight:700;color:var(--color-gold);">
                Total: <span id="totalPedido">${formatCurrency(0)}</span>
            </div>`;
        window._pedidoItems = [];
        initDomicilioSection('', '');
        attachCharCounter('fCliente', 60);
        modalSaveHandler = saveCreatePedido;
        openModal();
    } catch (e) { showToast('Error al preparar formulario', 'error'); }
}

function addItemPedido() {
    const sel  = document.getElementById('fProductoSel');
    const cant = parseInt(document.getElementById('fCantSel').value) || 1;
    const obsEl = document.getElementById('fObsItemSel');
    const obs  = obsEl ? obsEl.value.trim() : '';
    if (!sel.value) { showToast('Selecciona un producto', 'error'); return; }
    const precio = parseFloat(sel.selectedOptions[0].getAttribute('data-precio'));
    const nombre = sel.selectedOptions[0].text.split(' - ')[0];
    // Si ya existe el mismo producto SIN observación y no se está agregando obs, acumula cantidad
    const existing = window._pedidoItems.findIndex(i => i.producto_id == sel.value && !i.observacion && !obs);
    if (existing >= 0) {
        window._pedidoItems[existing].cantidad += cant;
    } else {
        window._pedidoItems.push({ producto_id: sel.value, nombre, cantidad: cant, precio_unitario: precio, observacion: obs || null });
    }
    if (obsEl) obsEl.value = '';
    renderItemsPedido();
}

function removeItemPedido(idx) {
    window._pedidoItems.splice(idx, 1);
    renderItemsPedido();
}

function renderItemsPedido() {
    const container = document.getElementById('itemsPedido');
    if (!window._pedidoItems.length) {
        container.innerHTML = '<p style="color:var(--color-gray);font-size:13px;">Sin items agregados</p>';
        document.getElementById('totalPedido').textContent = formatCurrency(0);
        return;
    }
    let total = 0;
    container.innerHTML = window._pedidoItems.map((item, i) => {
        const sub = item.precio_unitario * item.cantidad;
        total += sub;
        return `<div class="item-row" style="flex-wrap:wrap;row-gap:4px;">
            <span>${escHtml(item.nombre)}</span>
            <span>${item.cantidad} x ${formatCurrency(item.precio_unitario)}</span>
            <span>${formatCurrency(sub)}</span>
            <button type="button" class="btn-action btn-delete" onclick="removeItemPedido(${i})"><i class="fas fa-times"></i></button>
            <input type="text"
                class="form-input"
                style="flex:1 1 100%;font-size:11px;padding:4px 8px;color:var(--color-gray);border-color:rgba(212,175,55,0.2);"
                placeholder="Observación para este producto (opcional)..."
                maxlength="120"
                value="${escHtml(item.observacion || '')}"
                oninput="window._pedidoItems[${i}].observacion = this.value.trim() || null">
        </div>`;
    }).join('');
    document.getElementById('totalPedido').textContent = formatCurrency(total);
}

function updateItemObsPedido(idx, val) {
    if (window._pedidoItems[idx]) window._pedidoItems[idx].observacion = val.trim() || null;
}

async function saveCreatePedido() {
    const cliente   = document.getElementById('fCliente').value.trim();
    const ubicacion = document.getElementById('fUbicacion')?.value || '';

    if (!cliente)            { showToast('El nombre del cliente es requerido', 'error'); return; }
    if (cliente.length > 60) { showToast('El nombre del cliente no puede superar 60 caracteres', 'error'); return; }
    if (!ubicacion)          { showToast('Selecciona una ubicación', 'error'); return; }
    if (!window._pedidoItems?.length) {
        showToast('Agrega al menos un producto al pedido', 'error'); return;
    }

    const esMesa = _MESA_UBI.includes(ubicacion);
    const mesa_numero = esMesa ? (parseInt(document.getElementById('fMesa')?.value) || null) : null;
    if (esMesa && !mesa_numero) { showToast('Selecciona el número de mesa', 'error'); return; }
    if (esMesa && mesa_numero) {
        const estadoMesaSel = (window._mesaEstados || {})[mesa_numero] || null;
        if (estadoMesaSel === 'mantenimiento') {
            showToast(`Mesa ${mesa_numero} está en mantenimiento y no puede recibir pedidos`, 'error'); return;
        }
        window._mesaPedidoEsReserva = estadoMesaSel === 'reserva';
    } else {
        window._mesaPedidoEsReserva = false;
    }

    const esDomicilio = ubicacion === 'domicilio_recoge' || ubicacion === 'domicilio_envio';
    let cliente_celular  = null;
    let cliente_direccion = null;

    const esDomicilioEnvio = ubicacion === 'domicilio_envio';

    if (esDomicilio) {
        cliente_celular = getPhoneValue('fClienteCelular');
        if (!cliente_celular || !isPhoneValid('fClienteCelular')) {
            showToast('El celular del cliente es obligatorio para pedidos a domicilio', 'error'); return;
        }
        cliente_direccion = document.getElementById('fClienteDireccion')?.value.trim() || null;
        if (esDomicilioEnvio && !cliente_direccion) {
            showToast('La dirección de entrega es obligatoria para pedidos con envío a domicilio', 'error'); return;
        }
    }

    const body = {
        cliente, ubicacion, mesa_numero,
        estado: document.getElementById('fEstado').value,
        cliente_celular, cliente_direccion,
        items: window._pedidoItems.map(i => ({ producto_id: i.producto_id, cantidad: i.cantidad, observacion: i.observacion || null }))
    };

    const domLabel = badgeUbicacion(ubicacion, mesa_numero).replace(/<[^>]*>/g, '');
    const reservaWarn = window._mesaPedidoEsReserva
        ? `<div style="margin-top:10px;padding:8px 12px;background:rgba(102,136,204,.15);border-left:3px solid #6688cc;border-radius:6px;font-size:12px;color:#8aabee;">
               <i class="fas fa-bookmark"></i> <strong>Mesa reservada</strong> — ¿Confirmas que deseas usar esta mesa?
           </div>`
        : '';
    document.getElementById('confirmMsg').innerHTML =
        `¿Confirmar pedido para <strong style="color:var(--color-gold);">${escHtml(cliente)}</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">${body.items.length} producto(s) · ${domLabel.trim()}</span>
         ${esDomicilio && cliente_celular ? `<br><span style="font-size:12px;color:var(--color-gray);"><i class="fas fa-mobile-alt"></i> ${escHtml(cliente_celular)}</span>` : ''}
         ${reservaWarn}`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-receipt"></i> Confirmar pedido';
    document.getElementById('confirmOkBtn').className = `btn ${window._mesaPedidoEsReserva ? 'btn-secondary' : 'btn-primary'}`;
    document.getElementById('confirmOkBtn').onclick = () => { closeConfirm(); executeCreatePedido(body); };
    document.getElementById('confirmModal').classList.add('active');
}

async function executeCreatePedido(body) {
    try {
        const res = await fetch('/api/pedidos', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al crear pedido', 'error'); return; }
        if (_MESA_UBI.includes(body.ubicacion) && body.mesa_numero) {
            window._recentMesas = window._recentMesas || {};
            if (!window._recentMesas[body.ubicacion]) window._recentMesas[body.ubicacion] = [];
            const arr = window._recentMesas[body.ubicacion];
            const idx = arr.indexOf(body.mesa_numero);
            if (idx >= 0) arr.splice(idx, 1);
            arr.push(body.mesa_numero);
            // Si la mesa estaba reservada, liberar la reserva al confirmar el pedido
            if ((window._mesaEstados || {})[body.mesa_numero] === 'reserva') {
                await fetch(`/api/mesas/${body.mesa_numero}/estado`, { method: 'DELETE' }).catch(() => {});
                delete window._mesaEstados[body.mesa_numero];
            }
        }
        showToast('Pedido creado exitosamente');
        closeModal();
        loadPedidos();
        if (currentSection === 'mesas') loadMesas();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

async function openEditPedido(id) {
    try {
        const res = await fetch(`/api/pedidos/${id}`);
        const p = await res.json();
        document.getElementById('modalTitle').textContent = `Editar Pedido #${id}`;
        document.getElementById('modalBody').innerHTML = `
            <div class="form-group">
                <label class="form-label">Nombre del Cliente *</label>
                <input type="text" class="form-input" id="fCliente" value="${escHtml(p.cliente)}" maxlength="60">
            </div>
            ${ubicacionSelectorHTML(p.ubicacion || '', p.mesa_numero || null)}
            <div id="clienteDomicilioSection" style="display:none;background:rgba(212,175,55,.06);border:1px solid rgba(212,175,55,.18);border-radius:10px;padding:14px 16px;margin-bottom:14px;">
                <p style="font-size:11px;color:var(--color-gold);text-transform:uppercase;font-weight:700;letter-spacing:.8px;margin:0 0 14px;"><i class="fas fa-motorcycle"></i> Datos del Cliente — Domicilio</p>
                <div class="form-group">
                    <label class="form-label">Celular del Cliente *</label>
                    <div id="fClienteCelularWrap"></div>
                    <div id="clienteLookupStatus" style="min-height:18px;margin-top:6px;font-size:12px;"></div>
                </div>
                <div class="form-group">
                    <label class="form-label">Dirección de entrega <span style="font-weight:400;color:var(--color-gray);">(opcional)</span></label>
                    <input type="text" class="form-input" id="fClienteDireccion" value="${escHtml(p.cliente_direccion||'')}" placeholder="Calle, barrio, referencias..." maxlength="255">
                </div>
                <input type="hidden" id="fClienteId" value="">
            </div>
            <div class="form-group">
                <label class="form-label">Estado</label>
                <select class="form-select" id="fEstado">
                    ${['pendiente','en_proceso','cancelado'].map(e =>
                        `<option value="${e}" ${p.estado===e?'selected':''}>${estadoLabel(e)}</option>`).join('')}
                    ${p.estado === 'completado' ? `<option value="completado" selected>${estadoLabel('completado')}</option>` : ''}
                </select>
                <p style="font-size:11px;color:var(--color-gray);margin-top:4px;"><i class="fas fa-info-circle"></i> "Completado" se asigna automáticamente al confirmar la venta.</p>
            </div>
            `;
        initDomicilioSection(p.cliente_celular || '', p.cliente_direccion || '');
        actualizarSeccionDomicilio();
        attachCharCounter('fCliente', 60);
        modalSaveHandler = () => saveEditPedido(id);
        openModal();
    } catch (e) { showToast('Error al cargar pedido', 'error'); }
}

async function saveEditPedido(id) {
    const cliente   = document.getElementById('fCliente').value.trim();
    const ubicacion = document.getElementById('fUbicacion')?.value || null;
    if (!cliente) { showToast('El cliente es requerido', 'error'); return; }
    if (cliente.length > 60) { showToast('El nombre del cliente no puede superar 60 caracteres', 'error'); return; }

    const esMesa = _MESA_UBI.includes(ubicacion);
    const mesa_numero = esMesa ? (parseInt(document.getElementById('fMesa')?.value) || null) : null;
    if (esMesa && !mesa_numero) { showToast('Selecciona el número de mesa', 'error'); return; }

    const esDomicilio = ubicacion === 'domicilio_recoge' || ubicacion === 'domicilio_envio';
    let cliente_celular  = null;
    let cliente_direccion = null;
    if (esDomicilio) {
        cliente_celular = getPhoneValue('fClienteCelular');
        if (!cliente_celular || !isPhoneValid('fClienteCelular')) {
            showToast('El celular del cliente es obligatorio para pedidos a domicilio', 'error'); return;
        }
        cliente_direccion = document.getElementById('fClienteDireccion')?.value.trim() || null;
    }

    const body = {
        cliente,
        estado: document.getElementById('fEstado').value,
        ubicacion, mesa_numero, cliente_celular, cliente_direccion
    };
    try {
        const res = await fetch(`/api/pedidos/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al actualizar', 'error'); return; }
        showToast('Pedido actualizado exitosamente');
        closeModal();
        loadPedidos();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

// ============================================================
// VENTAS
// ============================================================
async function loadVentas() {
    try {
        const res = await fetch('/api/ventas');
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al cargar ventas', 'error'); return; }
        allVentas = Array.isArray(data) ? data : [];
        const completadas = allVentas.filter(v => v.estado === 'completada');
        const canceladas = allVentas.filter(v => v.estado === 'cancelada');
        const totalDia = completadas.reduce((s, v) => s + parseFloat(v.total || 0), 0);
        document.getElementById('ventaTotalDia').textContent = formatCurrency(totalDia);
        document.getElementById('ventasCompletadas').textContent = completadas.length;
        document.getElementById('ventasCanceladas').textContent = canceladas.length;
        renderVentas();
    } catch (e) { showToast('Error al cargar ventas', 'error'); }
}

function filterVentas(value) {
    ventaSearch = value.trim().toLowerCase();
    renderVentas();
}

function renderVentas() {
    const tbody = document.getElementById('bodyVentas');
    const list = ventaSearch
        ? allVentas.filter(v =>
            (v.pedido_cliente || '').toLowerCase().includes(ventaSearch) ||
            (v.fecha || '').includes(ventaSearch))
        : allVentas;
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Sin ventas registradas</td></tr>';
        return;
    }
    tbody.innerHTML = list.map(v => `
        <tr>
            <td>#${v.id}</td>
            <td>${v.usuario_nombre || '—'}</td>
            <td>${v.pedido_id ? `<a href="#" onclick="viewPedido(${v.pedido_id});return false;">#${v.pedido_id} — ${escHtml(v.pedido_cliente || '')}</a>` : '—'}</td>
            <td><span class="badge badge-info">${capitalize(v.metodo_pago || 'efectivo')}</span></td>
            <td><strong>${formatCurrency(v.total)}</strong></td>
            <td>${badgeEstadoVenta(v.estado)}</td>
            <td>${formatDate(v.fecha)}</td>
            <td class="actions-cell">
                ${v.estado === 'pendiente'
                    ? `<button class="btn-action" style="color:#4caf50;border-color:rgba(76,175,80,0.35);" onclick="confirmarVenta(${v.id})" title="Confirmar venta"><i class="fas fa-check-circle"></i></button>`
                    : ''}
                <button class="btn-action btn-edit" onclick="openEditVenta(${v.id})" title="Editar"><i class="fas fa-edit"></i></button>
                <button class="btn-action btn-delete" onclick="confirmDelete('venta', ${v.id}, 'Venta #${v.id}')" title="Eliminar"><i class="fas fa-trash"></i></button>
            </td>
        </tr>`).join('');
}

async function openCreateVenta() {
    try {
        const resP = await fetch('/api/pedidos');
        const pedidos = await resP.json().catch(() => []);
        document.getElementById('modalTitle').textContent = 'Nueva Venta';
        document.getElementById('modalBody').innerHTML = `
            <div class="form-group">
                <label class="form-label">Pedido asociado</label>
                <select class="form-select" id="fPedidoId" onchange="calcVentaTotal()">
                    <option value="">Sin pedido (venta directa)</option>
                    ${pedidos.map(p => `<option value="${p.id}" data-total="${p.total}">#${p.id} - ${p.cliente} (${formatCurrency(p.total)})</option>`).join('')}
                </select>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
                <div class="form-group">
                    <label class="form-label">Total *</label>
                    <input type="number" class="form-input" id="fTotal" placeholder="0.00" step="0.01" min="0">
                </div>
                <div class="form-group">
                    <label class="form-label">Método de Pago</label>
                    <select class="form-select" id="fMetodoPago">
                        <option value="efectivo">Efectivo</option>
                        <option value="tarjeta">Tarjeta</option>
                        <option value="transferencia">Transferencia</option>
                        <option value="otro">Otro</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Estado</label>
                <select class="form-select" id="fEstado">
                    <option value="completada">Completada</option>
                    <option value="pendiente">Pendiente</option>
                    <option value="cancelada">Cancelada</option>
                </select>
            </div>`;
        modalSaveHandler = saveCreateVenta;
        openModal();
    } catch (e) { showToast('Error al preparar formulario', 'error'); }
}

function calcVentaTotal() {
    const sel = document.getElementById('fPedidoId');
    if (sel.value) {
        const total = sel.selectedOptions[0].getAttribute('data-total');
        document.getElementById('fTotal').value = total;
    }
}

async function saveCreateVenta() {
    const body = {
        pedido_id: document.getElementById('fPedidoId').value || null,
        total: parseFloat(document.getElementById('fTotal').value),
        metodo_pago: document.getElementById('fMetodoPago').value,
        estado: document.getElementById('fEstado').value
    };
    if (!body.total || isNaN(body.total) || body.total <= 0) {
        showToast('El total debe ser un valor positivo', 'error'); return;
    }
    document.getElementById('confirmMsg').innerHTML =
        `¿Registrar venta por <strong style="color:var(--color-gold);">${formatCurrency(body.total)}</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">Método: ${capitalize(body.metodo_pago)}</span>`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-cash-register"></i> Registrar venta';
    document.getElementById('confirmOkBtn').className = 'btn btn-primary';
    document.getElementById('confirmOkBtn').onclick = () => { closeConfirm(); executeCreateVenta(body); };
    document.getElementById('confirmModal').classList.add('active');
}

async function executeCreateVenta(body) {
    try {
        const res = await fetch('/api/ventas', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al registrar venta', 'error'); return; }
        showToast('Venta registrada exitosamente');
        closeModal();
        loadVentas();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

async function openEditVenta(id) {
    try {
        const res = await fetch(`/api/ventas/${id}`);
        const v = await res.json();
        document.getElementById('modalTitle').textContent = `Editar Venta #${id}`;
        document.getElementById('modalBody').innerHTML = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
                <div class="form-group">
                    <label class="form-label">Estado</label>
                    <select class="form-select" id="fEstado">
                        ${['completada','pendiente','cancelada'].map(e =>
                            `<option value="${e}" ${v.estado===e?'selected':''}>${capitalize(e)}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Método de Pago</label>
                    <select class="form-select" id="fMetodoPago">
                        ${['efectivo','tarjeta','transferencia','otro'].map(m =>
                            `<option value="${m}" ${v.metodo_pago===m?'selected':''}>${capitalize(m)}</option>`).join('')}
                    </select>
                </div>
            </div>`;
        modalSaveHandler = () => saveEditVenta(id);
        openModal();
    } catch (e) { showToast('Error al cargar venta', 'error'); }
}

async function saveEditVenta(id) {
    const body = {
        estado: document.getElementById('fEstado').value,
        metodo_pago: document.getElementById('fMetodoPago').value
    };
    try {
        const res = await fetch(`/api/ventas/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al actualizar', 'error'); return; }
        showToast('Venta actualizada exitosamente');
        closeModal();
        loadVentas();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

function confirmarVenta(id) {
    document.getElementById('modalTitle').textContent = `Confirmar Venta #${id}`;
    document.getElementById('modalBody').innerHTML = `
        <p style="color:var(--color-gray);margin-bottom:20px;">
            Al confirmar, la venta pasará a <strong style="color:#4caf50;">Completada</strong> y el pedido asociado quedará <strong style="color:#4caf50;">Completado</strong> automáticamente.
        </p>
        <div class="form-group">
            <label class="form-label">Método de Pago *</label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;" id="metodoPagoGrid">
                ${[
                    {v:'efectivo',       icon:'fa-money-bill-wave', label:'Efectivo'},
                    {v:'tarjeta',        icon:'fa-credit-card',     label:'Tarjeta'},
                    {v:'transferencia',  icon:'fa-mobile-alt',      label:'Transferencia'},
                    {v:'otro',           icon:'fa-ellipsis-h',      label:'Otro'}
                ].map(m => `
                    <button type="button" class="ubicacion-btn${m.v === 'efectivo' ? ' active' : ''}"
                            onclick="selectMetodoPago(this,'${m.v}')"
                            style="padding:12px;font-size:13px;">
                        <i class="fas ${m.icon}" style="margin-right:6px;"></i>${m.label}
                    </button>`).join('')}
            </div>
            <input type="hidden" id="fMetodoPago" value="efectivo">
        </div>`;
    modalSaveHandler = () => saveConfirmarVenta(id);
    openModal();
}

function selectMetodoPago(btn, metodo) {
    document.querySelectorAll('#metodoPagoGrid .ubicacion-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('fMetodoPago').value = metodo;
}

async function saveConfirmarVenta(id) {
    const metodo_pago = document.getElementById('fMetodoPago')?.value || 'efectivo';
    try {
        const res = await fetch(`/api/ventas/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado: 'completada', metodo_pago })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al confirmar venta', 'error'); return; }
        showToast('Venta confirmada — pedido marcado como completado');
        closeModal();
        loadVentas();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

// ============================================================
// FACTURACIÓN
// ============================================================
async function loadFacturacion(silent = false) {
    try {
        const [resF, resStats] = await Promise.all([
            fetch('/api/facturacion'),
            fetch('/api/facturacion/stats')
        ]);
        const dataF = await resF.json();
        const stats = await resStats.json();
        if (!resF.ok) { if (!silent) showToast(dataF.error || 'Error al cargar facturas', 'error'); return; }
        allFacturas = Array.isArray(dataF) ? dataF : [];
        document.getElementById('factTotal').textContent = stats.total || 0;
        document.getElementById('factPagadas').textContent = stats.pagadas || 0;
        document.getElementById('factPendientes').textContent = stats.pendientes || 0;
        document.getElementById('factCobrado').textContent = formatCurrency(stats.total_cobrado || 0);
        renderFacturas();
        const luEl = document.getElementById('factLastUpdate');
        if (luEl) {
            const t = new Date();
            luEl.textContent = `Actualizado ${t.toLocaleTimeString('es-CO', {hour:'2-digit', minute:'2-digit', second:'2-digit'})}`;
        }
    } catch (e) { if (!silent) showToast('Error al cargar facturación', 'error'); }
}

// Calcula el tiempo restante hasta el próximo reinicio a las 02:00 AM
function _factNextReset() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 2, 0, 0, 0);
    if (now.getHours() >= 2) next.setDate(next.getDate() + 1);
    return next;
}

function _updateFactTimers() {
    const diff = _factNextReset() - new Date();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const el = document.getElementById('factNextReset');
    if (el) el.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

// Actualización automática de la lista de pedidos activos (cada 15s, refresco silencioso)
function initFacturacionAutoRefresh() {
    clearInterval(_facturaInterval);
    clearInterval(_factTimerInterval);
    _facturaInterval = setInterval(() => {
        const modalAbierto = document.querySelector('.modal.active, #mainModal.active, #detailModal.active, #confirmModal.active');
        if (!modalAbierto) loadFacturacion(true);
    }, 15000);
    _factTimerInterval = setInterval(_updateFactTimers, 1000);
    _updateFactTimers();
}

function stopFacturacionAutoRefresh() {
    clearInterval(_facturaInterval);
    clearInterval(_factTimerInterval);
    _facturaInterval = null;
    _factTimerInterval = null;
}

function filterFacturas(value) {
    facturaSearch = value.trim().toLowerCase();
    renderFacturas();
}

function renderFacturas() {
    let filtered = facturaFilter ? allFacturas.filter(f => f.estado === facturaFilter) : allFacturas;
    if (facturaSearch) {
        filtered = filtered.filter(f =>
            (f.cliente || '').toLowerCase().includes(facturaSearch) ||
            (f.fecha || '').includes(facturaSearch));
    }
    const tbody = document.getElementById('bodyFacturas');
    if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Sin facturas encontradas</td></tr>';
        return;
    }
    tbody.innerHTML = filtered.map(f => `
        <tr${f.estado === 'pendiente' ? ' style="background:rgba(255,152,0,0.03);"' : ''}>
            <td style="color:var(--color-gray);font-size:12px;">#${f.id}</td>
            <td><strong>${escHtml(f.cliente)}</strong>${f.pedido_id ? `<br><span style="font-size:11px;color:var(--color-gray);">Pedido #${f.pedido_id}</span>` : ''}</td>
            <td>${formatCurrency(f.subtotal)}</td>
            <td><strong style="color:var(--color-gold);font-size:15px;">${formatCurrency(f.total)}</strong></td>
            <td>${badgeEstadoFactura(f.estado)}</td>
            <td style="font-size:12px;">${formatDate(f.fecha)}</td>
            <td class="actions-cell">
                <button class="btn-action btn-view" onclick="verDetalleFactura(${f.id})" title="Ver detalle y confirmar"><i class="fas fa-eye"></i></button>
                ${f.estado === 'pendiente'
                    ? `<button class="btn btn-primary btn-sm" style="padding:5px 12px;font-size:12px;border-radius:6px;" onclick="cobrarFactura(${f.id})" title="Cobrar esta factura"><i class="fas fa-cash-register"></i> Cobrar</button>`
                    : ''}
            </td>
        </tr>`).join('');
}

function setFacturaFilter(btn, filter) {
    document.querySelectorAll('#section-facturacion .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    facturaFilter = filter;
    renderFacturas();
}

async function openCreateFactura() {
    try {
        const resP = await fetch('/api/pedidos');
        const pedidos = await resP.json().catch(() => []);
        document.getElementById('modalTitle').textContent = 'Nueva Factura';
        document.getElementById('modalBody').innerHTML = `
            <div class="form-group">
                <label class="form-label">Cliente *</label>
                <input type="text" class="form-input" id="fCliente" placeholder="Nombre del cliente">
            </div>
            <div class="form-group">
                <label class="form-label">Pedido asociado</label>
                <select class="form-select" id="fPedidoId" onchange="calcFacturaTotal()">
                    <option value="">Sin pedido</option>
                    ${pedidos.map(p => `<option value="${p.id}" data-total="${p.total}" data-cliente="${escHtml(p.cliente)}">#${p.id} - ${p.cliente} (${formatCurrency(p.total)})</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Total *</label>
                <input type="number" class="form-input" id="fSubtotal" placeholder="0.00" step="0.01" oninput="calcFacturaTotalManual()">
            </div>
            <div class="form-group">
                <label class="form-label">Total</label>
                <input type="text" class="form-input" id="fTotalCalc" disabled style="font-size:18px;font-weight:700;color:var(--color-gold);opacity:1;">
            </div>
            <div class="form-group">
                <label class="form-label">Observaciones</label>
                <input type="text" class="form-input" id="fObs" placeholder="Notas adicionales...">
            </div>`;
        calcFacturaTotalManual();
        modalSaveHandler = saveCreateFactura;
        openModal();
    } catch (e) { showToast('Error al preparar formulario', 'error'); }
}

function calcFacturaTotal() {
    const sel = document.getElementById('fPedidoId');
    if (sel.value) {
        const opt = sel.selectedOptions[0];
        document.getElementById('fSubtotal').value = opt.getAttribute('data-total');
        document.getElementById('fCliente').value = opt.getAttribute('data-cliente');
    }
    calcFacturaTotalManual();
}

function calcFacturaTotalManual() {
    const sub = parseFloat(document.getElementById('fSubtotal').value) || 0;
    document.getElementById('fTotalCalc').value = formatCurrency(sub);
}

async function saveCreateFactura() {
    const body = {
        pedido_id: document.getElementById('fPedidoId').value || null,
        cliente: document.getElementById('fCliente').value.trim(),
        subtotal: parseFloat(document.getElementById('fSubtotal').value),
        impuesto: 0,
        observaciones: document.getElementById('fObs').value.trim()
    };
    if (!body.cliente) { showToast('El cliente es requerido', 'error'); return; }
    if (!body.subtotal || isNaN(body.subtotal)) { showToast('El total es requerido', 'error'); return; }
    const total = body.subtotal;
    document.getElementById('confirmMsg').innerHTML =
        `¿Crear factura para <strong style="color:var(--color-gold);">${escHtml(body.cliente)}</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">Total: ${formatCurrency(total)}</span>`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-file-invoice-dollar"></i> Crear factura';
    document.getElementById('confirmOkBtn').className = 'btn btn-primary';
    document.getElementById('confirmOkBtn').onclick = () => { closeConfirm(); executeCreateFactura(body); };
    document.getElementById('confirmModal').classList.add('active');
}

async function executeCreateFactura(body) {
    try {
        const res = await fetch('/api/facturacion', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al crear factura', 'error'); return; }
        showToast('Factura creada exitosamente');
        closeModal();
        loadFacturacion();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

// Ver el detalle del pedido vinculado a la factura para confirmarlo antes de cobrar
async function verDetalleFactura(id) {
    try {
        const res = await fetch(`/api/facturacion/${id}`);
        const f = await res.json();
        if (!res.ok) { showToast(f.error || 'Error al cargar el pedido', 'error'); return; }

        document.getElementById('detailModalTitle').textContent =
            `Factura #${f.id} · ${f.cliente}`;

        const detallesHTML = f.detalles && f.detalles.length
            ? `<table class="table">
                <thead><tr><th>Producto</th><th>Precio Unit.</th><th>Cantidad</th><th>Subtotal</th></tr></thead>
                <tbody>
                    ${f.detalles.map(d => `
                        <tr>
                            <td>${escHtml(d.producto_nombre)}</td>
                            <td>${formatCurrency(d.precio_unitario)}</td>
                            <td>${d.cantidad}</td>
                            <td>${formatCurrency(d.subtotal)}</td>
                        </tr>`).join('')}
                </tbody>
               </table>`
            : '<p style="color:var(--color-gray);text-align:center;">Sin items en este pedido</p>';

        document.getElementById('detailModalBody').innerHTML = `
            <div class="detail-grid">
                <div class="detail-item"><span class="detail-label">Cliente</span><span class="detail-value">${escHtml(f.cliente)}</span></div>
                <div class="detail-item"><span class="detail-label">Estado</span><span class="detail-value">${badgeEstadoFactura(f.estado)}</span></div>
                <div class="detail-item"><span class="detail-label">Fecha</span><span class="detail-value">${formatDate(f.fecha)}</span></div>
                ${f.pedido_id ? `<div class="detail-item"><span class="detail-label">Pedido Ref.</span><span class="detail-value">#${f.pedido_id}</span></div>` : ''}
                ${f.observaciones ? `<div class="detail-item" style="grid-column:1/-1;"><span class="detail-label">Observaciones</span><span class="detail-value">${escHtml(f.observaciones)}</span></div>` : ''}
            </div>
            <h3 style="margin:16px 0 12px;color:var(--color-gold);font-size:14px;text-transform:uppercase;">Items del Pedido</h3>
            ${detallesHTML}
            <div style="margin-top:14px;border-top:2px solid var(--color-gold);padding-top:12px;max-width:280px;margin-left:auto;">
                <div style="display:flex;justify-content:space-between;font-size:18px;font-weight:700;color:var(--color-gold);"><span>TOTAL</span><span>${formatCurrency(f.total)}</span></div>
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;flex-wrap:wrap;">
                <button class="btn btn-secondary" onclick="viewFactura(${f.id})"><i class="fas fa-print"></i> Imprimir</button>
                ${f.estado === 'pendiente'
                    ? `<button class="btn btn-primary" onclick="closeDetailModal(); cobrarFactura(${f.id});"><i class="fas fa-cash-register"></i> Confirmar y cobrar</button>`
                    : ''}
            </div>`;
        document.getElementById('detailModal').classList.add('active');
    } catch (e) { showToast('Error al cargar el pedido', 'error'); }
}

// Cobrar una factura pendiente — selección de método de pago antes de confirmar
function cobrarFactura(id) {
    const f = allFacturas.find(x => x.id === id);
    const nombre = f ? escHtml(f.cliente) : `Factura #${id}`;
    const total  = f ? formatCurrency(f.total) : '';

    window._cobrarMetodo = 'efectivo';

    document.getElementById('confirmMsg').innerHTML =
        `¿Confirmar el cobro de <strong style="color:var(--color-gold);">${nombre}</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">Total a cobrar: <strong>${total}</strong></span>`;

    document.getElementById('confirmExtra').innerHTML = `
        <div style="margin-top:14px;">
            <p style="font-size:11px;color:var(--color-gold);text-transform:uppercase;font-weight:700;letter-spacing:.8px;margin:0 0 10px;">
                <i class="fas fa-credit-card"></i> Método de Pago *
            </p>
            <div id="cobrarMetodoBtns" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                ${[
                    { v: 'efectivo',      icon: 'fa-money-bill-wave', label: 'Efectivo' },
                    { v: 'tarjeta',       icon: 'fa-credit-card',     label: 'Tarjeta' },
                    { v: 'transferencia', icon: 'fa-exchange-alt',    label: 'Transferencia' },
                    { v: 'otro',          icon: 'fa-ellipsis-h',      label: 'Otro' }
                ].map(m => `
                    <button type="button"
                        class="ubicacion-btn${m.v === 'efectivo' ? ' active' : ''}"
                        data-metodo="${m.v}"
                        onclick="selectCobrarMetodo(this, '${m.v}')">
                        <i class="fas ${m.icon}"></i><span>${m.label}</span>
                    </button>`).join('')}
            </div>
        </div>`;

    const btn = document.getElementById('confirmOkBtn');
    btn.innerHTML = '<i class="fas fa-cash-register"></i> Cobrar';
    btn.className = 'btn btn-primary';
    btn.onclick = () => { closeConfirm(); executeCobrarFactura(id, window._cobrarMetodo || 'efectivo'); };
    document.getElementById('confirmModal').classList.add('active');
}

function selectCobrarMetodo(btn, metodo) {
    document.querySelectorAll('#cobrarMetodoBtns .ubicacion-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    window._cobrarMetodo = metodo;
}

async function executeCobrarFactura(id, metodo_pago) {
    try {
        const res = await fetch(`/api/facturacion/${id}/cobrar`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ metodo_pago: metodo_pago || 'efectivo' })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al cobrar la factura', 'error'); return; }
        showToast('Factura cobrada exitosamente');
        viewFactura(id);
        loadFacturacion();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

async function viewFactura(id) {
    try {
        const res = await fetch(`/api/facturacion/${id}`);
        const f = await res.json();
        if (!res.ok) { showToast(f.error || 'Error al generar factura', 'error'); return; }

        const fecha = new Date(f.fecha);
        const fechaStr = fecha.toLocaleDateString('es-CO', { day:'2-digit', month:'2-digit', year:'numeric' });
        const horaStr  = fecha.toLocaleTimeString('es-CO', { hour:'2-digit', minute:'2-digit', hour12:true }).toUpperCase();

        const meseroNombre = f.mesero_nombre || '—';
        const mesaLabel    = f.mesa_numero   ? `Mesa ${f.mesa_numero}` : (f.ubicacion ? f.ubicacion.replace('sala1','Sala 1').replace('sala2','Sala 2').replace('terraza','Terraza') : '—');

        const itemsHTML = (f.detalles && f.detalles.length)
            ? f.detalles.map(d => {
                const subtotal = formatCOP(d.subtotal);
                const nombre   = escHtml(d.producto_nombre);
                const obs      = d.observacion ? `<div class="obs">${escHtml(d.observacion)}</div>` : '';
                return `<tr>
                    <td class="c">${d.cantidad}</td>
                    <td class="n">${nombre}${obs}</td>
                    <td class="r">${subtotal}</td>
                </tr>`;
            }).join('')
            : `<tr><td colspan="3" class="c">Sin productos</td></tr>`;

        // Contenido del ticket
        const contenido = `
  <div class="tk-titulo">LA MILAGROSA AL CARBON</div>
  <div class="tk-sub">NIT 1091654160</div>
  <div class="tk-sub">KDX 52A-06 MIRADORES DEL LAGO</div>
  <hr class="tk-hr">
  <div class="tk-info">
    <div>Fecha: <strong>${fechaStr} ${horaStr}</strong></div>
    <div>Mesero: <strong>${escHtml(meseroNombre)}</strong></div>
    <div>Mesa: <strong>${escHtml(mesaLabel)}</strong></div>
  </div>
  <hr class="tk-hr">
  <table class="tk-tabla">
    <thead><tr>
      <th class="tk-c">Cant</th>
      <th class="tk-n">Nombre</th>
      <th class="tk-r">Total</th>
    </tr></thead>
    <tbody>${itemsHTML}</tbody>
  </table>
  <hr class="tk-hr">
  <div class="tk-total-bloque">
    <div class="tk-total-label">TOTAL A PAGAR</div>
    <div class="tk-total-valor">${formatCOP(f.total)}</div>
  </div>
  <hr class="tk-hr">
  <div class="tk-propina">PROPINA VOLUNTARIA</div>`;

        const css = `
            @page { size: 80mm 297mm; margin: 0; }
            @media print {
                body > *:not(#_tkPrintDiv) { display: none !important; }
                #_tkPrintDiv {
                    display: block !important;
                    width: 80mm;
                    min-height: 297mm;
                    padding: 4mm 4.95mm;
                    box-sizing: border-box;
                    font-family: 'Courier New', Courier, monospace;
                    font-size: 12px;
                    color: #000 !important;
                    background: #fff !important;
                }
            }
            #_tkPrintDiv { display: none; }
            .tk-titulo{font-size:14px;font-weight:bold;text-align:center;line-height:1.3;}
            .tk-sub{text-align:center;font-size:11px;line-height:1.5;}
            .tk-hr{border:none;border-top:1px dashed #000;margin:5px 0;}
            .tk-info{font-size:11px;line-height:1.8;}
            .tk-tabla{width:100%;border-collapse:collapse;font-size:11px;}
            .tk-tabla thead th{font-weight:bold;padding:2px 0;}
            .tk-tabla tbody td{padding:2px 0;vertical-align:top;}
            .tk-c{text-align:center;width:10mm;}
            .tk-r{text-align:right;width:18mm;white-space:nowrap;}
            .tk-n{padding-left:2mm;}
            .obs{font-size:10px;padding-left:2mm;font-style:italic;}
            .tk-total-bloque{text-align:center;margin:6px 0;}
            .tk-total-label{font-size:12px;font-weight:bold;}
            .tk-total-valor{font-size:16px;font-weight:bold;}
            .tk-propina{text-align:center;font-size:11px;font-weight:bold;margin:6px 0;}
        `;

        // Inyectar contenido
        let tkDiv = document.getElementById('_tkPrintDiv');
        if (!tkDiv) {
            tkDiv = document.createElement('div');
            tkDiv.id = '_tkPrintDiv';
            document.body.appendChild(tkDiv);
        }
        tkDiv.innerHTML = contenido;

        // Cargar CSS como blob para garantizar que @page esté listo antes de imprimir
        const oldLink = document.getElementById('_tkPrintLink');
        if (oldLink) oldLink.remove();

        const blob = new Blob([css], { type: 'text/css' });
        const cssUrl = URL.createObjectURL(blob);
        const link = document.createElement('link');
        link.id = '_tkPrintLink';
        link.rel = 'stylesheet';
        link.href = cssUrl;

        link.onload = () => {
            window.print();
            window.addEventListener('afterprint', () => {
                tkDiv.innerHTML = '';
                link.remove();
                URL.revokeObjectURL(cssUrl);
            }, { once: true });
        };

        document.head.appendChild(link);

    } catch (e) { showToast('Error al generar factura', 'error'); }
}

function formatCOP(valor) {
    const n = parseFloat(valor) || 0;
    return '$' + Math.round(n).toLocaleString('es-CO');
}

// ============================================================
// ESTADÍSTICAS
// ============================================================
async function loadEstadisticas() {
    const inicio = document.getElementById('statInicio').value;
    const fin = document.getElementById('statFin').value;
    try {
        const res = await fetch(`/api/estadisticas/resumen?inicio=${inicio}&fin=${fin}`);
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al cargar estadísticas', 'error'); return; }

        document.getElementById('statIngresos').textContent = formatCurrency(data.resumen.total_ingresos || 0);
        document.getElementById('statVentas').textContent = data.resumen.cantidad_ventas || 0;
        document.getElementById('statPedidos').textContent = data.resumen.cantidad_pedidos || 0;
        document.getElementById('statCompletados').textContent = data.resumen.completados || 0;

        _lastVentasPorDia = data.ventasPorDia || [];
        renderChartVentas(_lastVentasPorDia);
        renderChartPedidos(data.pedidosPorEstado || []);
        renderChartProductos(data.topProductos || []);
        renderTopProductosTable(data.topProductos || []);
        renderRendimientoUsuarios(data.rendimientoUsuarios || []);
        loadPrediccion();
    } catch (e) { showToast('Error al cargar estadísticas', 'error'); }
}

function setChartView(btn, view) {
    document.querySelectorAll('#chartViewTabs .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    chartView = view;
    const titles = { diario: 'Ventas por Día', semanal: 'Ventas por Semana', mensual: 'Ventas por Mes' };
    const titleEl = document.getElementById('chartVentasTitle');
    if (titleEl) titleEl.textContent = titles[view];
    renderChartVentas(_lastVentasPorDia);
}

function renderChartVentas(ventas) {
    _lastVentasPorDia = ventas;
    const ctx = document.getElementById('chartVentas').getContext('2d');
    if (chartVentas) chartVentas.destroy();

    const normDate = d => (typeof d === 'string' ? d : new Date(d).toISOString()).split('T')[0];
    const isLight  = document.body.getAttribute('data-theme') === 'light';
    const muted    = isLight ? '#555' : '#808080';
    const grid     = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
    const meses    = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

    let labels = [], dataPoints = [], bgColors = [], borderColors = [], legendItems = [];

    if (chartView === 'diario') {
        const inicio = document.getElementById('statInicio')?.value;
        const fin    = document.getElementById('statFin')?.value;

        if (!inicio || !fin || !ventas.length) {
            // fallback: just plot what we have
            labels     = ventas.map(v => normDate(v.fecha));
            dataPoints = ventas.map(v => parseFloat(v.total));
            bgColors   = 'rgba(212,175,55,0.75)';
            borderColors = '#d4af37';
        } else {
            const ventaMap = {};
            ventas.forEach(v => { ventaMap[normDate(v.fecha)] = parseFloat(v.total); });

            const cur = new Date(inicio + 'T12:00:00');
            const end = new Date(fin    + 'T12:00:00');
            const dias = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

            while (cur <= end) {
                const dateStr = cur.toISOString().split('T')[0];
                const dow     = cur.getDay(); // 0=Dom 1=Lun 2=Mar
                const noLab   = dow === 1 || dow === 2;

                labels.push(`${dias[dow]} ${cur.getDate()}/${cur.getMonth()+1}`);
                dataPoints.push(ventaMap[dateStr] || 0);

                if (noLab) {
                    bgColors.push('rgba(100,100,100,0.30)');
                    borderColors.push('rgba(140,140,140,0.45)');
                } else if (!ventaMap[dateStr]) {
                    bgColors.push('rgba(212,175,55,0.12)');
                    borderColors.push('rgba(212,175,55,0.25)');
                } else {
                    bgColors.push('rgba(212,175,55,0.78)');
                    borderColors.push('#d4af37');
                }
                cur.setDate(cur.getDate() + 1);
            }
        }

        legendItems = [
            { text: 'Día trabajado',          fs: 'rgba(212,175,55,0.78)', ss: '#d4af37' },
            { text: 'No laborable (Lun/Mar)', fs: 'rgba(100,100,100,0.30)', ss: 'rgba(140,140,140,0.45)' },
        ];

    } else if (chartView === 'semanal') {
        const weekMap = new Map();
        ventas.forEach(v => {
            const d   = new Date(normDate(v.fecha) + 'T12:00:00');
            const dow = d.getDay();
            const mon = new Date(d);
            mon.setDate(d.getDate() + (dow === 0 ? -6 : 1 - dow));
            const key = mon.toISOString().split('T')[0];
            weekMap.set(key, (weekMap.get(key) || 0) + parseFloat(v.total));
        });

        [...weekMap.keys()].sort().forEach(monStr => {
            const mon = new Date(monStr + 'T12:00:00');
            const sun = new Date(mon);
            sun.setDate(mon.getDate() + 6);
            labels.push(
                `${mon.getDate()} ${meses[mon.getMonth()]} — ${sun.getDate()} ${meses[sun.getMonth()]}`
            );
            dataPoints.push(weekMap.get(monStr));
            bgColors.push('rgba(212,175,55,0.78)');
            borderColors.push('#d4af37');
        });

    } else { // mensual
        const monthMap = new Map();
        const mesesLargo = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                            'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
        ventas.forEach(v => {
            const d   = new Date(normDate(v.fecha) + 'T12:00:00');
            const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
            monthMap.set(key, (monthMap.get(key) || 0) + parseFloat(v.total));
        });

        [...monthMap.keys()].sort().forEach(key => {
            const [y, m] = key.split('-');
            labels.push(`${mesesLargo[parseInt(m)-1]} ${y}`);
            dataPoints.push(monthMap.get(key));
            bgColors.push('rgba(212,175,55,0.78)');
            borderColors.push('#d4af37');
        });
    }

    chartVentas = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: chartView === 'semanal' ? 'Ingresos semanales'
                     : chartView === 'mensual' ? 'Ingresos mensuales' : 'Ingresos del día',
                data: dataPoints,
                backgroundColor: bgColors,
                borderColor: borderColors,
                borderWidth: 1,
                borderRadius: 5,
                borderSkipped: false,
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: chartView === 'diario' && legendItems.length > 0,
                    labels: {
                        color: muted,
                        font: { size: 11 },
                        generateLabels: () => legendItems.map(l => ({
                            text: l.text,
                            fillStyle: l.fs,
                            strokeStyle: l.ss,
                            lineWidth: 1,
                            hidden: false,
                        }))
                    }
                },
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const val = ctx.parsed.y;
                            if (val === 0 && chartView === 'diario') return ' No laborable';
                            return ` $${val.toLocaleString('es-CO')}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: muted, maxRotation: 45, font: { size: 11 } },
                    grid: { color: grid }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: muted,
                        callback: v => v >= 1_000_000
                            ? '$' + (v / 1_000_000).toFixed(1) + 'M'
                            : '$' + (v / 1000).toFixed(0) + 'k'
                    },
                    grid: { color: grid }
                }
            }
        }
    });
}

function renderChartPedidos(pedidos) {
    const ctx = document.getElementById('chartPedidos').getContext('2d');
    if (chartPedidos) chartPedidos.destroy();
    const colors = { pendiente: '#ffc107', en_proceso: '#2196f3', completado: '#4caf50', cancelado: '#c41e3a' };
    chartPedidos = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: pedidos.map(p => estadoLabel(p.estado)),
            datasets: [{
                data: pedidos.map(p => p.cantidad),
                backgroundColor: pedidos.map(p => colors[p.estado] || '#808080'),
                borderColor: '#1a1a1a',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { labels: { color: '#fff' } } }
        }
    });
}

function renderChartProductos(productos) {
    const ctx = document.getElementById('chartProductos').getContext('2d');
    if (chartProductos) chartProductos.destroy();
    chartProductos = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: productos.map(p => p.nombre),
            datasets: [{
                label: 'Unidades Vendidas',
                data: productos.map(p => p.total_vendido),
                backgroundColor: 'rgba(212,175,55,0.7)',
                borderColor: '#d4af37',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { labels: { color: '#fff' } } },
            scales: {
                x: { ticks: { color: '#808080' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                y: { ticks: { color: '#808080' }, grid: { color: 'rgba(255,255,255,0.05)' } }
            }
        }
    });
}

function renderTopProductosTable(productos) {
    const tbody = document.getElementById('bodyTopProductos');
    if (!productos.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Sin datos en el período seleccionado</td></tr>';
        return;
    }
    tbody.innerHTML = productos.map((p, i) => `
        <tr>
            <td><strong>#${i+1}</strong></td>
            <td>${p.nombre}</td>
            <td>${p.total_vendido}</td>
            <td>${formatCurrency(p.total_ingresos)}</td>
        </tr>`).join('');
}

function renderRendimientoUsuarios(usuarios) {
    const tbody = document.getElementById('bodyRendimientoUsuarios');
    if (!usuarios || !usuarios.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Sin datos en el período seleccionado</td></tr>';
        return;
    }
    tbody.innerHTML = usuarios.map(u => {
        const pct = u.total_pedidos > 0
            ? Math.round((u.completados / u.total_pedidos) * 100)
            : 0;
        const pctColor = pct >= 70 ? '#4caf50' : pct >= 40 ? '#ffc107' : '#c41e3a';
        const tieneActividad = u.total_ventas > 0 || u.total_pedidos > 0;
        return `
        <tr${!tieneActividad ? ' style="opacity:0.5;"' : ''}>
            <td>
                <div style="display:flex;align-items:center;gap:10px;">
                    <div class="user-avatar" style="width:32px;height:32px;font-size:13px;flex-shrink:0;">
                        ${escHtml(u.nombre.charAt(0).toUpperCase())}
                    </div>
                    <strong>${escHtml(u.nombre)}</strong>
                </div>
            </td>
            <td>${badgeRol(u.rol)}</td>
            <td>
                <span class="badge badge-gold" style="font-size:13px;padding:5px 12px;">
                    <i class="fas fa-cash-register"></i> ${u.total_ventas}
                </span>
            </td>
            <td><strong style="color:var(--color-gold);">${formatCurrency(u.monto_ventas)}</strong></td>
            <td><span class="badge badge-secondary">${u.total_pedidos}</span></td>
            <td><span class="badge badge-success"><i class="fas fa-check"></i> ${u.completados}</span></td>
            <td><span class="badge badge-danger"><i class="fas fa-times"></i> ${u.cancelados}</span></td>
            <td>
                <div style="display:flex;align-items:center;gap:8px;min-width:100px;">
                    <div style="flex:1;height:6px;background:rgba(128,128,128,0.2);border-radius:3px;">
                        <div style="width:${pct}%;height:100%;background:${pctColor};border-radius:3px;transition:width 0.6s ease;"></div>
                    </div>
                    <span style="color:${pctColor};font-size:12px;font-weight:700;min-width:32px;">${pct}%</span>
                </div>
            </td>
        </tr>`;
    }).join('');
}

async function loadPrediccion() {
    try {
        const res = await fetch('/api/estadisticas/prediccion');
        const data = await res.json();
        if (!res.ok) return;
        renderPrediccion(data.predicciones || [], data.siguiente_dia_num);
    } catch (e) { /* silent — prediccion is secondary info */ }
}

function renderPrediccion(predicciones, siguienteDiaNum) {
    const container = document.getElementById('prediccionContainer');
    if (!predicciones.length) {
        container.innerHTML = '<p style="color:var(--color-gray);text-align:center;padding:20px;">Sin datos históricos para predicción</p>';
        return;
    }

    const tendenciaIcon  = { creciente: '↗', decreciente: '↘', estable: '→', sin_tendencia: '—', sin_datos: '—' };
    const tendenciaColor = { creciente: '#4caf50', decreciente: '#c41e3a', estable: '#ffc107', sin_tendencia: '#808080', sin_datos: '#808080' };
    const tendenciaLabel = { creciente: 'Creciente', decreciente: 'Decreciente', estable: 'Estable', sin_tendencia: '—', sin_datos: '—' };
    const confianzaColor = { alta: '#4caf50', media: '#ffc107', baja: '#ff9800', muy_baja: '#c41e3a', ninguna: '#808080' };
    const confianzaBg    = { alta: '76,175,80', media: '255,193,7', baja: '255,152,0', muy_baja: '196,30,58', ninguna: '128,128,128' };
    const confianzaLabel = { alta: 'Alta', media: 'Media', baja: 'Baja', muy_baja: 'Muy baja', ninguna: 'Sin datos' };

    // Display order: Mon→Sun
    const diasOrder = [2, 3, 4, 5, 6, 7, 1];
    const ordenadas = diasOrder.map(d => predicciones.find(p => p.dia_num === d)).filter(Boolean);

    container.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;padding:8px 0;">
            ${ordenadas.map(p => {
                const esSiguiente = p.dia_num === siguienteDiaNum;
                const sinDatos    = p.num_registros === 0;
                return `
                <div style="background:var(--color-surface);border:${esSiguiente ? '2px solid var(--color-gold)' : '1px solid rgba(255,255,255,0.08)'};border-radius:12px;padding:16px;position:relative;${sinDatos ? 'opacity:0.5;' : ''}">
                    ${esSiguiente ? '<span style="position:absolute;top:-10px;right:12px;background:var(--color-gold);color:#1a1a1a;font-size:10px;font-weight:700;padding:2px 8px;border-radius:8px;letter-spacing:0.5px;">MAÑANA</span>' : ''}
                    <div style="font-size:15px;font-weight:700;color:var(--color-text);margin-bottom:2px;">${p.dia_nombre}</div>
                    <div style="font-size:10px;color:var(--color-gray);margin-bottom:12px;">${p.num_registros} ${p.num_registros === 1 ? 'registro' : 'registros'} históricos</div>
                    ${sinDatos ? `
                        <div style="text-align:center;color:var(--color-gray);font-size:12px;padding:12px 0;"><i class="fas fa-ban" style="margin-right:4px;"></i>Sin datos históricos</div>
                    ` : `
                        <div style="margin-bottom:10px;">
                            <div style="font-size:10px;color:var(--color-gray);margin-bottom:2px;">Ingresos estimados</div>
                            <div style="font-size:20px;font-weight:700;color:var(--color-gold);">${formatCurrency(p.prediccion_ingresos)}</div>
                        </div>
                        <div style="display:flex;gap:8px;margin-bottom:12px;">
                            <div style="flex:1;background:rgba(255,255,255,0.04);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:10px;color:var(--color-gray);">Ventas</div>
                                <div style="font-size:14px;font-weight:700;">${p.prediccion_ventas}</div>
                            </div>
                            <div style="flex:1;background:rgba(255,255,255,0.04);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:10px;color:var(--color-gray);">Pedidos</div>
                                <div style="font-size:14px;font-weight:700;">${p.prediccion_pedidos}</div>
                            </div>
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                            <span style="font-size:12px;font-weight:700;color:${tendenciaColor[p.tendencia]};">${tendenciaIcon[p.tendencia]} ${tendenciaLabel[p.tendencia]}</span>
                            <span style="font-size:10px;padding:2px 8px;border-radius:6px;background:rgba(${confianzaBg[p.confianza]},0.15);color:${confianzaColor[p.confianza]};font-weight:600;">${confianzaLabel[p.confianza]}</span>
                        </div>
                    `}
                </div>`;
            }).join('')}
        </div>
        <p style="font-size:11px;color:var(--color-gray);text-align:center;margin-top:4px;">
            <i class="fas fa-info-circle"></i> Promedio ponderado — semanas más recientes tienen mayor peso. Lun/Mar solo se analizan si tienen registros.
        </p>`;
}

// ============================================================
// CONFIGURACIÓN
// ============================================================
let _fotoPerfilBase64 = null;

function updateSysInfo() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('es-CO', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    const sysDate = document.getElementById('sysDate');
    if (sysDate) sysDate.textContent = dateStr + ' · ' + timeStr;
    const sysUser = document.getElementById('sysUser');
    if (sysUser && currentUser) {
        const rolLabel = (currentUser.rol || '').replace(/_/g, ' ').toUpperCase();
        sysUser.textContent = (currentUser.nombre || '') + ' · ' + rolLabel;
    }
    const sysModules = document.getElementById('sysModules');
    if (sysModules) {
        const count = document.querySelectorAll('.sidebar-nav-item[data-section]').length;
        sysModules.textContent = count + ' módulos';
    }
    const sysVersion = document.getElementById('sysVersion');
    if (sysVersion) sysVersion.textContent = 'La Milagrosa v1.0';
}

async function loadConfiguracion() {
    if (!currentUser) return;
    syncA11yUI();
    updateSysInfo();
    try {
        const res = await fetch(`/api/usuarios/${currentUser.id}`);
        if (!res.ok) return;
        const u = await res.json();
        const el = id => document.getElementById(id);
        if (el('pNombre'))    { el('pNombre').value    = u.nombre    || ''; el('pNombre').maxLength    = 50; }
        if (el('pApellidos')) { el('pApellidos').value = u.apellidos || ''; el('pApellidos').maxLength = 50; }
        if (el('pEdad'))      el('pEdad').value      = u.edad      || '';
        const wrap = el('pTelefonoWrap');
        if (wrap) { wrap.innerHTML = phoneInputHTML('pTelefono', u.telefono || ''); }
        if (el('pCorreo'))    el('pCorreo').value    = u.correo    || '';
        if (el('pRol'))       el('pRol').value       = u.rol       || '';
        _fotoPerfilBase64 = u.foto_perfil || null;
        updateProfileAvatar(u.nombre, u.foto_perfil);
    } catch (e) { console.error('Error cargando perfil:', e); }
}

function applySidebarRol(rol, nombre) {
    const avatarEl = document.getElementById('userAvatar');
    const roleEl   = document.getElementById('userRole');
    if (avatarEl) avatarEl.textContent = (nombre || 'U').charAt(0).toUpperCase();
    if (!roleEl) return;
    if (rol === 'superadmin') {
        roleEl.innerHTML = '<i class="fas fa-crown"></i> Super Admin';
        roleEl.classList.add('role-superadmin');
        if (avatarEl) avatarEl.classList.add('avatar-superadmin');
    } else {
        roleEl.textContent = rol.replace(/_/g, ' ').toUpperCase();
        roleEl.classList.remove('role-superadmin');
        if (avatarEl) avatarEl.classList.remove('avatar-superadmin');
    }
}

function updateProfileAvatar(nombre, foto) {
    const initial = (nombre || 'U').charAt(0).toUpperCase();
    const avatarEl  = document.getElementById('userAvatar');
    const previewEl = document.getElementById('profileAvatarPreview');
    if (foto) {
        if (avatarEl)  avatarEl.innerHTML  = `<img src="${foto}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
        if (previewEl) previewEl.innerHTML = `<img src="${foto}" alt="foto" style="width:100%;height:100%;object-fit:cover;">`;
    } else {
        if (avatarEl)  avatarEl.textContent  = initial;
        if (previewEl) previewEl.textContent = initial;
    }
}

function previewFotoPerfil(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
        showToast('La imagen no puede superar 2 MB', 'error');
        input.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = e => {
        _fotoPerfilBase64 = e.target.result;
        const previewEl = document.getElementById('profileAvatarPreview');
        if (previewEl) previewEl.innerHTML = `<img src="${e.target.result}" alt="foto" style="width:100%;height:100%;object-fit:cover;">`;
    };
    reader.readAsDataURL(file);
}

function quitarFotoPerfil() {
    _fotoPerfilBase64 = null;
    const previewEl = document.getElementById('profileAvatarPreview');
    if (previewEl) previewEl.textContent = (currentUser?.nombre || 'U').charAt(0).toUpperCase();
    const input = document.getElementById('fotoPerfilInput');
    if (input) input.value = '';
}

async function guardarPerfil() {
    const nombre = document.getElementById('pNombre')?.value.trim();
    if (!nombre) { showToast('El nombre es requerido', 'error'); return; }
    const apellidos = document.getElementById('pApellidos')?.value.trim() || null;
    if (nombre.length > 50)    { showToast('El nombre no puede superar 50 caracteres', 'error'); return; }
    if (apellidos && apellidos.length > 50) { showToast('Los apellidos no pueden superar 50 caracteres', 'error'); return; }
    const edadVal = document.getElementById('pEdad')?.value;
    if (edadVal && !validateAge(edadVal)) {
        showToast('La edad debe estar entre 15 y 100 años', 'error'); return;
    }
    if (!isPhoneValid('pTelefono')) {
        showToast('El número de teléfono no tiene la cantidad correcta de dígitos', 'error'); return;
    }
    const body = {
        nombre,
        apellidos,
        edad: edadVal ? parseInt(edadVal) : null,
        telefono: getPhoneValue('pTelefono') || null,
        foto_perfil: _fotoPerfilBase64 || null
    };
    try {
        const res = await fetch(`/api/usuarios/${currentUser.id}/perfil`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al guardar perfil', 'error'); return; }
        currentUser.nombre = nombre;
        document.getElementById('userName').textContent = nombre;
        updateProfileAvatar(nombre, _fotoPerfilBase64);
        showToast('Perfil guardado correctamente');
    } catch (e) { showToast('Error de conexión', 'error'); }
}

function solicitarCambioPassword() {
    const actual    = document.getElementById('passActual')?.value;
    const nueva     = document.getElementById('passNueva')?.value;
    const confirmar = document.getElementById('passConfirmar')?.value;
    if (!actual || !nueva || !confirmar) { showToast('Completa todos los campos', 'error'); return; }
    if (nueva !== confirmar) { showToast('Las contraseñas no coinciden', 'error'); return; }
    if (nueva.length < 6) { showToast('La nueva contraseña debe tener al menos 6 caracteres', 'error'); return; }
    document.getElementById('confirmMsg').textContent = '¿Estás seguro de que deseas cambiar tu contraseña?';
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-key"></i> Sí, cambiar';
    document.getElementById('confirmOkBtn').onclick = () => executeCambioPassword(actual, nueva);
    document.getElementById('confirmModal').classList.add('active');
}

async function executeCambioPassword(actual, nueva) {
    closeConfirm();
    try {
        const res = await fetch(`/api/usuarios/${currentUser.id}/password`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contrasena_actual: actual, nueva_contrasena: nueva })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al cambiar contraseña', 'error'); return; }
        showToast('Contraseña cambiada correctamente');
        ['passActual', 'passNueva', 'passConfirmar'].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = '';
        });
        document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-trash"></i> Eliminar';
    } catch (e) { showToast('Error de conexión', 'error'); }
}

// ============================================================
// DELETE GENÉRICO
// ============================================================
function confirmDelete(type, id, label) {
    document.getElementById('confirmMsg').textContent = `¿Eliminar "${label}"? Esta acción no se puede deshacer.`;
    document.getElementById('confirmOkBtn').onclick = () => executeDelete(type, id);
    document.getElementById('confirmModal').classList.add('active');
}

async function executeDelete(type, id) {
    closeConfirm();
    const endpoints = {
        usuario: `/api/usuarios/${id}`,
        producto: `/api/productos/${id}`,
        pedido: `/api/pedidos/${id}`,
        venta: `/api/ventas/${id}`
    };
    const loaders = {
        usuario: loadUsuarios, producto: loadProductos, inventario: loadInventario,
        pedido: loadPedidos, venta: loadVentas
    };
    try {
        const res = await fetch(endpoints[type], { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al eliminar', 'error'); return; }
        showToast(`${capitalize(type)} eliminado exitosamente`);
        if (loaders[type]) loaders[type]();
    } catch (e) { showToast('Error de conexión', 'error'); }
}

// ============================================================
// MODAL UTILITIES
// ============================================================
function openModal() {
    document.getElementById('mainModal').classList.add('active');
}

function closeModal() {
    document.getElementById('mainModal').classList.remove('active');
    document.getElementById('modalBody').innerHTML = '';
    document.getElementById('modalContainer')?.classList.remove('modal-lg');
    // Restaurar el botón guardar a su estado por defecto
    const saveBtn = document.getElementById('modalSaveBtn');
    if (saveBtn) {
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Guardar';
        saveBtn.className = 'btn btn-primary';
    }
}

function closeConfirm() {
    document.getElementById('confirmModal').classList.remove('active');
    const btn = document.getElementById('confirmOkBtn');
    if (btn) {
        btn.innerHTML = '<i class="fas fa-trash"></i> Eliminar';
        btn.onclick = null;
        btn.style.background = '';
        btn.style.borderColor = '';
    }
    const msg = document.getElementById('confirmMsg');
    if (msg) msg.textContent = '¿Estás seguro de eliminar este registro? Esta acción no se puede deshacer.';
    const extra = document.getElementById('confirmExtra');
    if (extra) extra.innerHTML = '';
    const titleEl = document.getElementById('confirmTitle');
    if (titleEl) titleEl.innerHTML = '<i class="fas fa-exclamation-triangle" style="color:var(--color-red);"></i> Confirmar';
    window._cobrarMetodo = null;
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('active');
}

document.getElementById('mainModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('mainModal')) closeModal();
});
document.getElementById('confirmModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('confirmModal')) closeConfirm();
});
document.getElementById('detailModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('detailModal')) closeDetailModal();
});

// ============================================================
// TABLE FILTER
// ============================================================
function filterTable(tableId, query) {
    const q = query.toLowerCase();
    document.querySelectorAll(`#${tableId} tbody tr`).forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
}

// ============================================================
// TOAST
// ============================================================
function showToast(msg, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: 'check-circle', error: 'times-circle', warning: 'exclamation-circle', info: 'info-circle' };
    toast.innerHTML = `<i class="fas fa-${icons[type] || 'info-circle'}"></i> ${msg}`;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}

// ============================================================
// HELPERS
// ============================================================
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency', currency: 'COP', minimumFractionDigits: 0
    }).format(amount || 0);
}

function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ');
}

function escHtml(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function estadoLabel(e) {
    const labels = {
        pendiente: 'Pendiente', en_proceso: 'En Proceso',
        completado: 'Completado', cancelado: 'Cancelado',
        recibido: 'Recibido', enviado: 'Enviado'
    };
    return labels[e] || capitalize(e);
}

function badgeRol(rol) {
    const colors = { superadmin: 'badge-superadmin', administrador: 'badge-gold', mesero: 'badge-info', cajero: 'badge-success', armador: 'badge-warning', carnes: 'badge-danger', papas: 'badge-warning', cliente: 'badge-secondary' };
    const labels = { superadmin: '★ Super Admin', administrador: 'Administrador' };
    return `<span class="badge ${colors[rol] || 'badge-secondary'}">${labels[rol] || capitalize(rol)}</span>`;
}

function isSuperAdmin() { return currentUser?.rol === 'superadmin'; }
function isAdmin()      { return currentUser?.rol === 'administrador' || isSuperAdmin(); }

function rolOptionsHTML(selected = '') {
    const base = [
        { v: 'mesero',        l: 'Mesero' },
        { v: 'cajero',        l: 'Cajero' },
        { v: 'armador',       l: 'Armador' },
        { v: 'carnes',        l: 'Carnes' },
        { v: 'papas',         l: 'Papas' },
        { v: 'cliente',       l: 'Cliente' },
        { v: 'administrador', l: 'Administrador' }
    ];
    const roles = isSuperAdmin() ? base : base.filter(r => r.v !== 'administrador');
    return roles.map(r => `<option value="${r.v}" ${selected === r.v ? 'selected' : ''}>${r.l}</option>`).join('');
}

function badgeEstadoPedido(estado) {
    const colors = {
        pendiente:   'badge-warning',
        en_proceso:  'badge-info',
        completado:  'badge-success',
        cancelado:   'badge-danger',
        recibido:    'badge-info',
        enviado:     'badge-gold'
    };
    const icons = { recibido: 'fa-inbox', enviado: 'fa-motorcycle' };
    const icon  = icons[estado] ? `<i class="fas ${icons[estado]}"></i> ` : '';
    return `<span class="badge ${colors[estado] || 'badge-secondary'}">${icon}${estadoLabel(estado)}</span>`;
}

function badgeEstadoVenta(estado) {
    const colors = { completada: 'badge-success', pendiente: 'badge-warning', cancelada: 'badge-danger' };
    return `<span class="badge ${colors[estado] || 'badge-secondary'}">${capitalize(estado)}</span>`;
}

function badgeEstadoFactura(estado) {
    const colors = { pagada: 'badge-success', pendiente: 'badge-warning', anulada: 'badge-danger' };
    return `<span class="badge ${colors[estado] || 'badge-secondary'}">${capitalize(estado)}</span>`;
}

function badgeUbicacion(ubicacion, mesa) {
    const map = {
        sala1:            { label: 'Sala 1',    icon: 'fa-door-open',  cls: 'badge-info' },
        sala2:            { label: 'Sala 2',    icon: 'fa-door-open',  cls: 'badge-info' },
        terraza:          { label: 'Terraza',   icon: 'fa-sun',        cls: 'badge-success' },
        domicilio_recoge: { label: 'Recoge',    icon: 'fa-store',      cls: 'badge-warning' },
        domicilio_envio:  { label: 'Domicilio', icon: 'fa-motorcycle', cls: 'badge-gold' }
    };
    const u = map[ubicacion];
    if (!u) return '<span class="badge badge-secondary">—</span>';
    const mesaLabel = mesa ? ` · Mesa ${mesa}` : '';
    return `<span class="badge ${u.cls}"><i class="fas ${u.icon}"></i> ${u.label}${mesaLabel}</span>`;
}

function ubicacionSelectorHTML(currentVal, currentMesa) {
    const isDom  = currentVal === 'domicilio_recoge' || currentVal === 'domicilio_envio';
    const isMesa = _MESA_UBI.includes(currentVal);
    const mainVal = isDom ? 'domicilio' : (currentVal || '');
    const opciones = [
        { val: 'sala1',     icon: 'fa-door-open',  label: 'Sala 1' },
        { val: 'sala2',     icon: 'fa-door-open',  label: 'Sala 2' },
        { val: 'terraza',   icon: 'fa-sun',        label: 'Terraza' },
        { val: 'domicilio', icon: 'fa-motorcycle', label: 'Domicilio' }
    ];
    return `
        <div class="form-group">
            <label class="form-label">Ubicación *</label>
            <div id="ubicacionMainBtns" style="display:flex;gap:8px;flex-wrap:wrap;">
                ${opciones.map(o => `
                    <button type="button" class="filter-tab${mainVal === o.val ? ' active' : ''}"
                            onclick="selectUbicacion('${o.val}', this)">
                        <i class="fas ${o.icon}"></i> ${o.label}
                    </button>`).join('')}
            </div>
            <div id="domicilioSubOpts" style="display:${isDom ? 'flex' : 'none'};gap:8px;margin-top:10px;padding:10px 12px;background:rgba(212,175,55,0.06);border-radius:8px;border-left:3px solid var(--color-gold);">
                <button type="button" class="filter-tab${currentVal === 'domicilio_recoge' ? ' active' : ''}"
                        onclick="selectDomicilioTipo('domicilio_recoge', this)">
                    <i class="fas fa-store"></i> Cliente Recoge
                </button>
                <button type="button" class="filter-tab${currentVal === 'domicilio_envio' ? ' active' : ''}"
                        onclick="selectDomicilioTipo('domicilio_envio', this)">
                    <i class="fas fa-motorcycle"></i> Se Envía
                </button>
            </div>
            <div id="mesaSelectorSection" style="display:${isMesa ? 'block' : 'none'};margin-top:10px;padding:10px 12px;background:rgba(212,175,55,0.06);border-radius:8px;border-left:3px solid var(--color-gold);">
                <p style="font-size:11px;color:var(--color-gold);text-transform:uppercase;font-weight:700;letter-spacing:.8px;margin:0 0 10px;">
                    <i class="fas fa-chair"></i> Número de Mesa *
                </p>
                <div id="mesaBtns" style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${isMesa ? buildMesaBtns(currentVal, currentMesa) : ''}
                </div>
                <input type="hidden" id="fMesa" value="${currentMesa || ''}">
            </div>
            <input type="hidden" id="fUbicacion" value="${currentVal || ''}">
        </div>`;
}

function buildMesaBtns(ubicacion, currentMesa) {
    const ranges = { sala1: [1, 5], sala2: [6, 10], terraza: [11, 23] };
    const range = ranges[ubicacion];
    if (!range) return '';
    const [from, to] = range;
    const allMesas = [];
    for (let i = from; i <= to; i++) allMesas.push(i);
    const recent = new Set(((window._recentMesas || {})[ubicacion]) || []);
    const nonRecent = allMesas.filter(m => !recent.has(m));
    const recentArr  = allMesas.filter(m =>  recent.has(m));
    return [...nonRecent, ...recentArr].map(m => {
        const isRecent      = recent.has(m);
        const isCurrent     = m == currentMesa;
        const estadoManual  = (window._mesaEstados || {})[m] || null;
        const esMant        = estadoManual === 'mantenimiento';
        const esReserva     = estadoManual === 'reserva';
        const extraIcon     = esMant    ? ' <i class="fas fa-tools"    style="font-size:9px;color:#f59f00;"></i>'
                            : esReserva ? ' <i class="fas fa-bookmark" style="font-size:9px;color:#6688cc;"></i>'
                            : isRecent  ? ' <i class="fas fa-history"  style="font-size:9px;opacity:.7;"></i>'
                            : '';
        const extraStyle    = esMant    ? 'opacity:0.45;cursor:not-allowed;'
                            : esReserva ? 'border-color:#6688cc;'
                            : isRecent  ? 'opacity:0.6;'
                            : '';
        const titleText     = esMant    ? `Mesa ${m} — en mantenimiento`
                            : esReserva ? `Mesa ${m} — reservada`
                            : isRecent  ? `Mesa ${m} — usada recientemente`
                            : `Mesa ${m}`;
        return `<button type="button"
            class="filter-tab${isCurrent ? ' active' : ''}"
            data-mesa="${m}"
            onclick="selectMesa(${m})"
            title="${titleText}"
            style="${extraStyle}">
            <i class="fas fa-chair" style="font-size:10px;"></i> ${m}${extraIcon}
        </button>`;
    }).join('');
}

function selectMesa(num) {
    const estadoManual = (window._mesaEstados || {})[num] || null;
    if (estadoManual === 'mantenimiento') {
        showToast(`Mesa ${num} está en mantenimiento y no puede recibir pedidos`, 'error');
        return;
    }
    document.querySelectorAll('#mesaBtns .filter-tab').forEach(b => b.classList.remove('active'));
    const btn = document.querySelector(`#mesaBtns .filter-tab[data-mesa="${num}"]`);
    if (btn) btn.classList.add('active');
    const fMesa = document.getElementById('fMesa');
    if (fMesa) fMesa.value = num;
    if (estadoManual === 'reserva') {
        showToast(`Mesa ${num} está reservada — confirma en el pedido`, 'warning');
    }
}

// ============================================================
// CLIENTE DOMICILIO — búsqueda automática por celular
// ============================================================
function actualizarSeccionDomicilio() {
    const ubicacion = document.getElementById('fUbicacion')?.value || '';
    const section   = document.getElementById('clienteDomicilioSection');
    if (!section) return;
    const esDom = ubicacion === 'domicilio_recoge' || ubicacion === 'domicilio_envio';
    section.style.display = esDom ? 'block' : 'none';
}

function initDomicilioSection(celular = '', direccion = '') {
    const wrap = document.getElementById('fClienteCelularWrap');
    if (wrap) wrap.innerHTML = phoneInputHTML('fClienteCelular', celular);
    const dirInp = document.getElementById('fClienteDireccion');
    if (dirInp && direccion) dirInp.value = direccion;

    const numInp = document.getElementById('fClienteCelularNumber');
    if (numInp) {
        numInp.addEventListener('input', () => {
            validatePhoneInput('fClienteCelular');
            clearTimeout(window._clienteLookupTimer);
            window._clienteLookupTimer = setTimeout(buscarClientePorCelular, 500);
        });
    }
    const selInp = document.getElementById('fClienteCelularCountry');
    if (selInp) {
        selInp.addEventListener('change', () => {
            onPhoneCountryChange('fClienteCelular');
            const st = document.getElementById('clienteLookupStatus');
            if (st) st.innerHTML = '';
        });
    }
    if (celular) setTimeout(buscarClientePorCelular, 120);
}

async function buscarClientePorCelular() {
    const celular = getPhoneValue('fClienteCelular');
    const status  = document.getElementById('clienteLookupStatus');
    if (!status) return;
    if (!celular || !isPhoneValid('fClienteCelular')) { status.innerHTML = ''; return; }
    status.innerHTML = '<span style="color:var(--color-gray)"><i class="fas fa-circle-notch fa-spin"></i> Buscando cliente...</span>';
    try {
        const res = await fetch(`/api/clientes/buscar?celular=${encodeURIComponent(celular)}`);
        if (res.ok) {
            const c = await res.json();
            const fCliente = document.getElementById('fCliente');
            if (fCliente && !fCliente.value.trim()) fCliente.value = c.nombre;
            const fDir = document.getElementById('fClienteDireccion');
            if (fDir && !fDir.value.trim() && c.direccion) fDir.value = c.direccion;
            const fId = document.getElementById('fClienteId');
            if (fId) fId.value = c.id;
            status.innerHTML = `<span style="color:#4caf50"><i class="fas fa-check-circle"></i> Cliente registrado: <strong>${escHtml(c.nombre)}</strong> — datos cargados automáticamente</span>`;
        } else if (res.status === 404) {
            const fId = document.getElementById('fClienteId');
            if (fId) fId.value = '';
            status.innerHTML = '<span style="color:var(--color-gold)"><i class="fas fa-user-plus"></i> Nuevo cliente — se guardará al confirmar el pedido</span>';
        }
    } catch (_) {
        status.innerHTML = '<span style="color:var(--color-red)"><i class="fas fa-exclamation-circle"></i> Error al buscar cliente</span>';
    }
}

function selectUbicacion(val, btn) {
    document.querySelectorAll('#ubicacionMainBtns .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const subOpts    = document.getElementById('domicilioSubOpts');
    const mesaSection = document.getElementById('mesaSelectorSection');
    if (val === 'domicilio') {
        subOpts.style.display = 'flex';
        if (mesaSection) mesaSection.style.display = 'none';
        const fMesa = document.getElementById('fMesa');
        if (fMesa) fMesa.value = '';
        const hasActive = subOpts.querySelector('.filter-tab.active');
        if (!hasActive) {
            subOpts.querySelectorAll('.filter-tab')[0].classList.add('active');
            document.getElementById('fUbicacion').value = 'domicilio_recoge';
        }
    } else {
        subOpts.style.display = 'none';
        document.getElementById('fUbicacion').value = val;
        if (mesaSection && _MESA_UBI.includes(val)) {
            document.getElementById('mesaBtns').innerHTML = buildMesaBtns(val, null);
            const fMesa = document.getElementById('fMesa');
            if (fMesa) fMesa.value = '';
            mesaSection.style.display = 'block';
        } else if (mesaSection) {
            mesaSection.style.display = 'none';
        }
    }
    actualizarSeccionDomicilio();
}

function selectDomicilioTipo(val, btn) {
    document.querySelectorAll('#domicilioSubOpts .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('fUbicacion').value = val;
    actualizarSeccionDomicilio();
}

// ============================================================
// TEMA (claro / oscuro)
// ============================================================

// ============================================================
// LOGOUT + LIMPIEZA
// ============================================================
function confirmarLogout() {
    const msg = document.getElementById('confirmMsg');
    const btn = document.getElementById('confirmOkBtn');
    if (msg) msg.innerHTML = '¿Deseas cerrar sesión? Tendrás que volver a iniciar sesión para acceder al sistema.';
    if (btn) {
        btn.innerHTML = '<i class="fas fa-sign-out-alt"></i> Cerrar sesión';
        btn.className = 'btn btn-danger';
        btn.onclick = () => { closeConfirm(); doLogout(false); };
    }
    document.getElementById('confirmModal').classList.add('active');
}

async function doLogout(byInactivity = false) {
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch (_) {}
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = '/login';
}

// ============================================================
// TIMER DE INACTIVIDAD (30 min → aviso 5 min antes → logout)
// ============================================================
const INACT_LIMIT   = 30 * 60 * 1000; // 30 min
const INACT_WARNING =  5 * 60 * 1000; //  5 min antes

let _inactTimer    = null;
let _warnTimer     = null;
let _warnInterval  = null;
let _warnVisible   = false;

function initInactivityTimer() {
    ['mousemove','keydown','click','touchstart','scroll'].forEach(ev =>
        document.addEventListener(ev, resetInactivityTimer, { passive: true })
    );
    resetInactivityTimer();
}

function resetInactivityTimer() {
    clearTimeout(_inactTimer);
    clearTimeout(_warnTimer);
    if (_warnVisible) hideInactivityWarning();

    _warnTimer  = setTimeout(showInactivityWarning,          INACT_LIMIT - INACT_WARNING);
    _inactTimer = setTimeout(() => doLogout(true),           INACT_LIMIT);
}

function showInactivityWarning() {
    _warnVisible = true;
    const overlay = document.getElementById('inactivityModal');
    if (!overlay) return;
    overlay.classList.add('active');

    let remaining = Math.floor(INACT_WARNING / 1000);
    const countEl = document.getElementById('inactCountdown');

    function tick() {
        if (!countEl) return;
        const m = Math.floor(remaining / 60);
        const s = remaining % 60;
        countEl.textContent = m > 0 ? `${m}:${String(s).padStart(2,'0')} min` : `${s} segundos`;
        remaining--;
        if (remaining < 0) clearInterval(_warnInterval);
    }
    tick();
    _warnInterval = setInterval(tick, 1000);
}

function hideInactivityWarning() {
    _warnVisible = false;
    clearInterval(_warnInterval);
    const overlay = document.getElementById('inactivityModal');
    if (overlay) overlay.classList.remove('active');
}

function keepSession() {
    resetInactivityTimer();
}

// ============================================================
// ACCESIBILIDAD
// ============================================================
const A11Y_DEFAULTS = { contrast: 'normal', fontSize: 100, spacing: 0, dyslexia: false, align: 'left', saturation: 100 };
let a11ySettings = { ...A11Y_DEFAULTS };

function a11yKey() { return 'a11y_' + (currentUser?.id || 'guest'); }

function initA11y() {
    try {
        const saved = localStorage.getItem(a11yKey());
        if (saved) a11ySettings = { ...A11Y_DEFAULTS, ...JSON.parse(saved) };
        else a11ySettings = { ...A11Y_DEFAULTS };
    } catch (e) { a11ySettings = { ...A11Y_DEFAULTS }; }
    applyA11y();
}

function saveA11y() {
    localStorage.setItem(a11yKey(), JSON.stringify(a11ySettings));
}

function applyA11y() {
    const { contrast, fontSize, spacing, dyslexia, align, saturation } = a11ySettings;

    // Contraste
    contrast === 'high'
        ? document.body.setAttribute('data-contrast', 'high')
        : document.body.removeAttribute('data-contrast');

    // Tamaño de texto — escala la fuente base (rem) sin afectar el layout
    document.documentElement.style.fontSize = fontSize !== 100 ? (fontSize / 100 * 16) + 'px' : '';
    document.body.style.zoom = ''; // limpiar zoom residual si lo había

    // Espaciado (letter-spacing 0→0.14em, line-height 1.5→2.4)
    const ls = spacing > 0 ? ((spacing / 5) * 0.14).toFixed(3) + 'em' : 'normal';
    const lh = (1.5 + (spacing / 5) * 0.9).toFixed(2);
    document.documentElement.style.setProperty('--a11y-ls', ls);
    document.documentElement.style.setProperty('--a11y-lh', lh);

    // Dislexia
    dyslexia
        ? document.body.setAttribute('data-dyslexia', 'on')
        : document.body.removeAttribute('data-dyslexia');

    // Alineación
    align === 'left'
        ? document.body.removeAttribute('data-align')
        : document.body.setAttribute('data-align', align);

    // Saturación — se aplica a cada elemento directamente para evitar que
    // filter en body reposicione los elementos position:fixed (sidebar, modals)
    const filterVal = saturation !== 100 ? `saturate(${saturation}%)` : '';
    document.body.style.filter = ''; // limpiar filtro residual en body
    ['.main-content', '.sidebar'].forEach(sel => {
        const el = document.querySelector(sel);
        if (el) el.style.filter = filterVal;
    });
    document.querySelectorAll('.modal-overlay').forEach(el => el.style.filter = filterVal);
    const toastEl = document.getElementById('toastContainer');
    if (toastEl) toastEl.style.filter = filterVal;
    const inactEl = document.getElementById('inactivityModal');
    if (inactEl) inactEl.style.filter = filterVal;
}

function syncA11yUI() {
    const { contrast, fontSize, spacing, dyslexia, align, saturation } = a11ySettings;

    const tog = (id, active) => { const el = document.getElementById(id); if (el) el.classList.toggle('active', active); };

    // Tema visual
    const isDark = document.body.getAttribute('data-theme') !== 'light';
    tog('a11yThemeDark',  isDark);
    tog('a11yThemeLight', !isDark);

    // Contraste
    tog('a11yContrastNormal', contrast === 'normal');
    tog('a11yContrastHigh',   contrast === 'high');

    // Tamaño de texto (5 presets)
    tog('a11yFs90',  fontSize === 90);
    tog('a11yFs100', fontSize === 100);
    tog('a11yFs110', fontSize === 110);
    tog('a11yFs125', fontSize === 125);
    tog('a11yFs140', fontSize === 140);

    // Espaciado (3 presets)
    tog('a11ySp0', spacing === 0);
    tog('a11ySp2', spacing === 2);
    tog('a11ySp5', spacing === 5);

    // Dislexia
    tog('a11yDyslexiaOff', !dyslexia);
    tog('a11yDyslexiaOn',   dyslexia);

    // Alineación
    tog('a11yAlignLeft',    align === 'left');
    tog('a11yAlignCenter',  align === 'center');
    tog('a11yAlignJustify', align === 'justify');

    // Saturación (5 presets)
    tog('a11ySat0',   saturation === 0);
    tog('a11ySat50',  saturation === 50);
    tog('a11ySat100', saturation === 100);
    tog('a11ySat150', saturation === 150);
    tog('a11ySat200', saturation === 200);
}

function updateRangeBg(input) {
    const pct = ((parseFloat(input.value) - parseFloat(input.min)) / (parseFloat(input.max) - parseFloat(input.min))) * 100;
    input.style.setProperty('--range-pct', pct + '%');
}

function setA11yContrast(value) {
    a11ySettings.contrast = value; saveA11y(); applyA11y(); syncA11yUI();
}
function setA11yFontSize(value) {
    a11ySettings.fontSize = parseInt(value); saveA11y(); applyA11y(); syncA11yUI();
}
function setA11ySpacing(value) {
    a11ySettings.spacing = parseInt(value); saveA11y(); applyA11y(); syncA11yUI();
}
function setA11yDyslexia(value) {
    a11ySettings.dyslexia = value; saveA11y(); applyA11y(); syncA11yUI();
}
function setA11yAlign(value) {
    a11ySettings.align = value; saveA11y(); applyA11y(); syncA11yUI();
}
function setA11ySaturation(value) {
    a11ySettings.saturation = parseInt(value); saveA11y(); applyA11y(); syncA11yUI();
}
function resetA11y() {
    a11ySettings = { ...A11Y_DEFAULTS }; saveA11y(); applyA11y(); syncA11yUI();
    setTheme('dark');
    showToast('Configuración de accesibilidad restablecida');
}

let _currentTheme = 'dark';

/**
 * Aplica el tema visual (dark/light) al documento y lo persiste en la variable de módulo _currentTheme.
 * Agrega la clase light-theme a body cuando el tema es claro.
 */
function setTheme(theme) {
    _currentTheme = theme;
    document.body.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.body.classList.toggle('light-theme', theme === 'light');

    const icon    = document.getElementById('themeToggleIcon');
    const optDark  = document.getElementById('optDark');
    const optLight = document.getElementById('optLight');
    syncA11yUI(); // sincroniza el botón de tema en el panel de accesibilidad

    if (theme === 'light') {
        if (icon)     icon.className = 'fas fa-moon';
        if (optDark)  optDark.classList.remove('active');
        if (optLight) optLight.classList.add('active');
    } else {
        if (icon)     icon.className = 'fas fa-sun';
        if (optDark)  optDark.classList.add('active');
        if (optLight) optLight.classList.remove('active');
    }
}

function toggleTheme() {
    const current = document.body.getAttribute('data-theme') || 'dark';
    setTheme(current === 'dark' ? 'light' : 'dark');
}

// ============================================================
// EMPLEADOS
// ============================================================
let allEmpleados = [];
let _empFotoBase64 = null;
let _empEstadoFilter = '';

const ESTADO_CONFIG = {
    activo:     { label: 'Activo',      cls: 'badge-success',   icon: 'fa-user-check' },
    inactivo:   { label: 'Inactivo',    cls: 'badge-danger',    icon: 'fa-user-slash' },
    vacaciones: { label: 'Vacaciones',  cls: 'badge-info',      icon: 'fa-umbrella-beach' },
    permiso:    { label: 'Permiso',     cls: 'badge-warning',   icon: 'fa-clipboard-list' },
    retirado:   { label: 'Retirado',    cls: 'badge-secondary', icon: 'fa-door-open' }
};

function estadoBadge(estado) {
    const cfg = ESTADO_CONFIG[estado] || { label: estado, cls: 'badge-secondary' };
    return `<span class="badge ${cfg.cls}">${cfg.label}</span>`;
}

function calcAntiguedad(fechaIngreso) {
    if (!fechaIngreso) return '—';
    const ingreso = new Date(fechaIngreso);
    const hoy = new Date();
    let years  = hoy.getFullYear() - ingreso.getFullYear();
    let months = hoy.getMonth()    - ingreso.getMonth();
    if (months < 0) { years--; months += 12; }
    if (years > 0) return `${years} año${years !== 1 ? 's' : ''}, ${months} mes${months !== 1 ? 'es' : ''}`;
    return `${months} mes${months !== 1 ? 'es' : ''}`;
}

async function loadEmpleados() {
    try {
        const res = await fetch('/api/empleados');
        if (!res.ok) { showToast('Error cargando empleados', 'error'); return; }
        allEmpleados = await res.json();
        actualizarEmpStats();
        filtrarEmpleados();
    } catch (e) {
        document.getElementById('empleadosTbody').innerHTML =
            '<tr><td colspan="8" class="text-center text-muted">Error de conexión</td></tr>';
    }
}

function actualizarEmpStats() {
    const total    = allEmpleados.length;
    const activos  = allEmpleados.filter(e => e.estado === 'activo').length;
    const ausentes = allEmpleados.filter(e => e.estado === 'vacaciones' || e.estado === 'permiso').length;
    const inac     = allEmpleados.filter(e => e.estado === 'inactivo' || e.estado === 'retirado').length;
    const el = id => document.getElementById(id);
    if (el('empStatTotal'))    el('empStatTotal').textContent    = total;
    if (el('empStatActivos'))  el('empStatActivos').textContent  = activos;
    if (el('empStatAusentes')) el('empStatAusentes').textContent = ausentes;
    if (el('empStatInactivos'))el('empStatInactivos').textContent= inac;
}

function setEmpEstadoFilter(btn, estado) {
    _empEstadoFilter = estado;
    document.querySelectorAll('#empEstadoTabs .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filtrarEmpleados();
}

function renderEmpleados(lista) {
    const tbody = document.getElementById('empleadosTbody');
    if (!lista.length) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding:40px 0;">
            <i class="fas fa-id-badge" style="font-size:32px;opacity:0.3;display:block;margin-bottom:10px;"></i>
            No hay fichas laborales con los filtros seleccionados</td></tr>`;
        return;
    }
    tbody.innerHTML = lista.map(e => {
        const cfg = ESTADO_CONFIG[e.estado] || { label: e.estado, cls: 'badge-secondary' };
        return `
        <tr>
            <td>
                <div style="display:flex;align-items:center;gap:12px;">
                    ${e.foto
                        ? `<img src="${e.foto}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid rgba(212,175,55,0.3);">`
                        : `<div class="user-avatar" style="width:38px;height:38px;font-size:14px;flex-shrink:0;">${(e.usuario_nombre||'?').charAt(0).toUpperCase()}</div>`
                    }
                    <div>
                        <div style="font-weight:600;color:var(--color-white);font-size:14px;">${escHtml(e.usuario_nombre)}</div>
                        <div style="font-size:11px;color:var(--color-gray);">${escHtml(e.usuario_correo)}</div>
                    </div>
                </div>
            </td>
            <td>
                <span style="font-size:11px;color:var(--color-gray);text-transform:uppercase;">${escHtml(e.tipo_documento)}</span>
                <div style="font-weight:500;font-size:13px;">${escHtml(e.numero_documento)}</div>
            </td>
            <td style="font-weight:500;">${escHtml(e.cargo)}</td>
            <td><span class="badge badge-secondary" style="text-transform:capitalize;">${escHtml(e.tipo_contrato)}</span></td>
            <td style="font-size:13px;color:var(--color-gray);">${formatCOP(e.salario)}</td>
            <td style="font-size:13px;color:var(--color-gray-light);">${calcAntiguedad(e.fecha_ingreso)}</td>
            <td><span class="badge ${cfg.cls}"><i class="fas ${cfg.icon || 'fa-circle'}" style="font-size:9px;"></i> ${cfg.label}</span></td>
            <td>
                <div class="actions-cell">
                    <button class="btn-action btn-edit" onclick="abrirModalEmpleado(${e.id})" title="Editar ficha"><i class="fas fa-edit"></i></button>
                    <button class="btn-action btn-view" onclick="abrirModalEstado(${e.id})" title="Cambiar estado" style="background:rgba(33,150,243,.15);color:#2196f3;"><i class="fas fa-exchange-alt"></i></button>
                    <button class="btn-action btn-view" onclick="verHistorialEstados(${e.id}, '${escHtml(e.usuario_nombre)}')" title="Ver historial" style="background:rgba(156,39,176,.15);color:#ce93d8;"><i class="fas fa-history"></i></button>
                    <button class="btn-action btn-delete" onclick="eliminarEmpleado(${e.id})" title="Eliminar ficha"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

function filtrarEmpleados() {
    const q = (document.getElementById('empleadoSearch')?.value || '').toLowerCase();
    const filtered = allEmpleados.filter(e => {
        const matchQ = !q || (e.usuario_nombre||'').toLowerCase().includes(q)
                          || (e.numero_documento||'').toLowerCase().includes(q)
                          || (e.cargo||'').toLowerCase().includes(q);
        const matchE = !_empEstadoFilter || e.estado === _empEstadoFilter;
        return matchQ && matchE;
    });
    renderEmpleados(filtered);
}

function formatCOP(val) {
    if (!val || val == 0) return '—';
    return '$' + Number(val).toLocaleString('es-CO');
}

async function abrirModalEmpleado(id = null) {
    document.getElementById('empId').value = id || '';
    document.getElementById('empleadoModalTitle').innerHTML =
        id ? '<i class="fas fa-edit"></i> Editar Ficha Laboral'
           : '<i class="fas fa-plus"></i> Nueva Ficha Laboral';
    _empFotoBase64 = null;
    const fotoImg = document.getElementById('empFotoPreview');
    fotoImg.style.display = 'none'; fotoImg.src = '';
    document.getElementById('empQuitarFotoBtn').style.display = 'none';
    document.getElementById('empAvatarInitial').style.display = '';
    document.getElementById('empFotoInput').value = '';

    // Populate user select (only users without a ficha)
    const select = document.getElementById('empUsuarioId');
    try {
        const res = await fetch('/api/usuarios');
        const usuarios = await res.json();
        // Get existing empleado usuario_ids to exclude (unless editing)
        const usedIds = allEmpleados.filter(e => !id || e.id !== id).map(e => e.usuario_id);
        select.innerHTML = '<option value="">— Seleccionar usuario —</option>';
        usuarios
            .filter(u => u.rol !== 'superadmin' && (id ? true : !usedIds.includes(u.id)))
            .forEach(u => {
                const opt = document.createElement('option');
                opt.value = u.id;
                opt.textContent = `${u.nombre} (${capitalize(u.rol)})`;
                select.appendChild(opt);
            });
    } catch(e) { select.innerHTML = '<option>Error cargando usuarios</option>'; }

    const initial = document.getElementById('empAvatarInitial');

    if (id) {
        const emp = allEmpleados.find(e => e.id === id);
        if (emp) {
            select.value = emp.usuario_id;
            select.disabled = true;
            if (initial) initial.textContent = (emp.usuario_nombre || '?').charAt(0).toUpperCase();
            document.getElementById('empTipoDoc').value = emp.tipo_documento || 'CC';
            document.getElementById('empNumDoc').value  = emp.numero_documento || '';
            document.getElementById('empFechaIngreso').value = emp.fecha_ingreso?.split('T')[0] || '';
            document.getElementById('empCargo').value   = emp.cargo || '';
            document.getElementById('empTipoContrato').value = emp.tipo_contrato || 'indefinido';
            document.getElementById('empSalario').value = emp.salario || '';
            document.getElementById('empContactoNombre').value = emp.contacto_emergencia_nombre || '';
            const telWrap = document.getElementById('empContactoTelWrap');
            if (telWrap) telWrap.innerHTML = phoneInputHTML('empContactoTel', emp.contacto_emergencia_telefono || '');
            document.getElementById('empNotas').value   = emp.notas || '';
            if (emp.foto) {
                _empFotoBase64 = emp.foto;
                const img = document.getElementById('empFotoPreview');
                img.src = emp.foto; img.style.display = 'block';
                if (initial) initial.style.display = 'none';
                document.getElementById('empQuitarFotoBtn').style.display = 'block';
            }
        }
    } else {
        select.disabled = false;
        if (initial) initial.textContent = '?';
        ['empNumDoc','empFechaIngreso','empCargo','empSalario',
         'empContactoNombre','empNotas'].forEach(fid => {
            const el = document.getElementById(fid); if (el) el.value = '';
        });
        const telWrap = document.getElementById('empContactoTelWrap');
        if (telWrap) telWrap.innerHTML = phoneInputHTML('empContactoTel', '');
        document.getElementById('empTipoDoc').value = 'CC';
        document.getElementById('empTipoContrato').value = 'indefinido';
    }

    // Live initial from select change
    select.onchange = () => {
        const txt = select.options[select.selectedIndex]?.text || '';
        if (initial) initial.textContent = txt.charAt(0).toUpperCase() || '?';
    };

    attachCharCounter('empContactoNombre', 50);
    document.getElementById('empleadoModal').classList.add('active');
}

function cerrarModalEmpleado() {
    document.getElementById('empleadoModal').classList.remove('active');
}

function previewFotoEmpleado(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast('La foto no puede superar 5 MB', 'error'); return; }
    const reader = new FileReader();
    reader.onload = e => {
        _empFotoBase64 = e.target.result;
        const img = document.getElementById('empFotoPreview');
        img.src = _empFotoBase64; img.style.display = 'block';
        document.getElementById('empAvatarInitial').style.display = 'none';
        document.getElementById('empQuitarFotoBtn').style.display = 'block';
    };
    reader.readAsDataURL(file);
}

function quitarFotoEmpleado() {
    _empFotoBase64 = null;
    const img = document.getElementById('empFotoPreview');
    img.style.display = 'none'; img.src = '';
    document.getElementById('empAvatarInitial').style.display = '';
    document.getElementById('empQuitarFotoBtn').style.display = 'none';
    document.getElementById('empFotoInput').value = '';
}

async function guardarEmpleado() {
    const id          = document.getElementById('empId').value;
    const usuario_id  = document.getElementById('empUsuarioId').value;
    const num_doc     = document.getElementById('empNumDoc').value.trim();
    const fecha_ing   = document.getElementById('empFechaIngreso').value;
    const cargo       = document.getElementById('empCargo').value.trim();

    if (!num_doc || !fecha_ing || !cargo) {
        showToast('Completa los campos requeridos: documento, fecha de ingreso y cargo', 'error'); return;
    }
    if (!id && !usuario_id) {
        showToast('Selecciona un usuario del sistema', 'error'); return;
    }
    if (!isPhoneValid('empContactoTel')) {
        showToast('El teléfono de contacto de emergencia no tiene los dígitos correctos', 'error'); return;
    }
    const contactoNombre = document.getElementById('empContactoNombre').value.trim();
    if (contactoNombre.length > 50) {
        showToast('El nombre del contacto no puede superar 50 caracteres', 'error'); return;
    }

    const body = {
        usuario_id:    id ? undefined : parseInt(usuario_id),
        numero_documento: num_doc,
        tipo_documento:   document.getElementById('empTipoDoc').value,
        fecha_ingreso:    fecha_ing,
        cargo,
        tipo_contrato:    document.getElementById('empTipoContrato').value,
        salario:          parseFloat(document.getElementById('empSalario').value) || 0,
        contacto_emergencia_nombre:  contactoNombre || null,
        contacto_emergencia_telefono: getPhoneValue('empContactoTel') || null,
        notas:            document.getElementById('empNotas').value.trim() || null,
        foto:             _empFotoBase64 || null
    };

    const url    = id ? `/api/empleados/${id}` : '/api/empleados';
    const method = id ? 'PUT' : 'POST';
    try {
        const res  = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al guardar', 'error'); return; }
        showToast(data.mensaje || 'Guardado correctamente');
        cerrarModalEmpleado();
        await loadEmpleados();
    } catch(e) { showToast('Error de conexión', 'error'); }
}

async function eliminarEmpleado(id) {
    const emp = allEmpleados.find(e => e.id === id);
    document.getElementById('confirmMsg').textContent =
        `¿Eliminar la ficha laboral de "${emp?.usuario_nombre || 'este empleado'}"? Esta acción no se puede deshacer.`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-trash"></i> Eliminar';
    document.getElementById('confirmOkBtn').onclick = async () => {
        closeConfirm();
        try {
            const res  = await fetch(`/api/empleados/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (!res.ok) { showToast(data.error || 'Error al eliminar', 'error'); return; }
            showToast(data.mensaje || 'Eliminado correctamente');
            await loadEmpleados();
        } catch(e) { showToast('Error de conexión', 'error'); }
    };
    document.getElementById('confirmModal').classList.add('active');
}

function abrirModalEstado(id) {
    const emp = allEmpleados.find(e => e.id === id);
    if (!emp) return;
    const cfg = ESTADO_CONFIG[emp.estado] || { label: emp.estado, cls: 'badge-secondary' };
    document.getElementById('estadoEmpId').value = id;
    document.getElementById('estadoEmpNombre').textContent = emp.usuario_nombre;
    document.getElementById('estadoEmpActual').innerHTML =
        `Estado actual: <span class="badge ${cfg.cls}" style="font-size:10px;">${cfg.label}</span>`;
    const init = document.getElementById('estadoEmpInitial');
    if (init) init.textContent = (emp.usuario_nombre || '?').charAt(0).toUpperCase();
    document.getElementById('estadoNuevo').value = emp.estado;
    document.getElementById('estadoMotivo').value = '';
    const lenEl = document.getElementById('estadoMotivoLen');
    if (lenEl) lenEl.textContent = '0 / 10 mínimo';

    // Contador de caracteres del motivo
    const motivoEl = document.getElementById('estadoMotivo');
    motivoEl.oninput = () => {
        const len = motivoEl.value.trim().length;
        if (lenEl) {
            lenEl.textContent = `${len} / 10 mínimo`;
            lenEl.style.color = len >= 10 ? '#4caf50' : 'var(--color-gray)';
        }
    };

    document.getElementById('estadoModal').classList.add('active');
}

function cerrarModalEstado() {
    document.getElementById('estadoModal').classList.remove('active');
}

async function guardarEstado() {
    const id      = document.getElementById('estadoEmpId').value;
    const estado  = document.getElementById('estadoNuevo').value;
    const motivo  = document.getElementById('estadoMotivo').value.trim();
    if (motivo.length < 10) { showToast('El motivo debe tener al menos 10 caracteres', 'error'); return; }
    const cfg = ESTADO_CONFIG[estado] || {};
    document.getElementById('confirmMsg').innerHTML =
        `¿Confirmas cambiar el estado a <strong style="color:var(--color-gold);">${cfg.label || estado}</strong>?<br>
         <span style="font-size:12px;color:var(--color-gray);">Esta acción notificará al empleado por correo.</span>`;
    document.getElementById('confirmOkBtn').innerHTML = `<i class="fas ${cfg.icon || 'fa-exchange-alt'}"></i> Confirmar cambio`;
    document.getElementById('confirmOkBtn').className = 'btn btn-primary';
    document.getElementById('confirmOkBtn').onclick = () => { closeConfirm(); executeGuardarEstado(id, estado, motivo); };
    document.getElementById('confirmModal').classList.add('active');
}

async function executeGuardarEstado(id, estado, motivo) {
    try {
        const res  = await fetch(`/api/empleados/${id}/estado`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado_nuevo: estado, motivo })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al cambiar estado', 'error'); return; }
        showToast(data.mensaje || 'Estado actualizado');
        cerrarModalEstado();
        await loadEmpleados();
    } catch(e) { showToast('Error de conexión', 'error'); }
}

async function verHistorialEstados(id, nombre) {
    document.getElementById('historialEstadoTitle').innerHTML =
        `<i class="fas fa-history"></i> Historial — ${escHtml(nombre)}`;
    document.getElementById('historialEstadoBody').innerHTML = '<p style="color:var(--color-gray);">Cargando...</p>';
    document.getElementById('historialEstadoModal').classList.add('active');
    try {
        const res  = await fetch(`/api/empleados/${id}/historial`);
        const data = await res.json();
        if (!data.length) {
            document.getElementById('historialEstadoBody').innerHTML =
                '<p style="color:var(--color-gray);">Sin historial de cambios.</p>';
            return;
        }
        document.getElementById('historialEstadoBody').innerHTML = `
            <div class="table-container">
            <table class="table">
                <thead><tr>
                    <th>Fecha y Hora</th><th>Estado Anterior</th><th>Estado Nuevo</th><th>Motivo</th><th>Modificado por</th>
                </tr></thead>
                <tbody>${data.map(h => {
                    const dt = new Date(h.timestamp);
                    return `<tr>
                        <td style="white-space:nowrap;">
                            <div style="font-size:13px;font-weight:500;">${dt.toLocaleDateString('es-CO')}</div>
                            <div style="font-size:11px;color:var(--color-gray);">${dt.toLocaleTimeString('es-CO')}</div>
                        </td>
                        <td>${h.estado_anterior ? estadoBadge(h.estado_anterior) : '<span class="text-muted">—</span>'}</td>
                        <td>${estadoBadge(h.estado_nuevo)}</td>
                        <td style="font-size:13px;max-width:200px;">${escHtml(h.motivo)}</td>
                        <td style="font-size:12px;color:var(--color-gray-light);">${escHtml(h.cambiado_por_nombre)}</td>
                    </tr>`;
                }).join('')}
                </tbody>
            </table></div>`;
    } catch(e) {
        document.getElementById('historialEstadoBody').innerHTML = '<p style="color:var(--color-red);">Error al cargar historial.</p>';
    }
}

// ============================================================
// PROVEEDORES
// ============================================================
let _allProveedores = [];
let _provFiltroEstado = 'todos';
let _provSearch = '';

async function loadProveedores() {
    try {
        const res = await fetch('/api/proveedores');
        if (!res.ok) return;
        _allProveedores = await res.json();
        const activos    = _allProveedores.filter(p => p.activo !== 0);
        const conCorreo  = _allProveedores.filter(p => p.correo);
        const conProd    = _allProveedores.filter(p => p.productos_ofrecidos?.trim());
        document.getElementById('provTotalCount').textContent  = _allProveedores.length;
        document.getElementById('provActivosCount').textContent = activos.length;
        document.getElementById('provConCorreo').textContent   = conCorreo.length;
        document.getElementById('provConProductos').textContent = conProd.length;
        renderProveedores();
    } catch (e) { showToast('Error al cargar proveedores', 'error'); }
}

function filterProveedores() {
    _provSearch = document.getElementById('searchProveedores')?.value.trim().toLowerCase() || '';
    renderProveedores();
}

function setProvFilter(btn, estado) {
    document.querySelectorAll('#provEstadoTabs .filter-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    _provFiltroEstado = estado;
    renderProveedores();
}

function renderProveedores() {
    const tbody = document.getElementById('bodyProveedores');
    let lista = _allProveedores;
    if (_provFiltroEstado === 'activos')   lista = lista.filter(p => p.activo !== 0);
    if (_provFiltroEstado === 'inactivos') lista = lista.filter(p => p.activo === 0);
    if (_provSearch) lista = lista.filter(p =>
        p.nombre.toLowerCase().includes(_provSearch) ||
        (p.celular || '').includes(_provSearch) ||
        (p.correo || '').toLowerCase().includes(_provSearch) ||
        (p.productos_ofrecidos || '').toLowerCase().includes(_provSearch)
    );
    if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No se encontraron proveedores</td></tr>';
        return;
    }
    tbody.innerHTML = lista.map(p => {
        const esActivo = p.activo !== 0;
        return `<tr style="${esActivo ? '' : 'opacity:0.6;'}">
            <td>${p.id}</td>
            <td><strong>${escHtml(p.nombre)}</strong></td>
            <td><span style="font-size:13px;"><i class="fas fa-mobile-alt" style="color:var(--color-gold);margin-right:4px;"></i>${escHtml(p.celular)}</span></td>
            <td>${p.correo ? `<a href="mailto:${escHtml(p.correo)}" style="color:var(--color-gold);text-decoration:none;">${escHtml(p.correo)}</a>` : '<span style="color:var(--color-gray);">—</span>'}</td>
            <td style="max-width:220px;font-size:13px;color:var(--color-gray-light);">${p.productos_ofrecidos ? escHtml(p.productos_ofrecidos.length > 80 ? p.productos_ofrecidos.substring(0,80)+'…' : p.productos_ofrecidos) : '<span style="color:var(--color-gray);">—</span>'}</td>
            <td>${esActivo
                ? '<span class="badge badge-success"><i class="fas fa-check-circle"></i> Activo</span>'
                : '<span class="badge badge-danger"><i class="fas fa-times-circle"></i> Inactivo</span>'}</td>
            <td class="actions-cell">
                <button class="btn-action btn-edit" onclick="openEditProveedor(${p.id})" title="Editar"><i class="fas fa-edit"></i></button>
                <button class="btn-action ${esActivo ? 'btn-view' : 'btn-edit'}" style="${esActivo ? 'background:rgba(128,128,128,.12);color:var(--color-gray);' : 'background:rgba(76,175,80,.12);color:#4caf50;'}"
                        onclick="toggleProveedorActivo(${p.id},${!esActivo})" title="${esActivo ? 'Desactivar' : 'Activar'}">
                    <i class="fas fa-${esActivo ? 'eye-slash' : 'eye'}"></i>
                </button>
                <button class="btn-action btn-delete" onclick="eliminarProveedor(${p.id},'${escHtml(p.nombre)}')" title="Eliminar"><i class="fas fa-trash"></i></button>
            </td>
        </tr>`;
    }).join('');
}

function _provFormHTML(p = {}) {
    return `
        <div class="form-group">
            <label class="form-label">Nombre del Proveedor *</label>
            <input type="text" class="form-input" id="pvNombre" value="${escHtml(p.nombre||'')}" placeholder="Ej: Distribuidora Central" maxlength="100">
        </div>
        <div class="form-group">
            <label class="form-label">Celular *</label>
            <div id="pvCelularWrap"></div>
        </div>
        <div class="form-group">
            <label class="form-label">Correo electrónico <span style="font-weight:400;color:var(--color-gray);">(opcional)</span></label>
            <input type="email" class="form-input" id="pvCorreo" value="${escHtml(p.correo||'')}" placeholder="proveedor@empresa.com">
        </div>
        <div class="form-group">
            <label class="form-label">Productos que ofrece <span style="font-weight:400;color:var(--color-gray);">(opcional)</span></label>
            <textarea class="form-input" id="pvProductos" rows="3"
                      placeholder="Ej: Carne de res, Papas, Condimentos, Bebidas..."
                      style="resize:vertical;">${escHtml(p.productos_ofrecidos||'')}</textarea>
        </div>`;
}

function openCreateProveedor() {
    document.getElementById('modalTitle').textContent = 'Nuevo Proveedor';
    document.getElementById('modalBody').innerHTML = _provFormHTML();
    document.getElementById('pvCelularWrap').innerHTML = phoneInputHTML('pvCelular', '');
    attachCharCounter('pvNombre', 100);
    attachEmailValidator('pvCorreo');
    modalSaveHandler = saveCreateProveedor;
    openModal();
}

async function openEditProveedor(id) {
    const p = _allProveedores.find(x => x.id === id);
    if (!p) return;
    document.getElementById('modalTitle').textContent = 'Editar Proveedor';
    document.getElementById('modalBody').innerHTML = _provFormHTML(p);
    document.getElementById('pvCelularWrap').innerHTML = phoneInputHTML('pvCelular', p.celular || '');
    attachCharCounter('pvNombre', 100);
    attachEmailValidator('pvCorreo');
    modalSaveHandler = () => saveEditProveedor(id);
    openModal();
}

async function saveCreateProveedor() {
    const nombre   = document.getElementById('pvNombre')?.value.trim();
    const celular  = getPhoneValue('pvCelular');
    const correo   = document.getElementById('pvCorreo')?.value.trim() || null;
    const productos = document.getElementById('pvProductos')?.value.trim() || null;
    if (!nombre)  { showToast('El nombre del proveedor es requerido', 'error'); return; }
    if (!celular || !isPhoneValid('pvCelular')) { showToast('Ingresa un celular válido para el proveedor', 'error'); return; }
    if (correo && !validateEmailFormat(correo)) { showToast('El correo electrónico no tiene formato válido', 'error'); return; }
    try {
        const res  = await fetch('/api/proveedores', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, celular, correo, productos_ofrecidos: productos })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al crear proveedor', 'error'); return; }
        showToast('Proveedor registrado exitosamente');
        closeModal();
        await loadProveedores();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

async function saveEditProveedor(id) {
    const nombre   = document.getElementById('pvNombre')?.value.trim();
    const celular  = getPhoneValue('pvCelular');
    const correo   = document.getElementById('pvCorreo')?.value.trim() || null;
    const productos = document.getElementById('pvProductos')?.value.trim() || null;
    if (!nombre)  { showToast('El nombre del proveedor es requerido', 'error'); return; }
    if (!celular || !isPhoneValid('pvCelular')) { showToast('Ingresa un celular válido para el proveedor', 'error'); return; }
    if (correo && !validateEmailFormat(correo)) { showToast('El correo electrónico no tiene formato válido', 'error'); return; }
    try {
        const res  = await fetch(`/api/proveedores/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, celular, correo, productos_ofrecidos: productos })
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error al actualizar proveedor', 'error'); return; }
        showToast('Proveedor actualizado exitosamente');
        closeModal();
        await loadProveedores();
    } catch (_) { showToast('Error de conexión', 'error'); }
}

async function toggleProveedorActivo(id, activar) {
    const p = _allProveedores.find(x => x.id === id);
    document.getElementById('confirmMsg').innerHTML =
        `¿${activar ? 'Activar' : 'Desactivar'} al proveedor <strong style="color:var(--color-gold);">${escHtml(p?.nombre || '')}</strong>?`;
    document.getElementById('confirmOkBtn').innerHTML = `<i class="fas fa-${activar ? 'eye' : 'eye-slash'}"></i> ${activar ? 'Activar' : 'Desactivar'}`;
    document.getElementById('confirmOkBtn').className = activar ? 'btn btn-primary' : 'btn btn-danger';
    document.getElementById('confirmOkBtn').onclick = async () => {
        closeConfirm();
        try {
            const res  = await fetch(`/api/proveedores/${id}/activo`, {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ activo: activar })
            });
            const data = await res.json();
            if (!res.ok) { showToast(data.error || 'Error', 'error'); return; }
            showToast(data.mensaje);
            await loadProveedores();
        } catch (_) { showToast('Error de conexión', 'error'); }
    };
    document.getElementById('confirmModal').classList.add('active');
}

async function eliminarProveedor(id, nombre) {
    document.getElementById('confirmMsg').innerHTML =
        `¿Eliminar el proveedor <strong style="color:var(--color-gold);">${escHtml(nombre)}</strong>? Esta acción no se puede deshacer.`;
    document.getElementById('confirmOkBtn').innerHTML = '<i class="fas fa-trash"></i> Eliminar';
    document.getElementById('confirmOkBtn').className = 'btn btn-danger';
    document.getElementById('confirmOkBtn').onclick = async () => {
        closeConfirm();
        try {
            const res  = await fetch(`/api/proveedores/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (!res.ok) { showToast(data.error || 'Error al eliminar', 'error'); return; }
            showToast(data.mensaje);
            await loadProveedores();
        } catch (_) { showToast('Error de conexión', 'error'); }
    };
    document.getElementById('confirmModal').classList.add('active');
}

// ============================================================
// AUDITORÍA
// ============================================================
let _auditoriaPage = 1;
let _auditoriaTotal = 0;

async function loadAuditoria(page = 1) {
    _auditoriaPage = page;
    const accion      = document.getElementById('auditAccionFilter')?.value.trim() || '';
    const modulo      = document.getElementById('auditModuloFilter')?.value || '';
    const fechaInicio = document.getElementById('auditFechaInicio')?.value || '';
    const fechaFin    = document.getElementById('auditFechaFin')?.value || '';
    const criticas    = document.getElementById('auditSoloCriticas')?.checked ? '1' : '';

    const params = new URLSearchParams({ page });
    if (accion)      params.append('accion', accion);
    if (modulo)      params.append('modulo', modulo);
    if (fechaInicio) params.append('fecha_inicio', fechaInicio);
    if (fechaFin)    params.append('fecha_fin', fechaFin);
    if (criticas)    params.append('solo_criticas', criticas);

    // Reset stats to loading state
    ['auditStatTotal','auditStatCriticas','auditStatPagina'].forEach(id => {
        const el = document.getElementById(id); if (el) el.textContent = '…';
    });

    try {
        const res  = await fetch(`/api/auditoria?${params}`);
        const data = await res.json();
        if (!res.ok) { showToast(data.error || 'Error cargando auditoría', 'error'); return; }

        _auditoriaTotal = data.total;
        const totalPags = Math.ceil(data.total / data.limit) || 1;

        // Update stat cards
        const el = id => document.getElementById(id);
        if (el('auditStatTotal'))     el('auditStatTotal').textContent     = data.total.toLocaleString('es-CO');
        if (el('auditStatCriticas'))  el('auditStatCriticas').textContent  = data.rows.filter(r => r.es_critica).length + (data.rows.length < data.total ? '+' : '');
        if (el('auditStatModulos'))   loadAuditoriaModulosCount();
        if (el('auditStatPagina'))    el('auditStatPagina').textContent    = data.page;
        if (el('auditStatTotalPags')) el('auditStatTotalPags').textContent = totalPags;

        renderAuditoria(data.rows);
        renderAuditoriaPaginacion(data.total, data.page, data.limit);

        if (page === 1) loadAuditoriaModulos();
    } catch(e) {
        document.getElementById('auditoriaTbody').innerHTML =
            '<tr><td colspan="6" class="text-center text-muted">Error de conexión</td></tr>';
    }
}

async function loadAuditoriaModulos() {
    try {
        const res   = await fetch('/api/auditoria/modulos');
        const mods  = await res.json();
        const sel   = document.getElementById('auditModuloFilter');
        const current = sel.value;
        sel.innerHTML = '<option value="">Todos los módulos</option>';
        mods.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m; opt.textContent = m;
            if (m === current) opt.selected = true;
            sel.appendChild(opt);
        });
        const el = document.getElementById('auditStatModulos');
        if (el) el.textContent = mods.length;
    } catch(e) {}
}

async function loadAuditoriaModulosCount() {
    try {
        const res  = await fetch('/api/auditoria/modulos');
        const mods = await res.json();
        const el   = document.getElementById('auditStatModulos');
        if (el) el.textContent = mods.length;
    } catch(e) {}
}

function renderAuditoria(rows) {
    const tbody = document.getElementById('auditoriaTbody');
    if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding:40px 0;">
            <i class="fas fa-shield-alt" style="font-size:32px;opacity:0.3;display:block;margin-bottom:10px;"></i>
            No hay registros con los filtros aplicados</td></tr>`;
        return;
    }
    tbody.innerHTML = rows.map(r => {
        const dt = new Date(r.timestamp);
        const fecha = dt.toLocaleDateString('es-CO', { day:'2-digit', month:'2-digit', year:'numeric' });
        const hora  = dt.toLocaleTimeString('es-CO', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
        return `
        <tr class="${r.es_critica ? 'audit-row-critica' : ''}">
            <td style="white-space:nowrap;">
                <div style="font-size:13px;font-weight:500;color:var(--color-white);">${fecha}</div>
                <div style="font-size:11px;color:var(--color-gray);">${hora}</div>
                ${r.es_critica ? '<span class="audit-critica-tag"><i class="fas fa-exclamation"></i> CRÍTICA</span>' : ''}
            </td>
            <td>
                <div style="font-weight:600;font-size:13px;color:var(--color-white);">${escHtml(r.usuario_nombre)}</div>
                <div style="font-size:11px;color:var(--color-gray);text-transform:capitalize;">${escHtml(r.usuario_rol)}</div>
            </td>
            <td>
                <span class="badge badge-secondary" style="font-size:11px;text-transform:none;letter-spacing:0;">
                    <i class="fas fa-cube" style="font-size:9px;"></i> ${escHtml(r.modulo)}
                </span>
            </td>
            <td>
                <span style="font-size:12px;font-weight:700;color:var(--color-gold);letter-spacing:0.5px;">
                    ${escHtml(r.accion)}
                </span>
            </td>
            <td style="font-size:12px;color:var(--color-gray-light);max-width:280px;">${escHtml(r.descripcion)}</td>
            <td style="font-size:11px;color:var(--color-gray);font-family:monospace;">${escHtml(r.ip) || '—'}</td>
        </tr>`;
    }).join('');
}

function renderAuditoriaPaginacion(total, page, limit) {
    const bar   = document.getElementById('auditoriaPagination');
    const pages = Math.ceil(total / limit) || 1;

    let html = `<span style="color:var(--color-gray);font-size:12px;">${total.toLocaleString('es-CO')} registro${total !== 1 ? 's' : ''}</span>`;
    if (pages > 1) {
        html += `<div style="display:flex;align-items:center;gap:6px;margin-left:12px;">`;
        html += `<button class="btn-action btn-edit" style="width:30px;height:30px;"
                    onclick="loadAuditoria(${page-1})" ${page <= 1 ? 'disabled style="opacity:.4;cursor:not-allowed;"' : ''}>
                    <i class="fas fa-chevron-left" style="font-size:11px;"></i></button>`;
        html += `<span style="color:var(--color-white);font-size:13px;font-weight:600;padding:0 8px;">${page} / ${pages}</span>`;
        html += `<button class="btn-action btn-edit" style="width:30px;height:30px;"
                    onclick="loadAuditoria(${page+1})" ${page >= pages ? 'disabled style="opacity:.4;cursor:not-allowed;"' : ''}>
                    <i class="fas fa-chevron-right" style="font-size:11px;"></i></button>`;
        html += `</div>`;
    }
    bar.innerHTML = html;
}

function resetAuditoriaFiltros() {
    ['auditAccionFilter','auditModuloFilter','auditFechaInicio','auditFechaFin'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
    });
    const chk = document.getElementById('auditSoloCriticas'); if (chk) chk.checked = false;
    loadAuditoria(1);
}

/* ============================================================
   CHATBOT — Asistente IA La Milagrosa
   ============================================================ */
let _chatOpen      = false;
let _chatHistorial = [];
let _chatBusy      = false;

function toggleChat() {
    _chatOpen = !_chatOpen;
    const panel = document.getElementById('chatPanel');
    const icon  = document.getElementById('chatFabIcon');
    if (!panel || !icon) return;
    if (_chatOpen) {
        panel.hidden = false;
        icon.className = 'fas fa-times';
        const inp = document.getElementById('chatInput');
        if (inp) setTimeout(() => inp.focus(), 80);
    } else {
        panel.hidden = true;
        icon.className = 'fas fa-robot';
    }
}

async function sendChatMessage() {
    if (_chatBusy) return;
    const input    = document.getElementById('chatInput');
    const pregunta = (input?.value || '').trim();
    if (!pregunta) return;

    _chatBusy      = true;
    input.value    = '';
    input.disabled = true;
    const sendBtn  = document.querySelector('.chat-send-btn');
    if (sendBtn) sendBtn.disabled = true;

    _appendChatMsg('user', pregunta);
    _chatHistorial.push({ role: 'user', content: pregunta });

    const typingId = _appendChatTyping();

    try {
        const res  = await fetch('/api/chatbot', {
            method : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body   : JSON.stringify({ pregunta, historial: _chatHistorial.slice(-8) })
        });
        const data = await res.json();
        _removeChatTyping(typingId);

        if (!res.ok) {
            _appendChatMsg('bot', '⚠️ ' + (data.error || 'Error al obtener respuesta'));
        } else {
            _appendChatMsg('bot', data.respuesta);
            _chatHistorial.push({ role: 'assistant', content: data.respuesta });
        }
    } catch (_) {
        _removeChatTyping(typingId);
        _appendChatMsg('bot', '⚠️ Error de conexión. Verifica que el servidor esté activo.');
    } finally {
        _chatBusy = false;
        if (input)   { input.disabled = false; input.focus(); }
        if (sendBtn) sendBtn.disabled = false;
    }
}

function _appendChatMsg(role, text) {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    const div       = document.createElement('div');
    div.className   = 'chat-msg chat-msg-' + (role === 'user' ? 'user' : 'bot');
    const safe      = _chatEscape(text);
    if (role === 'bot') {
        div.innerHTML = `<div class="chat-msg-icon"><i class="fas fa-robot"></i></div><div class="chat-msg-bubble">${safe}</div>`;
    } else {
        div.innerHTML = `<div class="chat-msg-bubble">${safe}</div>`;
    }
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function _appendChatTyping() {
    const container = document.getElementById('chatMessages');
    if (!container) return '';
    const id        = 'chat-typing-' + Date.now();
    const div       = document.createElement('div');
    div.id          = id;
    div.className   = 'chat-msg chat-msg-bot chat-typing';
    div.innerHTML   = `<div class="chat-msg-icon"><i class="fas fa-robot"></i></div><div class="chat-msg-bubble"><div class="chat-dot"></div><div class="chat-dot"></div><div class="chat-dot"></div></div>`;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
    return id;
}

function _removeChatTyping(id) {
    document.getElementById(id)?.remove();
}

function _chatEscape(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');
}

