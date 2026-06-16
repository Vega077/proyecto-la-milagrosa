const pool = require('../config/database');

/* ════════════════════════════════════════════════
   UTILIDADES
════════════════════════════════════════════════ */

function norm(t) {
    return String(t).toLowerCase()
        .replace(/á/g,'a').replace(/é/g,'e').replace(/í/g,'i')
        .replace(/ó/g,'o').replace(/ú/g,'u').replace(/ü/g,'u')
        .replace(/ñ/g,'n');
}

function fmt(n) {
    return '$' + Number(n || 0).toLocaleString('es-CO', { minimumFractionDigits: 0 });
}

const DIAS_ES = {
    Sunday:'Domingo', Monday:'Lunes', Tuesday:'Martes',
    Wednesday:'Miercoles', Thursday:'Jueves', Friday:'Viernes', Saturday:'Sabado'
};

/* ════════════════════════════════════════════════
   EXTRACCION DE RANGO DE FECHAS
════════════════════════════════════════════════ */

function extractDateRange(text) {
    const t = norm(text);

    const meses = {
        enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,
        julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12
    };
    for (const [nombre, num] of Object.entries(meses)) {
        if (t.includes(nombre)) {
            const ym = text.match(/\b(20\d{2})\b/);
            const y  = ym ? ym[1] : new Date().getFullYear();
            const mm = String(num).padStart(2,'0');
            return { start:`'${y}-${mm}-01'`, end:`LAST_DAY('${y}-${mm}-01')`, label:`${nombre} ${y}` };
        }
    }

    if (/hoy|dia de hoy|este dia/.test(t))
        return { start:'CURDATE()', end:'CURDATE()', label:'hoy' };
    if (/ayer|dia anterior/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 1 DAY)', end:'DATE_SUB(CURDATE(),INTERVAL 1 DAY)', label:'ayer' };
    if (/semana pasada|semana anterior|ultima semana/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 14 DAY)', end:'DATE_SUB(CURDATE(),INTERVAL 8 DAY)', label:'la semana pasada' };
    if (/esta semana|semana actual|7 dias|siete dias/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 7 DAY)', end:'CURDATE()', label:'los últimos 7 días' };
    if (/mes pasado|mes anterior|ultimo mes/.test(t))
        return { start:"DATE_FORMAT(DATE_SUB(CURDATE(),INTERVAL 1 MONTH),'%Y-%m-01')", end:"LAST_DAY(DATE_SUB(CURDATE(),INTERVAL 1 MONTH))", label:'el mes pasado' };
    if (/este mes|mes actual|mes en curso/.test(t))
        return { start:"DATE_FORMAT(CURDATE(),'%Y-%m-01')", end:'CURDATE()', label:'este mes' };
    if (/30 dias|treinta dias/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 30 DAY)', end:'CURDATE()', label:'los últimos 30 días' };
    if (/ano pasado|anio pasado|year anterior/.test(t))
        return { start:"DATE_FORMAT(DATE_SUB(CURDATE(),INTERVAL 1 YEAR),'%Y-01-01')", end:"DATE_FORMAT(DATE_SUB(CURDATE(),INTERVAL 1 YEAR),'%Y-12-31')", label:'el año pasado' };
    if (/este ano|este anio|ano actual|en curso/.test(t))
        return { start:"DATE_FORMAT(CURDATE(),'%Y-01-01')", end:'CURDATE()', label:'este año' };
    if (/siempre|historial|todos los|historico|historicamente/.test(t))
        return { start:"'2000-01-01'", end:'CURDATE()', label:'todo el historial' };

    const ym = text.match(/\b(20\d{2})\b/);
    if (ym) return { start:`'${ym[1]}-01-01'`, end:`'${ym[1]}-12-31'`, label:`el año ${ym[1]}` };

    return { start:'CURDATE()', end:'CURDATE()', label:'hoy' };
}

/* ════════════════════════════════════════════════
   DETECCION DE INTENCION
   Orden de prioridad: analítica compleja → temas → fallback
════════════════════════════════════════════════ */

function detectIntent(text) {
    const t = norm(text);

    // ── Consultas de uso del sistema (máxima prioridad) ───────────
    const esComoUsar = /como (usar|usas|uso|se usa|agrego|creo|registro|funciona|hago|genero|edito|configuro|cambio|accedo|manejo|elimino|desactivo|activo)|como se (hace|agrega|crea|registra|modifica|edita|elimina|cambia)|instrucciones|tutorial|paso a paso|para que sirve|que hace (el|la)|explicame|explica el|como funciona|como puedo (crear|agregar|registrar|editar|eliminar|cambiar|ver|acceder)|guia|manual/.test(t);
    const tieneModulo = /producto|inventari|insumo|pedid|venta|factur|mesa|emplead|usuario|proveedor|cocina|estadistic|auditori|configurac|perfil|contrasena|accesib|chatbot|asistente|sistema/.test(t);
    if (esComoUsar || (tieneModulo && /como|que es|que hace|para que/.test(t)))
        return 'manual';

    // ── Análisis avanzado ──────────────────────────────────────────
    if (/mes mas vend|mes mejor|mejor mes|mes.*record|que mes.*mas|meses.*rank|ranking.*mes/.test(t))
        return 'top_mes';
    if (/resumen.*mes.*vend|resumen.*mejor mes|mejor mes.*resumen|detalle.*mes.*mas/.test(t))
        return 'resumen_mejor_mes';
    if (/dia.*semana.*mas|semana.*dia.*mas|mejor dia|que dia.*mas|vendemos mas.*dia|dia.*ventas/.test(t))
        return 'top_dia_semana';
    if (/hora.*mas|hora pico|hora con mas|cuando.*mas pedid|hora.*vend/.test(t))
        return 'top_hora';
    if (/comparar|comparacion|vs |versus|este mes.*anterior|anterior.*este mes|como.*fue.*vs|diferencia.*mes/.test(t))
        return 'comparacion_meses';
    if (/promedio.*venta|venta.*promedio|media.*venta|diario.*promedio|promedio.*diario/.test(t))
        return 'promedio_ventas';
    if (/mas rentab|mas gananc|mas ingres|deja mas|genera mas/.test(t))
        return 'top_rentable';
    if (/tendencia|crecer|decrecer|evolucion|como.*evolucion|progres/.test(t))
        return 'tendencia_ventas';
    if (/metodo.*pago|pago.*metodo|efectivo.*tarjeta|forma de pago/.test(t))
        return 'metodos_pago';
    if (/cliente.*frecuente|cliente.*mas|quien.*compra mas/.test(t))
        return 'top_clientes';

    // ── Temas generales ───────────────────────────────────────────
    if (/top|mejor|mas vend|mas pedid|popular|favorit|ranking|lider/.test(t))
        return 'top_producto';
    if (/bajo|agotad|escas|sin stock|critico|repon|falt/.test(t))
        return 'bajo_stock';
    if (/vend|venta|ingres|recaud|factur|cobr|dinero|plata|ganan|cuanto.*hicimos/.test(t))
        return 'ventas';
    if (/inventari|stock|materi|ingredient|insumo|almacen/.test(t))
        return 'inventario';
    if (/product|menu|plat|comid|bebid|precio|carta|catalog|ofert|que hay|que tien/.test(t))
        return 'productos';
    if (/pedid|orden|encarg|solicitud|domicilio/.test(t))
        return 'pedidos';
    if (/emplead|personal|trabaj|staff|equip|quien trabaj/.test(t))
        return 'empleados';
    if (/proveedor|suminstr|abastec/.test(t))
        return 'proveedores';
    if (/mesa|salon|disponib/.test(t))
        return 'mesas';
    if (/resumen|panorama|como.*va|como.*esta.*restau|estado.*general/.test(t))
        return 'resumen';

    return 'ayuda';
}

