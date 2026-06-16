const pool = require('../config/database');

class Producto {
    static async ensureActivoColumn() {
        try {
            await pool.query('ALTER TABLE productos ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1');
        } catch (_) { /* column already exists */ }
    }

    static async findAll({ soloActivos = false } = {}) {
        const where = soloActivos ? 'WHERE activo = 1' : '';
        const [rows] = await pool.query(`SELECT * FROM productos ${where} ORDER BY nombre ASC`);
        return rows;
    }

    static async findById(id) {
        const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [id]);
        return rows[0];
    }

    static async create(producto) {
        const { nombre, descripcion, precio, stock, imagen, categoria } = producto;
        const [result] = await pool.query(
            'INSERT INTO productos (nombre, descripcion, precio, stock, imagen, categoria) VALUES (?, ?, ?, ?, ?, ?)',
            [nombre, descripcion, precio, stock, imagen, categoria]
        );
        return result.insertId;
    }

    static async update(id, producto) {
        const { nombre, descripcion, precio, stock, imagen, categoria } = producto;
        const [result] = await pool.query(
            'UPDATE productos SET nombre = ?, descripcion = ?, precio = ?, stock = ?, imagen = ?, categoria = ? WHERE id = ?',
            [nombre, descripcion, precio, stock, imagen, categoria, id]
        );
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM productos WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    static async updateStock(id, cantidad) {
        const [result] = await pool.query(
            'UPDATE productos SET stock = stock + ? WHERE id = ?',
            [cantidad, id]
        );
        return result.affectedRows > 0;
    }

    static async toggleActivo(id, activo) {
        const [result] = await pool.query(
            'UPDATE productos SET activo = ? WHERE id = ?',
            [activo ? 1 : 0, id]
        );
        return result.affectedRows > 0;
    }

    static async getLowStock(threshold = 10) {
        const [rows] = await pool.query('SELECT * FROM productos WHERE activo = 1 AND stock < ? ORDER BY stock ASC', [threshold]);
        return rows;
    }
}

module.exports = Producto;
