const pool = require('../config/database');

class Usuario {
    // Agrega columnas de perfil extendido si aún no existen
    // Asegura que el ENUM del campo rol incluya 'superadmin'
    static async ensureRolEnum() {
        const [cols] = await pool.query("SHOW COLUMNS FROM usuarios WHERE Field = 'rol'");
        if (cols.length && !cols[0].Type.includes('superadmin')) {
            await pool.query(
                "ALTER TABLE usuarios MODIFY COLUMN rol ENUM('superadmin','administrador','mesero','cajero','armador','carnes','papas','cliente') DEFAULT 'cliente'"
            );
        }
    }

    // Garantiza que exista exactamente un superadmin.
    // Orden de búsqueda: 1) ya existe → nada, 2) primer administrador → promover,
    // 3) correo por defecto con otro rol → promover, 4) crear cuenta nueva.
    static async ensureDefaultSuperAdmin() {
        const [existing] = await pool.query("SELECT id FROM usuarios WHERE rol = 'superadmin' LIMIT 1");
        if (existing.length > 0) return;

        // Promover al primer administrador existente (el dueño original del sistema)
        const [firstAdmin] = await pool.query(
            "SELECT id, nombre, correo FROM usuarios WHERE rol = 'administrador' ORDER BY id ASC LIMIT 1"
        );
        if (firstAdmin.length > 0) {
            await pool.query("UPDATE usuarios SET rol = 'superadmin' WHERE id = ?", [firstAdmin[0].id]);
            console.log('=================================');
            console.log('Administrador promovido a Super Admin:');
            console.log(`  Nombre: ${firstAdmin[0].nombre}`);
            console.log(`  Correo: ${firstAdmin[0].correo}`);
            console.log('=================================');
            return;
        }

        const defaultEmail = 'admin@milagrosa.com';

        // Si el correo por defecto existe con otro rol, promoverlo
        const [byEmail] = await pool.query(
            'SELECT id, nombre FROM usuarios WHERE correo = ? LIMIT 1', [defaultEmail]
        );
        if (byEmail.length > 0) {
            await pool.query("UPDATE usuarios SET rol = 'superadmin' WHERE id = ?", [byEmail[0].id]);
            console.log('=================================');
            console.log('Usuario promovido a Super Admin:');
            console.log(`  Nombre: ${byEmail[0].nombre}`);
            console.log(`  Correo: ${defaultEmail}`);
            console.log('=================================');
            return;
        }

        // No existe ningún candidato: crear cuenta nueva
        const bcrypt = require('bcrypt');
        const hash = await bcrypt.hash('admin1234', 10);
        await pool.query(
            'INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
            ['Super Admin', defaultEmail, hash, 'superadmin']
        );
        console.log('=================================');
        console.log('Super Admin creado por defecto:');
        console.log('  Correo:     admin@milagrosa.com');
        console.log('  Contraseña: admin1234');
        console.log('  ¡Cambia la contraseña al iniciar!');
        console.log('=================================');
    }

    static async ensureProfileColumns() {
        const alteraciones = [
            "ALTER TABLE usuarios ADD COLUMN apellidos   VARCHAR(100) NULL AFTER nombre",
            "ALTER TABLE usuarios ADD COLUMN edad        TINYINT UNSIGNED NULL",
            "ALTER TABLE usuarios ADD COLUMN telefono    VARCHAR(20)  NULL",
            "ALTER TABLE usuarios ADD COLUMN foto_perfil LONGTEXT     NULL"
        ];
        for (const sql of alteraciones) {
            try { await pool.query(sql); } catch (e) {
                if (e.code !== 'ER_DUP_FIELDNAME') throw e;
            }
        }
    }

    static async findAll() {
        const [rows] = await pool.query(
            'SELECT id, nombre, apellidos, correo, rol, telefono, edad, foto_perfil, created_at FROM usuarios ORDER BY id DESC'
        );
        return rows;
    }

    /**
     * Filtra usuarios por texto libre (LIKE en nombre/apellidos/correo) y/o rol exacto.
     * Ambos filtros se combinan con AND; sin parámetros equivale a findAll().
     */
    static async search({ q, rol } = {}) {
        const conditions = [];
        const params = [];
        if (q) {
            conditions.push('(nombre LIKE ? OR apellidos LIKE ? OR correo LIKE ?)');
            const like = `%${q}%`;
            params.push(like, like, like);
        }
        if (rol) {
            conditions.push('rol = ?');
            params.push(rol);
        }
        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const [rows] = await pool.query(
            `SELECT id, nombre, apellidos, correo, rol, telefono, edad, foto_perfil, created_at FROM usuarios ${where} ORDER BY id DESC`,
            params
        );
        return rows;
    }

    static async findById(id) {
        const [rows] = await pool.query(
            'SELECT id, nombre, apellidos, correo, rol, telefono, edad, foto_perfil, created_at FROM usuarios WHERE id = ?',
            [id]
        );
        return rows[0];
    }

    // Incluye contrasena (solo para verificación interna)
    static async findByIdWithPassword(id) {
        const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [id]);
        return rows[0];
    }

    static async findByEmail(correo) {
        const [rows] = await pool.query('SELECT * FROM usuarios WHERE correo = ?', [correo]);
        return rows[0];
    }

    static async create(usuario) {
        const { nombre, correo, contrasena, rol } = usuario;
        const [result] = await pool.query(
            'INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
            [nombre, correo, contrasena, rol]
        );
        return result.insertId;
    }

    // Actualización admin (nombre, correo, rol)
    static async update(id, usuario) {
        const { nombre, correo, rol } = usuario;
        const [result] = await pool.query(
            'UPDATE usuarios SET nombre = ?, correo = ?, rol = ? WHERE id = ?',
            [nombre, correo, rol, id]
        );
        return result.affectedRows > 0;
    }

    // Actualización perfil personal (nombre, apellidos, edad, telefono, foto_perfil)
    static async updatePerfil(id, datos) {
        const { nombre, apellidos, edad, telefono, foto_perfil } = datos;
        const [result] = await pool.query(
            'UPDATE usuarios SET nombre = ?, apellidos = ?, edad = ?, telefono = ?, foto_perfil = ? WHERE id = ?',
            [nombre, apellidos || null, edad || null, telefono || null, foto_perfil || null, id]
        );
        return result.affectedRows > 0;
    }

    static async updatePassword(id, hash) {
        await pool.query('UPDATE usuarios SET contrasena = ? WHERE id = ?', [hash, id]);
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM usuarios WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
}

module.exports = Usuario;