/* ════════════════════════════════════════════════
   SUGERIDOR "¿QUISISTE DECIR?"
════════════════════════════════════════════════ */

const SUGERENCIAS = [
    { kw:['mes','vend','mejor','mas'],           p:'¿cuál fue el mes más vendido en todo el historial?' },
    { kw:['resumen','mes','mas'],                p:'¿puedes darme el resumen del mes más vendido?' },
    { kw:['dia','semana','mas','vend'],           p:'¿qué día de la semana vendemos más?' },
    { kw:['promedio','venta','diario'],           p:'¿cuál es el promedio de ventas diarias este mes?' },
    { kw:['comparar','mes','anterior'],           p:'¿cómo fue este mes comparado con el anterior?' },
    { kw:['producto','popular','vend'],           p:'¿cuál es el producto más vendido este mes?' },
    { kw:['producto','rentable','ganancia'],      p:'¿cuál es el producto más rentable?' },
    { kw:['venta','hoy'],                        p:'¿cuánto vendimos hoy?' },
    { kw:['venta','semana'],                     p:'¿cuánto vendimos esta semana?' },
    { kw:['venta','mes'],                        p:'¿cuánto vendimos este mes?' },
    { kw:['inventario','stock','bajo'],           p:'¿qué insumos tienen stock bajo o están agotados?' },
    { kw:['pedido','hoy','estado'],               p:'¿cuántos pedidos hay hoy y cuál es su estado?' },
    { kw:['empleado','trabaja'],                  p:'¿quiénes son los empleados activos?' },
    { kw:['mesa','disponible'],                   p:'¿qué mesas están disponibles ahora?' },
    { kw:['proveedor','producto'],                p:'¿qué proveedores tenemos y qué ofrecen?' },
    { kw:['tendencia','venta','mes'],             p:'¿cómo han evolucionado las ventas por mes?' },
    { kw:['metodo','pago','mas'],                p:'¿cuál es el método de pago más usado?' },
    { kw:['hora','mas','venta'],                  p:'¿a qué hora del día vendemos más?' },
    { kw:['como','agregar','producto'],           p:'¿cómo agrego un producto nuevo al catálogo?' },
    { kw:['como','crear','pedido'],               p:'¿cómo creo un pedido?' },
    { kw:['como','inventario','entrada'],         p:'¿cómo registro una entrada al inventario?' },
    { kw:['como','factura','generar'],            p:'¿cómo genero una factura?' },
    { kw:['como','empleado','agregar'],           p:'¿cómo agrego un nuevo empleado?' },
    { kw:['como','contrasena','cambiar'],         p:'¿cómo cambio mi contraseña?' },
    { kw:['como','cocina','usar'],                p:'¿cómo uso el módulo de cocina?' },
    { kw:['para','que','auditoria'],              p:'¿para qué sirve el módulo de auditoría?' },
];

function sugerirPregunta(text) {
    const t = norm(text);
    const words = t.split(/\s+/).filter(w => w.length > 2);

    let mejor = null, mejorScore = 0;
    for (const s of SUGERENCIAS) {
        const score = s.kw.filter(k => words.some(w => w.includes(k) || k.includes(w))).length;
        if (score > mejorScore) { mejorScore = score; mejor = s; }
    }

    const opciones = SUGERENCIAS.slice(0, 6).map(s => `• ${s.p}`).join('\n');

    if (mejor && mejorScore > 0) {
        return `No entendí tu pregunta completamente.\n\n¿Quisiste decir:\n"${mejor.p}"?\n\nOtras cosas que puedo responder:\n${opciones}`;
    }

    return `No pude entender tu pregunta. Prueba con algo como:\n\n${opciones}\n\nO escribe "ayuda" para ver todas las opciones.`;
}

/* ════════════════════════════════════════════════
   BASE DE CONOCIMIENTO — USO DEL SISTEMA
════════════════════════════════════════════════ */

