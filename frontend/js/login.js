// Login JavaScript - La Milagrosa

// ── Recuperación de contraseña ────────────────────────────────
function toggleForgot(show) {
    document.getElementById('loginForm').style.display   = show ? 'none' : 'block';
    document.getElementById('forgotPanel').style.display = show ? 'block' : 'none';
    if (show) {
        document.getElementById('forgotContainer').innerHTML = '';
        document.getElementById('forgotCorreo').value = '';
    }
}

async function sendForgot() {
    const correo = document.getElementById('forgotCorreo').value.trim();
    const container = document.getElementById('forgotContainer');
    const btn = document.getElementById('forgotBtn');

    if (!correo) {
        container.innerHTML = '<div class="login-error"><i class="fas fa-exclamation-circle"></i> Ingresa tu correo.</div>';
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '<div class="login-loading"><div class="login-spinner"></div><span>Enviando...</span></div>';
    container.innerHTML = '';

    try {
        const res = await fetch('/api/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo })
        });
        const data = await res.json();

        if (res.ok) {
            container.innerHTML = `
                <div class="login-error" style="background:rgba(76,175,80,0.12);
                    border-color:rgba(76,175,80,0.4);color:#4caf50;margin-bottom:12px;">
                    <i class="fas fa-check-circle"></i> ${data.mensaje}
                </div>`;
        } else {
            container.innerHTML = `
                <div class="login-error"><i class="fas fa-exclamation-circle"></i> ${data.error}</div>`;
        }
    } catch {
        container.innerHTML = '<div class="login-error"><i class="fas fa-wifi"></i> Error de conexión.</div>';
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<span class="button-text">Enviar enlace</span>';
    }
}
// ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function() {
    // No recordar credenciales: limpiar formulario al cargar
    setTimeout(() => {
        const c = document.getElementById('correo');
        const p = document.getElementById('contraseña');
        if (c) c.value = '';
        if (p) p.value = '';
    }, 50);

    const loginForm = document.getElementById('loginForm');
    const loginButton = document.getElementById('loginButton');
    const errorContainer = document.getElementById('errorContainer');

    // Verificar si ya hay una sesión activa
    checkAuth();

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const correo = document.getElementById('correo').value;
        const contraseña = document.getElementById('contraseña').value;

        // Validaciones básicas
        if (!correo || !contraseña) {
            showError('Por favor completa todos los campos');
            return;
        }

        if (!validateEmail(correo)) {
            showError('Correo electrónico inválido');
            return;
        }

        if (contraseña.length < 6) {
            showError('La contraseña debe tener al menos 6 caracteres');
            return;
        }

        // Deshabilitar botón y mostrar loading
        setLoading(true);

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ correo, contraseña })
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('usuario', JSON.stringify(data.usuario));
                window.location.href = '/dashboard';
            } else if (response.status === 429 && data.bloqueado) {
                // Cuenta bloqueada: mostrar mensaje con cuenta regresiva
                showBloqueo(data.restante_ms);
                setLoading(false);
            } else {
                showError(data.error || 'Error al iniciar sesión');
                setLoading(false);
            }
        } catch (error) {
            console.error('Error:', error);
            showError('Error de conexión. Por favor intenta nuevamente');
            setLoading(false);
        }
    });

    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    let _bloqueoInterval = null;

    function showError(message) {
        if (_bloqueoInterval) { clearInterval(_bloqueoInterval); _bloqueoInterval = null; }
        errorContainer.innerHTML = `
            <div class="login-error">
                <i class="fas fa-exclamation-circle"></i> ${message}
            </div>
        `;
        loginButton.disabled = false;
        loginButton.innerHTML = '<span class="button-text">Iniciar Sesión</span>';
    }

    function showBloqueo(restanteMs) {
        if (_bloqueoInterval) clearInterval(_bloqueoInterval);

        let fin = Date.now() + restanteMs;
        loginButton.disabled = true;

        function tick() {
            const diff = Math.max(0, fin - Date.now());
            const mins = Math.floor(diff / 60000);
            const secs = Math.floor((diff % 60000) / 1000);
            const texto = mins > 0
                ? `${mins}:${String(secs).padStart(2, '0')} min`
                : `${secs} seg`;

            errorContainer.innerHTML = `
                <div class="login-error" style="background:rgba(196,30,58,0.15);border-color:rgba(196,30,58,0.5);">
                    <i class="fas fa-lock"></i>
                    <strong>Cuenta bloqueada</strong><br>
                    <small>Demasiados intentos fallidos. Intenta de nuevo en <strong>${texto}</strong>.</small>
                </div>
            `;
            loginButton.innerHTML = `<span class="button-text"><i class="fas fa-lock"></i> Bloqueado (${texto})</span>`;

            if (diff <= 0) {
                clearInterval(_bloqueoInterval);
                _bloqueoInterval = null;
                loginButton.disabled = false;
                loginButton.innerHTML = '<span class="button-text">Iniciar Sesión</span>';
                errorContainer.innerHTML = `
                    <div class="login-error" style="background:rgba(76,175,80,0.1);border-color:rgba(76,175,80,0.4);color:#4caf50;">
                        <i class="fas fa-unlock"></i> Bloqueo levantado. Puedes intentar de nuevo.
                    </div>
                `;
            }
        }

        tick();
        _bloqueoInterval = setInterval(tick, 1000);
    }

    function setLoading(loading) {
        if (loading) {
            loginButton.disabled = true;
            loginButton.innerHTML = `
                <div class="login-loading">
                    <div class="login-spinner"></div>
                    <span>Cargando...</span>
                </div>
            `;
        } else {
            loginButton.disabled = false;
            loginButton.innerHTML = '<span class="button-text">Iniciar Sesión</span>';
        }
    }

    async function checkAuth() {
        try {
            const response = await fetch('/api/auth/check');
            const data = await response.json();
            
            if (data.autenticado) {
                window.location.href = '/dashboard';
            }
        } catch (error) {
            console.error('Error al verificar autenticación:', error);
        }
    }
});
