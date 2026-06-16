const pool = require('../config/database');

class Empleado {
    static async ensureTables() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS empleados (
                id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                usuario_id          INT UNIQUE NOT NULL,
                numero_documento    VARCHAR(30) UNIQUE NOT NULL,
                tipo_documento      ENUM('CC','TI','CE','PA') NOT NULL DEFAULT 'CC',
                fecha_ingreso       DATE NOT NULL,
                cargo               VARCHAR(100) NOT NULL,
                tipo_contrato       ENUM('indefinido','fijo','obra','aprendizaje') NOT NULL DEFAULT 'indefinido',
                salario             DECIMAL(12,2) NOT NULL DEFAULT 0,
                estado              ENUM('activo','inactivo','vacaciones','permiso','retirado') NOT NULL DEFAULT 'activo',
                contacto_emergencia_nombre  VARCHAR(150) NULL,
                contacto_emergencia_telefono VARCHAR(20) NULL,
                foto                LONGTEXT NULL,
                notas               TEXT NULL,
                created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS empleado_estados (
                id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                empleado_id INT UNSIGNED NOT NULL,
                estado_anterior ENUM('activo','inactivo','vacaciones','permiso','retirado') NULL,
                estado_nuevo    ENUM('activo','inactivo','vacaciones','permiso','retirado') NOT NULL,
                motivo          TEXT NOT NULL,
                cambiado_por_id INT NOT NULL,
                cambiado_por_nombre VARCHAR(150) NOT NULL,
                timestamp   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (empleado_id) REFERENCES empleados(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
    }

    static async ensureBloqueadoColumn() {
        try {
            await pool.query(
                "ALTER TABLE usuarios ADD COLUMN bloqueado TINYINT(1) NOT NULL DEFAULT 0"
            );
        } catch (e) {
            if (e.code !== 'ER_DUP_FIELDNAME') throw e;
        }
    }

    static async findAll() {
        const [rows] = await pool.query(`
            SELECT e.*,
                   u.nombre AS usuario_nombre, u.correo AS usuario_correo,
                   u.rol AS usuario_rol, u.bloqueado AS usuario_bloqueado
            FROM empleados e
            JOIN usuarios u ON u.id = e.usuario_id
            ORDER BY e.id DESC
        `);
        return rows;
    }

    static async findById(id) {
        const [rows] = await pool.query(`
            SELECT e.*,
                   u.nombre AS usuario_nombre, u.correo AS usuario_correo,
                   u.rol AS usuario_rol, u.bloqueado AS usuario_bloqueado
            FROM empleados e
            JOIN usuarios u ON u.id = e.usuario_id
            WHERE e.id = ?
        `, [id]);
        return rows[0];
    }

    static async findByUsuarioId(usuario_id) {
        const [rows] = await pool.query(`
            SELECT e.*,
                   u.nombre AS usuario_nombre, u.correo AS usuario_correo,
                   u.rol AS usuario_rol, u.bloqueado AS usuario_bloqueado
            FROM empleados e
            JOIN usuarios u ON u.id = e.usuario_id
            WHERE e.usuario_id = ?
        `, [usuario_id]);
        return rows[0];
    }

    static async create(data) {
        const {
            usuario_id, numero_documento, tipo_documento, fecha_ingreso,
            cargo, tipo_contrato, salario,
            contacto_emergencia_nombre, contacto_emergencia_telefono,
            foto, notas
        } = data;
        const [result] = await pool.query(
            `INSERT INTO empleados
             (usuario_id, numero_documento, tipo_documento, fecha_ingreso, cargo,
              tipo_contrato, salario, contacto_emergencia_nombre, contacto_emergencia_telefono, foto, notas)
             VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
            [usuario_id, numero_documento, tipo_documento, fecha_ingreso, cargo,
             tipo_contrato, salario || 0,
             contacto_emergencia_nombre || null,
             contacto_emergencia_telefono || null,
             foto || null,
             notas || null]
        );
        return result.insertId;
    }

    static async update(id, data) {
        const {
            numero_documento, tipo_documento, fecha_ingreso, cargo, tipo_contrato,
            salario, contacto_emergencia_nombre, contacto_emergencia_telefono, foto, notas
        } = data;
        const [result] = await pool.query(
            `UPDATE empleados SET
             numero_documento=?, tipo_documento=?, fecha_ingreso=?, cargo=?,
             tipo_contrato=?, salario=?, contacto_emergencia_nombre=?,
             contacto_emergencia_telefono=?, foto=?, notas=?
             WHERE id=?`,
            [numero_documento, tipo_documento, fecha_ingreso, cargo, tipo_contrato,
             salario || 0,
             contacto_emergencia_nombre || null,
             contacto_emergencia_telefono || null,
             foto || null,
             notas || null,
             id]
        );
        return result.affectedRows > 0;
    }

    static async cambiarEstado(id, { estado_anterior, estado_nuevo, motivo, cambiado_por_id, cambiado_por_nombre }) {
        await pool.query('UPDATE empleados SET estado = ? WHERE id = ?', [estado_nuevo, id]);
        await pool.query(
            `INSERT INTO empleado_estados
             (empleado_id, estado_anterior, estado_nuevo, motivo, cambiado_por_id, cambiado_por_nombre)
             VALUES (?,?,?,?,?,?)`,
            [id, estado_anterior || null, estado_nuevo, motivo, cambiado_por_id, cambiado_por_nombre]
        );
    }

    static async getHistorialEstados(empleado_id) {
        const [rows] = await pool.query(
            'SELECT * FROM empleado_estados WHERE empleado_id = ? ORDER BY id DESC',
            [empleado_id]
        );
        return rows;
    }

    static async setBloqueado(usuario_id, bloqueado) {
        await pool.query('UPDATE usuarios SET bloqueado = ? WHERE id = ?', [bloqueado ? 1 : 0, usuario_id]);
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM empleados WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
}

module.exports = Empleado;