const KNOWLEDGE = {
    productos: {
        kw: ['product','menu','carta','plat','comid','bebid','catalog'],
        titulo: '🍽️ Módulo: Productos',
        contenido: `El módulo de Productos gestiona el catálogo completo del restaurante.

📌 Cómo agregar un producto:
1. En el menú lateral, haz clic en "Productos"
2. Haz clic en el botón "Nuevo Producto" (esquina superior derecha)
3. Llena el formulario:
   • Nombre del producto (obligatorio)
   • Categoría: elige de la lista o escribe una nueva
   • Precio de venta (obligatorio)
   • Descripción: texto breve del plato
   • Stock inicial: cantidad disponible
   • Imagen: sube una foto del producto (opcional)
4. Haz clic en "Guardar"

✏️ Cómo editar un producto:
• Busca el producto en la tabla → clic en el ícono ✏️ (lápiz)
• Modifica los campos que necesites → "Guardar"

🔴 Cómo desactivar/activar un producto:
• Usa el toggle (interruptor) en la columna "Estado" de la tabla
• Los productos inactivos no aparecen en el menú de pedidos

🔍 Buscar y filtrar:
• Usa la barra de búsqueda para filtrar por nombre
• Usa las pestañas de categoría para ver por grupo

⚠️ Tip: Si el stock de un producto llega a 0, el sistema lo marca automáticamente como bajo stock.`
    },

    inventario: {
        kw: ['inventari','stock','materi','ingredient','insumo','almacen','materia prima'],
        titulo: '📦 Módulo: Inventario y Materias Primas',
        contenido: `El módulo de Inventario controla el stock de todos los ingredientes e insumos del restaurante.

📌 Cómo registrar una ENTRADA de insumos:
1. Ve a "Inventario" en el menú lateral
2. Haz clic en "Registrar Entrada"
3. Selecciona la materia prima (ingrediente)
4. Ingresa la cantidad recibida
5. Selecciona el proveedor (opcional)
6. Ingresa el costo unitario y fecha de vencimiento (opcional)
7. Haz clic en "Guardar"

📌 Cómo registrar una SALIDA de insumos:
1. Haz clic en "Registrar Salida"
2. Selecciona la materia prima
3. Ingresa la cantidad utilizada
4. Indica el motivo (consumo, merma, etc.)
5. Haz clic en "Guardar"

📌 Cómo agregar una nueva Materia Prima:
1. Ve a "Materias Primas" en el menú
2. Haz clic en "Nueva Materia Prima"
3. Escribe el nombre, unidad de medida y stock mínimo
4. El stock mínimo define cuándo se activa la alerta de reposición

📊 Ver el estado del inventario:
• La tabla muestra el stock actual de cada insumo
• 🟢 Verde: stock OK | 🟡 Amarillo: bajo mínimo | 🔴 Rojo: agotado

⚠️ Tip: El sistema calcula el stock automáticamente sumando entradas y restando salidas.`
    },

    pedidos: {
        kw: ['pedid','orden','encarg','domicilio','solicitud'],
        titulo: '📋 Módulo: Pedidos',
        contenido: `El módulo de Pedidos gestiona todas las órdenes del restaurante (mesa y domicilio).

📌 Cómo crear un nuevo pedido:
1. Ve a "Pedidos" en el menú lateral
2. Haz clic en "Nuevo Pedido"
3. Llena los datos:
   • Nombre del cliente
   • Ubicación: número de mesa o "Domicilio"
   • Observaciones generales (opcional)
4. Agrega los productos:
   • Busca el producto por nombre
   • Ajusta la cantidad
   • Agrega una observación por ítem si lo necesitas (ej: "sin cebolla")
5. Haz clic en "Crear Pedido"

🔄 Estados de un pedido:
• Pendiente → El pedido fue creado, espera ser tomado
• En preparación → La cocina está preparando el pedido
• Listo → El pedido está listo para ser entregado
• Entregado → El cliente recibió su pedido
• Cancelado → El pedido fue cancelado (requiere motivo)

📌 Cómo cambiar el estado de un pedido:
• En la tabla de pedidos, haz clic en el botón del estado actual
• Selecciona el nuevo estado del pedido

❌ Cómo cancelar un pedido:
• Haz clic en el ícono ❌ del pedido
• Selecciona el motivo de cancelación
• Escribe una descripción (opcional)

⚠️ Tip: Los pedidos de domicilio generan automáticamente un número de seguimiento.`
    },

    ventas: {
        kw: ['venta','registrar venta','cobro','cobrar','caja'],
        titulo: '💰 Módulo: Ventas',
        contenido: `El módulo de Ventas registra todas las transacciones económicas del restaurante.

📌 Cómo registrar una venta manualmente:
1. Ve a "Ventas" en el menú lateral
2. Haz clic en "Nueva Venta"
3. Selecciona el pedido asociado (opcional)
4. Ingresa el monto total
5. Selecciona el método de pago:
   • Efectivo
   • Tarjeta
   • Transferencia
6. Haz clic en "Registrar Venta"

📌 Registro automático desde pedidos:
• Cuando un pedido se marca como "Entregado", puedes generar la venta directamente desde el pedido
• Esto vincula automáticamente el pedido con la venta

📊 Ver historial de ventas:
• La tabla muestra todas las ventas con fecha, monto y método de pago
• Usa los filtros de fecha para buscar ventas de un período específico
• Puedes ver el total del día en la parte superior

⚠️ Tip: Para anular una venta, cambia su estado a "anulada" desde la tabla (solo administradores).`
    },

    facturacion: {
        kw: ['factur','factura','comprobante','recibo','fiscal'],
        titulo: '🧾 Módulo: Facturación',
        contenido: `El módulo de Facturación genera comprobantes formales de las ventas.

📌 Cómo generar una factura:
1. Ve a "Facturación" en el menú lateral
2. Selecciona la venta desde la lista
3. Haz clic en "Generar Factura"
4. Revisa los datos del comprobante
5. Haz clic en "Confirmar"

📌 Cómo enviar una factura por correo:
• Abre la factura generada
• Haz clic en "Enviar por correo"
• Ingresa el correo del cliente
• Haz clic en "Enviar"

📌 Cómo imprimir o descargar una factura:
• Abre la factura → haz clic en "Imprimir" o "Descargar PDF"

📊 Historial de facturas:
• La tabla muestra todas las facturas con número, fecha y monto
• Puedes buscar por número de factura o fecha

⚠️ Tip: Solo las ventas con estado "completada" pueden generar factura.`
    },

    mesas: {
        kw: ['mesa','salon','silla','capacidad','disponib','reserva'],
        titulo: '🪑 Módulo: Mesas',
        contenido: `El módulo de Mesas gestiona la distribución y estado del salón del restaurante.

📌 Cómo ver el estado del salón:
• Ve a "Mesas" en el menú lateral
• Verás todas las mesas con su estado actual:
  🟢 Libre → disponible para nuevos clientes
  🔴 Ocupada → tiene clientes actualmente

📌 Cómo cambiar el estado de una mesa manualmente:
1. Haz clic en la mesa que deseas cambiar
2. Selecciona el nuevo estado (Libre / Ocupada)
3. Confirma el cambio

📌 Cómo asignar una mesa a un pedido:
• Al crear un pedido, en el campo "Ubicación" escribe el número de mesa
• El sistema actualiza automáticamente el estado de la mesa

📌 Cómo agregar nuevas mesas:
1. En el módulo Mesas, haz clic en "Nueva Mesa"
2. Ingresa el número de mesa y la capacidad (personas)
3. Haz clic en "Guardar"

⚠️ Tip: Cuando un pedido se marca como entregado o cancelado, la mesa vuelve a estado "Libre" automáticamente.`
    },

    empleados: {
        kw: ['emplead','personal','trabaj','contrato','cargo','salario','nomina'],
        titulo: '👥 Módulo: Empleados',
        contenido: `El módulo de Empleados gestiona toda la información del personal del restaurante.

📌 Cómo agregar un nuevo empleado:
1. Ve a "Empleados" en el menú lateral
2. Haz clic en "Nuevo Empleado"
3. Llena el formulario:
   • Selecciona el usuario del sistema asociado (debe existir en Usuarios)
   • Número y tipo de documento (CC, TI, CE, PA)
   • Fecha de ingreso
   • Cargo (mesero, cocinero, cajero, etc.)
   • Tipo de contrato (indefinido, fijo, obra, aprendizaje)
   • Salario
   • Contacto de emergencia (opcional)
4. Haz clic en "Guardar"

📌 Cómo cambiar el estado de un empleado:
1. Busca el empleado en la tabla
2. Haz clic en el ícono de estado
3. Selecciona el nuevo estado:
   • Activo → trabajando normalmente
   • Inactivo → sin funciones temporalmente
   • Vacaciones → en período de descanso
   • Permiso → ausencia con permiso
   • Retirado → desvinculado del restaurante
4. Escribe el motivo del cambio (obligatorio)

📌 Cómo bloquear/desbloquear el acceso de un empleado:
• Desde la ficha del empleado, usa el botón "Bloquear acceso"
• El empleado no podrá iniciar sesión mientras esté bloqueado

⚠️ Tip: El historial de cambios de estado queda registrado automáticamente.`
    },

    usuarios: {
        kw: ['usuario','rol','acceso','login','sesion','permission','permiso','admin','cuenta'],
        titulo: '👤 Módulo: Usuarios',
        contenido: `El módulo de Usuarios gestiona las cuentas y permisos de acceso al sistema.

📌 Roles disponibles:
• Administrador → acceso completo a todos los módulos
• Cajero → ventas, pedidos, facturación
• Cocinero → módulo de cocina y pedidos (solo lectura del estado)
• Mesero → pedidos y mesas

📌 Cómo crear un nuevo usuario:
1. Ve a "Usuarios" (solo disponible para administradores)
2. Haz clic en "Nuevo Usuario"
3. Llena el formulario:
   • Nombre completo
   • Correo electrónico (usado para login)
   • Contraseña temporal
   • Rol (administrador, cajero, cocinero, mesero)
4. Haz clic en "Crear"

📌 Cómo cambiar el rol de un usuario:
• Busca el usuario → clic en ✏️ editar → cambia el rol → Guardar

📌 Cómo restablecer la contraseña de un usuario:
• Ve al perfil del usuario → "Restablecer contraseña"
• El usuario recibirá un correo con el enlace de restablecimiento

📌 Cómo desactivar un usuario:
• Busca el usuario → usa el toggle activo/inactivo

⚠️ Tip: Solo puede haber un administrador principal. Para más admins, contacta al administrador del sistema.`
    },

    proveedores: {
        kw: ['proveedor','suminstr','abastec','compra','materia prima.*proveedor'],
        titulo: '🚚 Módulo: Proveedores',
        contenido: `El módulo de Proveedores gestiona los contactos comerciales del restaurante.

📌 Cómo agregar un nuevo proveedor:
1. Ve a "Proveedores" en el menú lateral
2. Haz clic en "Nuevo Proveedor"
3. Llena el formulario:
   • Nombre del proveedor o empresa
   • Número de celular (campo único, no puede repetirse)
   • Correo electrónico (opcional)
   • Productos que ofrece (descripción libre)
4. Haz clic en "Guardar"

📌 Cómo editar un proveedor:
• Busca el proveedor en la tabla → clic en ✏️ → modifica → Guardar

📌 Cómo desactivar un proveedor:
• Usa el toggle activo/inactivo en la fila del proveedor
• Los proveedores inactivos no aparecen en el formulario de inventario

📌 Cómo asociar un proveedor a una entrada de inventario:
• Al registrar una entrada en Inventario, en el campo "Proveedor" selecciona de la lista

⚠️ Tip: El celular del proveedor es único en el sistema. No se puede repetir.`
    },

    cocina: {
        kw: ['cocina','chef','cociner','preparacion','ticket','comandas'],
        titulo: '👨‍🍳 Módulo: Cocina',
        contenido: `El módulo de Cocina es una vista especial para el equipo de preparación de alimentos.

📌 Cómo usar la vista de cocina:
1. Ve a "Cocina" en el menú lateral
2. Verás los pedidos activos en tarjetas:
   • Cada tarjeta muestra el número de pedido, la mesa/cliente y los ítems
   • Los ítems pendientes aparecen resaltados

📌 Cómo marcar un ítem como listo:
• Dentro de un pedido, haz clic en el ítem → marca como ✅ listo
• Cuando todos los ítems de un pedido están listos, el pedido pasa a estado "Listo"

📌 Cómo ver solo los pedidos en preparación:
• La vista de cocina filtra automáticamente los pedidos con estado "pendiente" o "en preparación"
• Los pedidos completados desaparecen de la vista

📌 Cómo ver las observaciones especiales:
• Cada ítem puede tener una nota (ej: "sin cebolla", "término medio")
• Las notas se muestran debajo del nombre del ítem en la tarjeta

⚠️ Tip: La vista de cocina se actualiza en tiempo real. No necesitas recargar la página para ver nuevos pedidos.`
    },

    estadisticas: {
        kw: ['estadistic','grafica','grafico','reporte','informe','dashboard','analisis'],
        titulo: '📈 Módulo: Estadísticas',
        contenido: `El módulo de Estadísticas muestra gráficas y análisis del rendimiento del restaurante.

📌 Qué puedes ver en Estadísticas:
• 📊 Ventas por período: gráfica de barras de ventas diarias/semanales/mensuales
• 🍽️ Productos más vendidos: ranking visual de los platos más pedidos
• 📋 Pedidos por estado: distribución de pedidos completados, cancelados, etc.
• 💳 Métodos de pago: proporción de efectivo vs. tarjeta vs. transferencia
• 📅 Comparativas de mes a mes

📌 Cómo filtrar por período:
• Usa el selector de fechas en la parte superior
• Elige entre: Hoy, Esta semana, Este mes, Este año, o un rango personalizado

📌 Cómo exportar los datos:
• Haz clic en el botón "Exportar" o "Descargar"
• Selecciona el formato (PDF o CSV)

📌 Cómo interpretar las gráficas:
• Barras altas = más ventas ese período
• La línea de tendencia muestra si las ventas van al alza o a la baja

⚠️ Tip: Las estadísticas se calculan en tiempo real. Los datos cambian a medida que se registran ventas.`
    },

    auditoria: {
        kw: ['auditori','log','registro.*accion','historial.*sistema','quien hizo','bitacora'],
        titulo: '🔍 Módulo: Auditoría',
        contenido: `El módulo de Auditoría registra automáticamente todas las acciones realizadas en el sistema.

📌 Qué registra la auditoría:
• Creación, edición y eliminación de cualquier registro
• Inicios y cierres de sesión
• Cambios de contraseña
• Cambios de estado en pedidos, empleados, etc.
• Acciones de usuarios y el momento exacto en que ocurrieron

📌 Cómo filtrar el historial:
1. Ve a "Auditoría" en el menú lateral
2. Usa los filtros disponibles:
   • Acción: crear, editar, eliminar, login, etc.
   • Módulo: pedidos, productos, usuarios, etc.
   • Fecha inicio y fecha fin
   • Usuario específico
   • Solo acciones críticas (checkbox)
3. Haz clic en "Filtrar"

📌 Cómo buscar una acción específica:
• Usa la barra de búsqueda para buscar por descripción
• Los resultados muestran: quién hizo la acción, qué hizo, cuándo y desde qué IP

📌 Navegar el historial:
• Usa los botones de paginación para navegar entre páginas

⚠️ Tip: La auditoría es de solo lectura. Nadie puede borrar el historial de acciones.`
    },

    configuracion: {
        kw: ['configuracion','configurar','perfil','contrasena','foto','accesib','tema','apariencia','fuente','letra'],
        titulo: '⚙️ Módulo: Configuración',
        contenido: `El módulo de Configuración permite personalizar tu perfil y las preferencias del sistema.

📌 Cómo actualizar tu foto de perfil:
1. Ve a "Configuración" en el menú lateral
2. En la sección "Mi Perfil", haz clic en el círculo de la foto
3. Selecciona una imagen desde tu dispositivo
4. La foto se actualiza automáticamente

📌 Cómo cambiar tu nombre y apellidos:
• En "Mi Perfil", edita los campos Nombre y Apellidos
• Haz clic en "Guardar cambios"

📌 Cómo cambiar tu contraseña:
1. En la sección "Cambiar Contraseña":
   • Ingresa tu contraseña actual
   • Ingresa la nueva contraseña
   • Confirma la nueva contraseña
2. Haz clic en "Cambiar Contraseña"

📌 Cómo ajustar la accesibilidad:
• Tema visual: elige entre Oscuro y Claro
• Contraste: Normal o Alto contraste
• Tamaño de texto: desde Pequeño (90%) hasta Extra Grande (140%)
• Espaciado: Compacto, Normal o Amplio
• Fuente dislexia: activa/desactiva fuente más legible
• Alineación del texto: Izquierda, Centro o Justificado
• Saturación de color: desde Escala de grises hasta Intenso

📌 Cómo restablecer la configuración de accesibilidad:
• Haz clic en el botón "Restablecer valores" al final de la sección de accesibilidad

⚠️ Tip: La configuración de accesibilidad se guarda automáticamente en tu navegador y se aplica cada vez que entras al sistema.`
    },

    chatbot: {
        kw: ['chatbot','asistente','chat','ia','bot','preguntar','consultar al'],
        titulo: '🤖 Asistente IA — Cómo usarlo',
        contenido: `El asistente de La Milagrosa puede responder preguntas sobre los datos del negocio y sobre el uso del sistema.

📌 Cómo abrirlo:
• Haz clic en el botón dorado 🤖 en la esquina inferior derecha de la pantalla
• Se abre un panel de chat. Escribe tu pregunta y presiona Enter o el botón ➤

📌 Qué puedes preguntarle — Datos del negocio:
• "¿cuánto vendimos hoy / esta semana / en enero?"
• "¿cuál fue el mes más vendido?"
• "¿qué productos están agotados?"
• "¿cuál es el producto más vendido este mes?"
• "¿cómo van las ventas comparadas con el mes pasado?"
• "¿a qué hora vendemos más?"
• "¿qué mesas están disponibles?"

📌 Qué puedes preguntarle — Uso del sistema:
• "¿cómo agrego un producto?"
• "¿cómo funciona el módulo de pedidos?"
• "¿cómo registro una entrada de inventario?"
• "¿cómo genero una factura?"
• "¿cómo cambio mi contraseña?"

📌 Fechas que entiende:
• Hoy, ayer, esta semana, este mes, el mes pasado
• Nombres de meses: "enero", "febrero de 2025", etc.
• Años: "en 2024", "el año pasado"
• "todo el historial" o "desde siempre"

⚠️ Tip: Si el asistente no entiende tu pregunta, te sugerirá la pregunta más parecida que puede responder.`
    },

    sistema: {
        kw: ['sistema','modulo','funciona el sistema','como usar el sistema','que puedo hacer','que tiene'],
        titulo: '🖥️ Sistema La Milagrosa — Guía General',
        contenido: `La Milagrosa es un sistema de gestión integral para restaurantes. Aquí un resumen de todos los módulos:

🍽️ Productos — Gestiona el catálogo: agrega, edita y desactiva platos y bebidas
📦 Inventario — Controla el stock de ingredientes con entradas y salidas
📋 Pedidos — Crea y gestiona órdenes de mesa y domicilio
💰 Ventas — Registra cobros y consulta el historial financiero
🧾 Facturación — Genera y envía comprobantes a los clientes
👨‍🍳 Cocina — Vista para el equipo de cocina con pedidos en tiempo real
🪑 Mesas — Controla la disponibilidad del salón
👥 Empleados — Gestiona contratos, estados y acceso del personal
👤 Usuarios — Administra cuentas y roles de acceso
🚚 Proveedores — Directorio de contactos comerciales
📈 Estadísticas — Reportes y gráficas del rendimiento
🔍 Auditoría — Historial completo de todas las acciones del sistema
⚙️ Configuración — Ajusta tu perfil y preferencias de accesibilidad

📌 Para aprender a usar cualquier módulo, pregúntame:
"¿Cómo funciona [nombre del módulo]?"
Ejemplo: "¿cómo funciona el módulo de pedidos?"`
    }
};

