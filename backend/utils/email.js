const nodemailer = require('nodemailer');

let _transporter = null;

function getTransporter() {
    if (_transporter) return _transporter;
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;

    _transporter = nodemailer.createTransport({
        host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
        port:   parseInt(process.env.EMAIL_PORT) || 587,
        secure: false,
        auth:   { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
    return _transporter;
}

// Verifica la conexión SMTP; llamar una sola vez al iniciar el servidor.
async function verifyEmailConnection() {
    const t = getTransporter();
    if (!t) {
        console.warn('[Email] Sin configuración → los correos se mostrarán solo en consola (modo desarrollo).');
        console.warn('[Email] Completa EMAIL_USER y EMAIL_PASS en el archivo .env para activar el envío real.');
        return false;
    }
    try {
        await t.verify();
        console.log(`[Email] ✓ Conexión SMTP verificada — correos activos desde: ${process.env.EMAIL_USER}`);
        return true;
    } catch (err) {
        console.error('[Email] ✗ Error al conectar con el servidor SMTP:', err.message);
        console.error('[Email]   Revisa EMAIL_USER, EMAIL_PASS y que hayas generado una contraseña de aplicación de Gmail.');
        _transporter = null; // resetear para que no quede en estado inválido
        return false;
    }
}

async function sendPasswordReset(correo, nombre, token) {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const link = `${baseUrl}/reset-password?token=${token}`;
    const t = getTransporter();

    if (!t) {
        // Sin configuración de email: mostrar enlace en consola (desarrollo)
        console.log('\n========== ENLACE DE RECUPERACIÓN (desarrollo) ==========');
        console.log(`Usuario : ${correo}`);
        console.log(`Enlace  : ${link}`);
        console.log('==========================================================\n');
        return { devLink: link };
    }

    await t.sendMail({
        from: process.env.EMAIL_FROM || `"La Milagrosa" <${process.env.EMAIL_USER}>`,
        to: correo,
        subject: 'Recuperación de contraseña – La Milagrosa',
        html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;
                    background:#111;color:#eee;border-radius:12px;padding:36px;">
            <h2 style="color:#d4af37;text-align:center;margin-bottom:4px;">🍔 La Milagrosa</h2>
            <p style="color:#888;text-align:center;margin-top:0;">Sistema de Gestión</p>
            <hr style="border-color:#2d2d2d;margin:20px 0;">
            <p>Hola <strong>${nombre}</strong>,</p>
            <p>Recibimos una solicitud para restablecer tu contraseña. Haz clic en el botón
               para continuar:</p>
            <div style="text-align:center;margin:28px 0;">
                <a href="${link}"
                   style="background:#d4af37;color:#000;padding:14px 32px;border-radius:8px;
                          text-decoration:none;font-weight:700;font-size:15px;display:inline-block;">
                    Restablecer contraseña
                </a>
            </div>
            <p style="color:#666;font-size:13px;">⏱ Este enlace expira en <strong>1 hora</strong>.</p>
            <p style="color:#666;font-size:13px;">
                Si no solicitaste este cambio, ignora este correo. Tu contraseña no se modificará.
            </p>
            <hr style="border-color:#2d2d2d;margin:20px 0;">
            <p style="color:#444;font-size:11px;text-align:center;">
                Restaurante La Milagrosa – Ocaña, Norte de Santander
            </p>
        </div>`
    });
}

const ESTADO_LABELS = {
    activo:     'Activo',
    inactivo:   'Inactivo',
    vacaciones: 'En Vacaciones',
    permiso:    'Con Permiso',
    retirado:   'Retirado'
};

async function sendEstadoEmpleado(correo, nombre, estado, motivo) {
    const label = ESTADO_LABELS[estado] || estado;
    const t = getTransporter();

    if (!t) {
        console.log('\n========== NOTIFICACIÓN ESTADO LABORAL (desarrollo) ==========');
        console.log(`Empleado : ${nombre} <${correo}>`);
        console.log(`Nuevo estado: ${label}`);
        console.log(`Motivo: ${motivo}`);
        console.log('================================================================\n');
        return;
    }

    await t.sendMail({
        from: process.env.EMAIL_FROM || `"La Milagrosa" <${process.env.EMAIL_USER}>`,
        to: correo,
        subject: `Cambio de estado laboral – La Milagrosa`,
        html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;
                    background:#111;color:#eee;border-radius:12px;padding:36px;">
            <h2 style="color:#d4af37;text-align:center;margin-bottom:4px;">🍔 La Milagrosa</h2>
            <p style="color:#888;text-align:center;margin-top:0;">Sistema de Gestión</p>
            <hr style="border-color:#2d2d2d;margin:20px 0;">
            <p>Hola <strong>${nombre}</strong>,</p>
            <p>Tu estado laboral ha sido actualizado:</p>
            <div style="background:#1a1a1a;border-radius:8px;padding:16px 20px;margin:20px 0;">
                <p style="margin:0 0 6px;color:#888;font-size:13px;">Nuevo estado</p>
                <p style="margin:0;color:#d4af37;font-size:18px;font-weight:700;">${label}</p>
            </div>
            <div style="background:#1a1a1a;border-radius:8px;padding:16px 20px;margin:20px 0;">
                <p style="margin:0 0 6px;color:#888;font-size:13px;">Motivo</p>
                <p style="margin:0;color:#eee;font-size:14px;">${motivo}</p>
            </div>
            <p style="color:#666;font-size:13px;">
                Si tienes dudas sobre este cambio, comunícate con el administrador del sistema.
            </p>
            <hr style="border-color:#2d2d2d;margin:20px 0;">
            <p style="color:#444;font-size:11px;text-align:center;">
                Restaurante La Milagrosa – Ocaña, Norte de Santander
            </p>
        </div>`
    });
}

module.exports = { sendPasswordReset, sendEstadoEmpleado, verifyEmailConnection };
