const pool = require('../config/database');

class Proveedor {
    static async ensureTable() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS proveedores (
                id                   INT AUTO_INCREMENT PRIMARY KEY,
                nombre               VARCHAR(100) NOT NULL,
                celular              VARCHAR(30)  NOT NULL UNIQUE,
                correo               VARCHAR(100) NULL,
                productos_ofrecidos  TEXT         NULL,
                activo               TINYINT(1)   NOT NULL DEFAULT 1,
                created_at           TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
                updated_at           TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    }

    static async findAll() {
        const [rows] = await pool.query('SELECT * FROM proveedores ORDER BY nombre ASC');
        return rows;
    }

    static async findAllActivos() {
        const [rows] = await pool.query('SELECT * FROM proveedores WHERE activo = 1 ORDER BY nombre ASC');
        return rows;
    }

    static async findById(id) {
        const [rows] = await pool.query('SELECT * FROM proveedores WHERE id = ?', [id]);
        return rows[0] || null;
    }

    static async findByCelular(celular) {
        const [rows] = await pool.query('SELECT * FROM proveedores WHERE celular = ?', [celular.trim()]);
        return rows[0] || null;
    }

    static async findByCorreo(correo) {
        const [rows] = await pool.query('SELECT * FROM proveedores WHERE correo = ?', [correo.trim()]);
        return rows[0] || null;
    }

    static async create({ nombre, celular, correo, productos_ofrecidos }) {
        const [result] = await pool.query(
            'INSERT INTO proveedores (nombre, celular, correo, productos_ofrecidos) VALUES (?, ?, ?, ?)',
            [nombre.trim(), celular.trim(), correo?.trim() || null, productos_ofrecidos?.trim() || null]
        );
        return result.insertId;
    }

    static async update(id, { nombre, celular, correo, productos_ofrecidos }) {
        const [result] = await pool.query(
            'UPDATE proveedores SET nombre = ?, celular = ?, correo = ?, productos_ofrecidos = ? WHERE id = ?',
            [nombre.trim(), celular.trim(), correo?.trim() || null, productos_ofrecidos?.trim() || null, id]
        );
        return result.affectedRows > 0;
    }

    static async toggleActivo(id, activo) {
        const [result] = await pool.query('UPDATE proveedores SET activo = ? WHERE id = ?', [activo ? 1 : 0, id]);
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM proveedores WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
}

module.exports = Proveedor;