function handleManual(text) {
    const t = norm(text);

    // Busca el módulo más relevante
    let mejorModulo = null, mejorScore = 0;
    for (const [key, info] of Object.entries(KNOWLEDGE)) {
        const score = info.kw.filter(kw => t.includes(kw)).length;
        if (score > mejorScore) { mejorScore = score; mejorModulo = key; }
    }

    // Si no encuentra módulo específico, muestra la guía general
    if (!mejorModulo || mejorScore === 0) {
        return KNOWLEDGE.sistema.titulo + '\n\n' + KNOWLEDGE.sistema.contenido;
    }

    const info = KNOWLEDGE[mejorModulo];
    return info.titulo + '\n\n' + info.contenido;
}

/* ════════════════════════════════════════════════
   MANEJADORES
════════════════════════════════════════════════ */

async function handleVentas(dateRange) {
    const [[r]] = await pool.query(`
        SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS total,
               COALESCE(AVG(total),0) AS prom, COALESCE(MAX(total),0) AS max_v
        FROM ventas
        WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}
          AND estado='completada'
    `);
    const [metodos] = await pool.query(`
        SELECT metodo_pago, COUNT(*) AS n, COALESCE(SUM(total),0) AS total
        FROM ventas
        WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}
          AND estado='completada'
        GROUP BY metodo_pago ORDER BY total DESC
    `);

    if (Number(r.n) === 0) return `No hay ventas registradas para ${dateRange.label}.`;

    let resp = `📊 Ventas de ${dateRange.label}:\n`;
    resp += `• Total ventas: ${r.n}\n`;
    resp += `• Monto total: ${fmt(r.total)}\n`;
    resp += `• Promedio por venta: ${fmt(r.prom)}\n`;
    resp += `• Venta más alta: ${fmt(r.max_v)}\n`;
    if (metodos.length) {
        resp += `\nMétodos de pago:\n`;
        for (const m of metodos) resp += `  • ${m.metodo_pago}: ${m.n} ventas — ${fmt(m.total)}\n`;
    }
    return resp.trim();
}

