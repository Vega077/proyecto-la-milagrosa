const pool = require('../config/database');

class Inventario {
    static async ensureProveedorColumn() {
        try { await pool.query('ALTER TABLE inventario ADD COLUMN proveedor_id INT NULL'); } catch (_) {}
    }

    static async ensureLoteColumns() {
        const cols = [
            ['lote_id',           'INT NULL'],
            ['costo_unitario',    'DECIMAL(10,4) NULL'],
            ['impacto_economico', 'DECIMAL(12,2) NULL'],
            ['fecha_vencimiento', 'DATE NULL'],
            ['motivo_tipo',       "VARCHAR(30) NULL"],
        ];
        for (const [col, def] of cols) {
            try { await pool.query(`ALTER TABLE inventario ADD COLUMN ${col} ${def}`); } catch (_) {}
        }
    }

    // Precio promedio ponderado de compra de una materia prima
    static async getPrecioPromedio(materia_prima_id) {
        const [rows] = await pool.query(`
            SELECT SUM(cantidad * costo_unitario) / NULLIF(SUM(cantidad), 0) AS precio_promedio
            FROM inventario
            WHERE movimiento = 'entrada'
              AND materia_prima_id = ?
              AND costo_unitario IS NOT NULL
              AND costo_unitario > 0
        `, [materia_prima_id]);
        return parseFloat(rows[0]?.precio_promedio) || 0;
    }

    // Items con fecha de vencimiento dentro de los próximos `dias` días
    static async getVencimientos(dias = 14) {
        const [rows] = await pool.query(`
            SELECT i.id, i.cantidad, i.fecha_vencimiento, i.costo_unitario,
                   mp.nombre AS materia_prima_nombre, mp.unidad,
                   DATEDIFF(i.fecha_vencimiento, CURDATE()) AS dias_restantes,
                   pv.nombre AS proveedor_nombre
            FROM inventario i
            JOIN materias_primas mp ON i.materia_prima_id = mp.id
            LEFT JOIN lotes_entrada l ON i.lote_id = l.id
            LEFT JOIN proveedores pv  ON l.proveedor_id = pv.id
            WHERE i.movimiento = 'entrada'
              AND i.fecha_vencimiento IS NOT NULL
              AND i.fecha_vencimiento >= CURDATE()
              AND DATEDIFF(i.fecha_vencimiento, CURDATE()) <= ?
            ORDER BY i.fecha_vencimiento ASC
        `, [dias]);
        return rows;
    }

    static async findAll() {
        const [rows] = await pool.query(`
            SELECT i.*,
                   mp.nombre  as materia_prima_nombre,
                   mp.unidad  as materia_prima_unidad,
                   p.nombre   as producto_nombre,
                   u.nombre   as usuario_nombre,
                   pv.nombre  as proveedor_nombre,
                   pv.celular as proveedor_celular
            FROM inventario i
            LEFT JOIN materias_primas mp ON i.materia_prima_id = mp.id
            LEFT JOIN productos p        ON i.producto_id = p.id
            LEFT JOIN usuarios u         ON i.usuario_id  = u.id
            LEFT JOIN proveedores pv     ON i.proveedor_id = pv.id
            ORDER BY i.id DESC
        `);
        return rows;
    }

    static async getStock() {
        const [rows] = await pool.query(`
            SELECT mp.id, mp.nombre, mp.unidad, mp.stock_minimo,
                   COALESCE(SUM(CASE WHEN i.movimiento = 'entrada' THEN i.cantidad ELSE 0 END), 0) AS total_entradas,
                   COALESCE(SUM(CASE WHEN i.movimiento = 'salida'  THEN i.cantidad ELSE 0 END), 0) AS total_salidas,
                   COALESCE(SUM(CASE WHEN i.movimiento = 'entrada' THEN i.cantidad
                                     WHEN i.movimiento = 'salida'  THEN -i.cantidad ELSE 0 END), 0) AS stock_actual
            FROM materias_primas mp
            LEFT JOIN inventario i ON i.materia_prima_id = mp.id
            GROUP BY mp.id, mp.nombre, mp.unidad, mp.stock_minimo
            ORDER BY mp.nombre ASC
        `);
        return rows;
    }

    static async findById(id) {
        const [rows] = await pool.query('SELECT * FROM inventario WHERE id = ?', [id]);
        return rows[0];
    }

    static async create(movimiento) {
        const {
            materia_prima_id, cantidad, tipo_movimiento, descripcion, usuario_id, proveedor_id,
            lote_id, costo_unitario, impacto_economico, fecha_vencimiento, motivo_tipo
        } = movimiento;
        const [result] = await pool.query(
            `INSERT INTO inventario
             (materia_prima_id, cantidad, movimiento, descripcion, usuario_id, proveedor_id,
              lote_id, costo_unitario, impacto_economico, fecha_vencimiento, motivo_tipo)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                materia_prima_id || null, cantidad, tipo_movimiento, descripcion || null,
                usuario_id || null, proveedor_id || null,
                lote_id || null,
                costo_unitario != null ? parseFloat(costo_unitario) : null,
                impacto_economico != null ? parseFloat(impacto_economico) : null,
                fecha_vencimiento || null,
                motivo_tipo || null
            ]
        );
        return result.insertId;
    }

    /**
     * Devuelve materias primas cuyo stock actual (entradas − salidas) es menor a su stock_minimo,
     * ordenadas de menor a mayor stock_actual. El parámetro threshold se ignora; se usa stock_minimo de cada fila.
     */
    static async getLowStock(threshold) {
        const [rows] = await pool.query(`
            SELECT mp.id, mp.nombre, mp.unidad, mp.stock_minimo,
                   COALESCE(SUM(CASE WHEN i.movimiento = 'entrada' THEN i.cantidad
                                     WHEN i.movimiento = 'salida'  THEN -i.cantidad
                                     ELSE 0 END), 0) AS stock_actual
            FROM materias_primas mp
            LEFT JOIN inventario i ON i.materia_prima_id = mp.id
            GROUP BY mp.id, mp.nombre, mp.unidad, mp.stock_minimo
            HAVING stock_actual < mp.stock_minimo
            ORDER BY stock_actual ASC
        `);
        return rows;
    }

    static async getByProducto(producto_id) {
        const [rows] = await pool.query('SELECT * FROM inventario WHERE producto_id = ? ORDER BY fecha DESC', [producto_id]);
        return rows;
    }

    static async getMovimientosByDateRange(startDate, endDate) {
        const [rows] = await pool.query(
            'SELECT * FROM inventario WHERE fecha BETWEEN ? AND ? ORDER BY fecha DESC',
            [startDate, endDate]
        );
        return rows;
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM inventario WHERE id = ?', [id]);
        return result.affectedRows;
    }
}

module.exports = Inventario;