async function handleTopMes() {
    const [meses] = await pool.query(`
        SELECT DATE_FORMAT(fecha,'%Y-%m') AS mes_key,
               DATE_FORMAT(fecha,'%M %Y') AS mes_nombre,
               COUNT(*) AS ventas,
               COALESCE(SUM(total),0) AS total,
               COALESCE(AVG(total),0) AS prom
        FROM ventas WHERE estado='completada'
        GROUP BY DATE_FORMAT(fecha,'%Y-%m')
        ORDER BY total DESC LIMIT 6
    `);
    if (!meses.length) return 'No hay datos históricos de ventas.';

    const iconos = ['🥇','🥈','🥉'];
    let resp = `📅 Meses con mayores ventas (todo el historial):\n\n`;
    meses.forEach((m, i) => {
        const ic = iconos[i] || `${i+1}.`;
        resp += `${ic} ${m.mes_nombre}\n   ${m.ventas} ventas | ${fmt(m.total)} | Prom: ${fmt(m.prom)}\n`;
    });
    resp += `\n✨ El mejor mes fue ${meses[0].mes_nombre} con ${fmt(meses[0].total)}.`;
    return resp;
}

async function handleResumenMejorMes() {
    const [[topMes]] = await pool.query(`
        SELECT DATE_FORMAT(fecha,'%Y-%m') AS mes_key,
               DATE_FORMAT(fecha,'%M %Y') AS mes_nombre,
               COUNT(*) AS ventas,
               COALESCE(SUM(total),0) AS total
        FROM ventas WHERE estado='completada'
        GROUP BY DATE_FORMAT(fecha,'%Y-%m')
        ORDER BY total DESC LIMIT 1
    `);
    if (!topMes) return 'No hay datos históricos de ventas.';

    const mesKey = topMes.mes_key;

    const [topProd] = await pool.query(`
        SELECT pr.nombre, SUM(dp.cantidad) AS unidades, SUM(dp.subtotal) AS generado
        FROM detalles_pedido dp
        JOIN pedidos ped ON dp.pedido_id=ped.id
        JOIN productos pr ON dp.producto_id=pr.id
        WHERE DATE_FORMAT(ped.fecha,'%Y-%m')=? AND ped.estado NOT IN('cancelado')
        GROUP BY pr.id, pr.nombre ORDER BY generado DESC LIMIT 5
    `, [mesKey]);

    const [metodos] = await pool.query(`
        SELECT metodo_pago, COUNT(*) AS n, COALESCE(SUM(total),0) AS total
        FROM ventas WHERE DATE_FORMAT(fecha,'%Y-%m')=? AND estado='completada'
        GROUP BY metodo_pago ORDER BY total DESC
    `, [mesKey]);

    const [[pedidosMes]] = await pool.query(`
        SELECT COUNT(*) AS n FROM pedidos
        WHERE DATE_FORMAT(fecha,'%Y-%m')=? AND estado NOT IN('cancelado')
    `, [mesKey]);

    let resp = `🏆 Resumen del mejor mes: ${topMes.mes_nombre}\n\n`;
    resp += `💰 Total vendido: ${fmt(topMes.total)}\n`;
    resp += `🧾 Ventas completadas: ${topMes.ventas}\n`;
    resp += `📋 Pedidos atendidos: ${pedidosMes.n}\n`;
    if (topMes.ventas > 0) resp += `📊 Promedio por venta: ${fmt(topMes.total / topMes.ventas)}\n`;

    if (topProd.length) {
        resp += `\n🍽️ Productos estrella:\n`;
        topProd.forEach((p, i) => {
            resp += `  ${i+1}. ${p.nombre} — ${p.unidades} unid. | ${fmt(p.generado)}\n`;
        });
    }
    if (metodos.length) {
        resp += `\n💳 Métodos de pago:\n`;
        for (const m of metodos) resp += `  • ${m.metodo_pago}: ${m.n} transacciones | ${fmt(m.total)}\n`;
    }
    return resp.trim();
}

async function handleTopDiaSemana() {
    const [dias] = await pool.query(`
        SELECT DAYNAME(fecha) AS dia_en, COUNT(*) AS ventas,
               COALESCE(SUM(total),0) AS total, COALESCE(AVG(total),0) AS prom
        FROM ventas WHERE estado='completada'
        GROUP BY DAYNAME(fecha)
        ORDER BY total DESC
    `);
    if (!dias.length) return 'No hay datos suficientes.';

    const iconos = ['🥇','🥈','🥉'];
    let resp = `📆 Ventas por día de la semana (histórico):\n\n`;
    dias.forEach((d, i) => {
        const nombre = DIAS_ES[d.dia_en] || d.dia_en;
        const ic = iconos[i] || `${i+1}.`;
        resp += `${ic} ${nombre}: ${d.ventas} ventas — ${fmt(d.total)} | Prom: ${fmt(d.prom)}\n`;
    });
    resp += `\n✨ El día más fuerte es ${DIAS_ES[dias[0].dia_en] || dias[0].dia_en}.`;
    return resp;
}

async function handleTopHora() {
    const [horas] = await pool.query(`
        SELECT HOUR(fecha) AS hora, COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total
        FROM ventas WHERE estado='completada'
        GROUP BY HOUR(fecha)
        ORDER BY ventas DESC LIMIT 8
    `);
    if (!horas.length) return 'No hay datos de ventas por hora.';

    let resp = `⏰ Horas con más actividad (histórico):\n\n`;
    horas.forEach((h, i) => {
        const hStr = `${String(h.hora).padStart(2,'0')}:00 - ${String(h.hora+1).padStart(2,'0')}:00`;
        resp += `${i+1}. ${hStr}: ${h.ventas} ventas — ${fmt(h.total)}\n`;
    });
    resp += `\n✨ La hora pico es ${String(horas[0].hora).padStart(2,'0')}:00 hrs.`;
    return resp;
}

async function handleComparacionMeses() {
    const [data] = await pool.query(`
        SELECT DATE_FORMAT(fecha,'%Y-%m') AS mes_key,
               DATE_FORMAT(fecha,'%M %Y') AS mes_nombre,
               COUNT(*) AS ventas,
               COALESCE(SUM(total),0) AS total
        FROM ventas WHERE estado='completada'
          AND fecha >= DATE_SUB(CURDATE(), INTERVAL 2 MONTH)
        GROUP BY DATE_FORMAT(fecha,'%Y-%m')
        ORDER BY mes_key DESC LIMIT 2
    `);

    if (data.length < 2)
        return data.length === 0
            ? 'No hay datos suficientes para comparar.'
            : `Solo hay datos de ${data[0].mes_nombre}: ${fmt(data[0].total)} en ${data[0].ventas} ventas.`;

    const [actual, anterior] = data;
    const diff = Number(actual.total) - Number(anterior.total);
    const pct  = Number(anterior.total) > 0 ? ((diff / Number(anterior.total)) * 100).toFixed(1) : '0';
    const icono = diff >= 0 ? '📈' : '📉';

    let resp = `📊 Comparación de meses:\n\n`;
    resp += `🗓️ ${actual.mes_nombre}: ${actual.ventas} ventas — ${fmt(actual.total)}\n`;
    resp += `🗓️ ${anterior.mes_nombre}: ${anterior.ventas} ventas — ${fmt(anterior.total)}\n\n`;
    resp += `${icono} Diferencia: ${diff >= 0 ? '+' : ''}${fmt(diff)} (${diff >= 0 ? '+' : ''}${pct}%)\n`;
    resp += diff >= 0
        ? '✅ Este mes va mejor que el anterior.'
        : '⚠️ Este mes va por debajo del anterior.';
    return resp;
}

async function handlePromedioVentas(dateRange) {
    const [[d]] = await pool.query(`
        SELECT COUNT(DISTINCT DATE(fecha)) AS dias,
               COUNT(*) AS ventas,
               COALESCE(SUM(total),0) AS total,
               COALESCE(AVG(total),0) AS prom_x_venta
        FROM ventas
        WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}
          AND estado='completada'
    `);
    if (Number(d.ventas) === 0) return `No hay ventas para calcular promedios en ${dateRange.label}.`;

    const promDiario = d.dias > 0 ? Number(d.total) / Number(d.dias) : 0;
    let resp = `📊 Promedios de ventas (${dateRange.label}):\n\n`;
    resp += `• Días con ventas: ${d.dias}\n`;
    resp += `• Transacciones totales: ${d.ventas}\n`;
    resp += `• Monto total: ${fmt(d.total)}\n`;
    resp += `• Promedio diario: ${fmt(promDiario)}\n`;
    resp += `• Promedio por venta: ${fmt(d.prom_x_venta)}\n`;
    return resp.trim();
}

async function handleTopRentable(dateRange) {
    const [productos] = await pool.query(`
        SELECT pr.nombre, pr.categoria,
               SUM(dp.cantidad) AS unidades,
               SUM(dp.subtotal) AS generado
        FROM detalles_pedido dp
        JOIN pedidos ped ON dp.pedido_id=ped.id
        JOIN productos pr ON dp.producto_id=pr.id
        WHERE DATE(ped.fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}
          AND ped.estado NOT IN('cancelado')
        GROUP BY pr.id, pr.nombre, pr.categoria
        ORDER BY generado DESC LIMIT 10
    `);
    if (!productos.length) return `No hay datos de ventas por producto para ${dateRange.label}.`;

    const iconos = ['🥇','🥈','🥉'];
    let resp = `💰 Productos más rentables (${dateRange.label}):\n\n`;
    productos.forEach((p, i) => {
        const ic = iconos[i] || `${i+1}.`;
        resp += `${ic} ${p.nombre}\n   ${p.unidades} unidades | ${fmt(p.generado)} generado\n`;
    });
    return resp.trim();
}

async function handleTopProducto(dateRange) {
    const [productos] = await pool.query(`
        SELECT pr.nombre, pr.categoria,
               SUM(dp.cantidad) AS unidades,
               SUM(dp.subtotal) AS generado
        FROM detalles_pedido dp
        JOIN pedidos ped ON dp.pedido_id=ped.id
        JOIN productos pr ON dp.producto_id=pr.id
        WHERE DATE(ped.fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}
          AND ped.estado NOT IN('cancelado')
        GROUP BY pr.id, pr.nombre, pr.categoria
        ORDER BY unidades DESC LIMIT 10
    `);
    if (!productos.length) {
        // Si no hay datos en el rango, buscar todo el historial
        const [hist] = await pool.query(`
            SELECT pr.nombre, SUM(dp.cantidad) AS unidades, SUM(dp.subtotal) AS generado
            FROM detalles_pedido dp
            JOIN pedidos ped ON dp.pedido_id=ped.id
            JOIN productos pr ON dp.producto_id=pr.id
            WHERE ped.estado NOT IN('cancelado')
            GROUP BY pr.id, pr.nombre ORDER BY unidades DESC LIMIT 10
        `);
        if (!hist.length) return 'No hay datos de ventas por producto todavía.';
        let resp = `🏆 Productos más vendidos (todo el historial):\n\n`;
        hist.forEach((p, i) => {
            resp += `${i+1}. ${p.nombre} — ${p.unidades} unidades | ${fmt(p.generado)}\n`;
        });
        return resp.trim();
    }

    const iconos = ['🥇','🥈','🥉'];
    let resp = `🏆 Productos más vendidos (${dateRange.label}):\n\n`;
    productos.forEach((p, i) => {
        const ic = iconos[i] || `${i+1}.`;
        resp += `${ic} ${p.nombre}\n   ${p.unidades} unidades | ${fmt(p.generado)}\n`;
    });
    return resp.trim();
}

async function handleTendenciaVentas() {
    const [meses] = await pool.query(`
        SELECT DATE_FORMAT(fecha,'%Y-%m') AS mes_key,
               DATE_FORMAT(fecha,'%M %Y') AS mes_nombre,
               COUNT(*) AS ventas,
               COALESCE(SUM(total),0) AS total
        FROM ventas WHERE estado='completada'
        GROUP BY DATE_FORMAT(fecha,'%Y-%m')
        ORDER BY mes_key ASC LIMIT 12
    `);
    if (!meses.length) return 'No hay datos suficientes para mostrar tendencias.';

    let resp = `📈 Tendencia de ventas (historial por mes):\n\n`;
    meses.forEach(m => {
        const bar = '█'.repeat(Math.max(1, Math.round(Number(m.total) / 10000)));
        resp += `${m.mes_nombre}: ${fmt(m.total)}\n`;
    });

    const primero = meses[0], ultimo = meses[meses.length - 1];
    const diff = Number(ultimo.total) - Number(primero.total);
    resp += diff >= 0
        ? `\n📈 Tendencia general: al alza desde ${primero.mes_nombre}.`
        : `\n📉 Tendencia general: a la baja desde ${primero.mes_nombre}.`;
    return resp;
}

async function handleMetodosPago(dateRange) {
    const [metodos] = await pool.query(`
        SELECT metodo_pago, COUNT(*) AS cantidad,
               COALESCE(SUM(total),0) AS total,
               COALESCE(AVG(total),0) AS prom
        FROM ventas
        WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}
          AND estado='completada'
        GROUP BY metodo_pago ORDER BY total DESC
    `);
    if (!metodos.length) return `No hay datos de pagos para ${dateRange.label}.`;

    let resp = `💳 Métodos de pago (${dateRange.label}):\n\n`;
    const gran = metodos.reduce((a, m) => a + Number(m.total), 0);
    for (const m of metodos) {
        const pct = gran > 0 ? ((Number(m.total) / gran) * 100).toFixed(1) : 0;
        resp += `• ${m.metodo_pago}: ${m.cantidad} transacciones | ${fmt(m.total)} (${pct}%)\n`;
    }
    return resp.trim();
}

async function handleProductos(text) {
    const [productos] = await pool.query(
        'SELECT nombre, descripcion, precio, stock, categoria, activo FROM productos ORDER BY categoria, nombre'
    );
    const activos   = productos.filter(p => p.activo);
    const inactivos = productos.filter(p => !p.activo);

    const cats  = [...new Set(productos.map(p => p.categoria).filter(Boolean))];
    const match = cats.find(c => norm(text).includes(norm(c)));
    if (match) {
        const lista = activos.filter(p => p.categoria === match);
        if (!lista.length) return `No hay productos activos en la categoría "${match}".`;
        let resp = `🍽️ ${match} (${lista.length} productos):\n`;
        for (const p of lista) {
            resp += `• ${p.nombre} — ${fmt(p.precio)}`;
            if (p.descripcion) resp += `\n  ${p.descripcion}`;
            resp += '\n';
        }
        return resp.trim();
    }

    const porCat = {};
    for (const p of activos) {
        const c = p.categoria || 'Sin categoría';
        if (!porCat[c]) porCat[c] = [];
        porCat[c].push(p);
    }
    let resp = `🍽️ Catálogo (${activos.length} productos activos):\n`;
    for (const [c, prods] of Object.entries(porCat)) {
        resp += `\n📌 ${c}:\n`;
        for (const p of prods) resp += `  • ${p.nombre} — ${fmt(p.precio)}\n`;
    }
    if (inactivos.length) resp += `\n(${inactivos.length} producto${inactivos.length > 1 ? 's' : ''} inactivo${inactivos.length > 1 ? 's' : ''} no mostrado${inactivos.length > 1 ? 's' : ''})`;
    return resp.trim();
}

async function handleInventario(text) {
    const [stock] = await pool.query(`
        SELECT mp.nombre, mp.unidad, mp.stock_minimo,
               COALESCE(SUM(CASE WHEN i.movimiento='entrada' THEN i.cantidad
                                 WHEN i.movimiento='salida'  THEN -i.cantidad ELSE 0 END),0) AS stock_actual
        FROM materias_primas mp
        LEFT JOIN inventario i ON i.materia_prima_id=mp.id
        GROUP BY mp.id, mp.nombre, mp.unidad, mp.stock_minimo
        ORDER BY stock_actual ASC
    `);

    const soloBajo = /bajo|agotad|poco|escas|critico|repon|falt|sin stock/.test(norm(text));
    if (soloBajo) {
        const criticos = stock.filter(s => Number(s.stock_actual) <= Number(s.stock_minimo));
        if (!criticos.length) return '✅ Todos los insumos tienen stock suficiente.';
        let resp = `⚠️ Insumos con stock bajo o agotado (${criticos.length}):\n`;
        for (const s of criticos) {
            const ic = Number(s.stock_actual) <= 0 ? '🔴 AGOTADO' : '🟡 BAJO';
            resp += `• ${ic} ${s.nombre}: ${s.stock_actual} ${s.unidad} (mín: ${s.stock_minimo})\n`;
        }
        return resp.trim();
    }

    const agotados = stock.filter(s => Number(s.stock_actual) <= 0);
    const bajos    = stock.filter(s => Number(s.stock_actual) > 0 && Number(s.stock_actual) <= Number(s.stock_minimo));
    const ok       = stock.filter(s => Number(s.stock_actual) > Number(s.stock_minimo));

    let resp = `📦 Inventario (${stock.length} insumos):\n• ✅ OK: ${ok.length}\n• 🟡 Bajo mínimo: ${bajos.length}\n• 🔴 Agotados: ${agotados.length}\n`;
    if (agotados.length) resp += `\nAgotados: ${agotados.map(s => s.nombre).join(', ')}\n`;
    if (bajos.length) {
        resp += `\nBajo mínimo:\n`;
        for (const s of bajos) resp += `  • ${s.nombre}: ${s.stock_actual} ${s.unidad} (mín: ${s.stock_minimo})\n`;
    }
    return resp.trim();
}

async function handlePedidos(dateRange) {
    const [porEstado] = await pool.query(`
        SELECT estado, COUNT(*) AS n, COALESCE(SUM(total),0) AS total
        FROM pedidos
        WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}
        GROUP BY estado ORDER BY n DESC
    `);
    const [[activos]] = await pool.query(
        "SELECT COUNT(*) AS n FROM pedidos WHERE estado IN('pendiente','en_preparacion')"
    );

    let resp = `📋 Pedidos de ${dateRange.label}:\n`;
    if (!porEstado.length) {
        resp += `No hay pedidos registrados para ${dateRange.label}.\n`;
    } else {
        for (const p of porEstado) resp += `• ${p.estado}: ${p.n} pedidos — ${fmt(p.total)}\n`;
    }
    resp += `\nActivos ahora (pendiente/en preparación): ${activos.n}`;
    return resp.trim();
}

async function handleEmpleados() {
    const [empleados] = await pool.query(`
        SELECT u.nombre, e.cargo, e.estado
        FROM empleados e JOIN usuarios u ON e.usuario_id=u.id
        WHERE e.estado!='retirado' ORDER BY e.cargo, u.nombre
    `);
    if (!empleados.length) return 'No hay empleados registrados.';

    const porCargo = {}, otros = [];
    for (const emp of empleados) {
        if (emp.estado === 'activo') {
            if (!porCargo[emp.cargo]) porCargo[emp.cargo] = [];
            porCargo[emp.cargo].push(emp.nombre);
        } else {
            otros.push(`${emp.nombre} (${emp.estado})`);
        }
    }
    let resp = `👥 Personal activo:\n`;
    for (const [cargo, nombres] of Object.entries(porCargo)) {
        resp += `\n${cargo}:\n`;
        for (const n of nombres) resp += `  • ${n}\n`;
    }
    if (otros.length) resp += `\nEn vacaciones/permiso: ${otros.join(', ')}`;
    return resp.trim();
}

async function handleProveedores() {
    const [proveedores] = await pool.query('SELECT nombre, productos_ofrecidos, activo FROM proveedores ORDER BY nombre');
    if (!proveedores.length) return 'No hay proveedores registrados.';

    const activos   = proveedores.filter(p => p.activo);
    const inactivos = proveedores.filter(p => !p.activo);

    let resp = `🚚 Proveedores activos (${activos.length}):\n`;
    for (const p of activos) {
        resp += `• ${p.nombre}`;
        if (p.productos_ofrecidos) resp += ` — ${p.productos_ofrecidos}`;
        resp += '\n';
    }
    if (inactivos.length) resp += `\nInactivos: ${inactivos.map(p => p.nombre).join(', ')}`;
    return resp.trim();
}

async function handleMesas() {
    try {
        const [mesas] = await pool.query('SELECT numero, capacidad, estado FROM mesas ORDER BY numero');
        if (!mesas.length) return 'No hay mesas registradas.';

        const libres   = mesas.filter(m => /libre|disponib/.test(norm(m.estado)));
        const ocupadas = mesas.filter(m => /ocup/.test(norm(m.estado)));

        let resp = `🪑 Mesas (${mesas.length} total) — ${libres.length} disponibles, ${ocupadas.length} ocupadas:\n\n`;
        for (const m of mesas) {
            const ic = /libre|disponib/.test(norm(m.estado)) ? '🟢' : '🔴';
            resp += `${ic} Mesa ${m.numero} (${m.capacidad} personas) — ${m.estado}\n`;
        }
        return resp.trim();
    } catch (_) {
        return 'No se pudo obtener información de las mesas.';
    }
}

async function handleResumen() {
    const [[ventasHoy]] = await pool.query(
        "SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS total FROM ventas WHERE DATE(fecha)=CURDATE() AND estado='completada'"
    );
    const [[pedidosActivos]] = await pool.query(
        "SELECT COUNT(*) AS n FROM pedidos WHERE estado IN('pendiente','en_preparacion')"
    );
    const [[stockBajo]] = await pool.query(`
        SELECT COUNT(*) AS n FROM materias_primas mp
        LEFT JOIN (
            SELECT materia_prima_id,
                   SUM(CASE WHEN movimiento='entrada' THEN cantidad WHEN movimiento='salida' THEN -cantidad ELSE 0 END) AS stock
            FROM inventario GROUP BY materia_prima_id
        ) inv ON mp.id=inv.materia_prima_id
        WHERE COALESCE(inv.stock,0) <= mp.stock_minimo
    `);
    const [[productos]] = await pool.query("SELECT COUNT(*) AS n FROM productos WHERE activo=1");
    const [[ventasMes]] = await pool.query(
        "SELECT COALESCE(SUM(total),0) AS total FROM ventas WHERE DATE_FORMAT(fecha,'%Y-%m')=DATE_FORMAT(CURDATE(),'%Y-%m') AND estado='completada'"
    );

    let resp = `📊 Resumen del restaurante (hoy):\n\n`;
    resp += `💰 Ventas hoy: ${ventasHoy.n} — ${fmt(ventasHoy.total)}\n`;
    resp += `💰 Ventas este mes: ${fmt(ventasMes.total)}\n`;
    resp += `📋 Pedidos activos: ${pedidosActivos.n}\n`;
    resp += `🍽️ Productos en carta: ${productos.n}\n`;
    resp += `⚠️ Insumos con stock bajo: ${stockBajo.n}\n`;
    resp += `\nPregunta lo que necesites: ventas, pedidos, inventario, productos, personal, mesas, proveedores — y por cualquier fecha.`;
    return resp;
}

async function handleAyuda() {
    return `Puedo ayudarte con dos tipos de preguntas:\n\n` +
        `━━━ 📊 DATOS DEL NEGOCIO ━━━\n` +
        `• Ventas — "¿cuánto vendimos hoy / esta semana / en enero?"\n` +
        `• Mejor mes — "¿cuál fue el mes más vendido?"\n` +
        `• Por día/hora — "¿qué día de la semana vendemos más?"\n` +
        `• Comparar — "compara este mes con el anterior"\n` +
        `• Top productos — "¿cuál es el producto más vendido?"\n` +
        `• Más rentable — "¿qué producto genera más ingresos?"\n` +
        `• Inventario — "¿qué insumos están agotados?"\n` +
        `• Pedidos — "pedidos de esta semana"\n` +
        `• Personal — "¿quiénes trabajan aquí?"\n` +
        `• Mesas — "¿qué mesas están disponibles?"\n\n` +
        `━━━ 📖 USO DEL SISTEMA ━━━\n` +
        `• "¿cómo agrego un producto?"\n` +
        `• "¿cómo funciona el módulo de pedidos?"\n` +
        `• "¿cómo registro una entrada al inventario?"\n` +
        `• "¿cómo genero una factura?"\n` +
        `• "¿cómo cambio mi contraseña?"\n` +
        `• "¿cómo agrego un empleado?"\n` +
        `• "¿cómo uso la vista de cocina?"\n` +
        `• "¿para qué sirve el módulo de auditoría?"\n\n` +
        `Fechas: hoy, ayer, esta semana, este mes, el mes pasado, enero 2025, 2024, todo el historial...`;
}

/* ════════════════════════════════════════════════
   CONTROLADOR PRINCIPAL
════════════════════════════════════════════════ */

module.exports = {
    chat: async (req, res) => {
        if (!req.session?.userId) {
            return res.status(401).json({ error: 'No autenticado' });
        }
        const { pregunta } = req.body;
        if (!pregunta?.trim()) {
            return res.status(400).json({ error: 'Pregunta requerida' });
        }

        try {
            const text      = pregunta.trim();
            const intent    = detectIntent(text);
            const dateRange = extractDateRange(text);

            let respuesta;
            switch (intent) {
                case 'manual':               respuesta = handleManual(text);                    break;
                case 'top_mes':              respuesta = await handleTopMes();                  break;
                case 'resumen_mejor_mes':    respuesta = await handleResumenMejorMes();         break;
                case 'top_dia_semana':       respuesta = await handleTopDiaSemana();            break;
                case 'top_hora':             respuesta = await handleTopHora();                 break;
                case 'comparacion_meses':    respuesta = await handleComparacionMeses();        break;
                case 'promedio_ventas':      respuesta = await handlePromedioVentas(dateRange); break;
                case 'top_rentable':         respuesta = await handleTopRentable(dateRange);    break;
                case 'tendencia_ventas':     respuesta = await handleTendenciaVentas();         break;
                case 'metodos_pago':         respuesta = await handleMetodosPago(dateRange);    break;
                case 'top_producto':         respuesta = await handleTopProducto(dateRange);    break;
                case 'ventas':               respuesta = await handleVentas(dateRange);         break;
                case 'bajo_stock':           respuesta = await handleInventario(text);          break;
                case 'inventario':           respuesta = await handleInventario(text);          break;
                case 'productos':            respuesta = await handleProductos(text);           break;
                case 'pedidos':              respuesta = await handlePedidos(dateRange);        break;
                case 'empleados':            respuesta = await handleEmpleados();               break;
                case 'proveedores':          respuesta = await handleProveedores();             break;
                case 'mesas':                respuesta = await handleMesas();                   break;
                case 'resumen':              respuesta = await handleResumen();                 break;
                case 'ayuda':                respuesta = await handleAyuda();                   break;
                default:                     respuesta = sugerirPregunta(text);
            }

            res.json({ respuesta });
        } catch (e) {
            console.error('[Chatbot] Error:', e.message);
            res.status(500).json({ error: 'Error consultando los datos. Intenta de nuevo.' });
        }
    }
};
