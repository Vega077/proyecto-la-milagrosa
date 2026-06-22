# La Milagrosa - Sistema de Gestion para Restaurante

Sistema de gestion integral para restaurante de comida rapida ubicado en Ocana, Norte de Santander, Colombia. Incluye gestion de productos, inventario, pedidos, ventas, facturacion, personal, mesas, cocina en tiempo real, estadisticas, auditoria y un asistente virtual con inteligencia artificial.

## Tecnologias

### Backend
- **Node.js** + **Express.js** — servidor y API REST
- **MySQL** (XAMPP/MariaDB) — base de datos relacional
- **Groq API** (LLaMA 3.3) — inteligencia artificial para el chatbot
- express-session — manejo de sesiones de usuario
- bcrypt — encriptacion de contrasenas
- mysql2 — driver de MySQL
- dotenv — variables de entorno
- nodemailer — envio de correos (recuperacion de contrasena)

### Frontend
- HTML5 + CSS3 + JavaScript Vanilla
- Font Awesome — iconografia
- Diseno responsive (desktop, tablet, movil)

## Instalacion

### Requisitos Previos
1. Node.js (v18 o superior)
2. XAMPP con MySQL/MariaDB corriendo en el puerto 3306
3. Navegador web moderno
4. Cuenta gratuita en [Groq](https://console.groq.com) (para el chatbot con IA)

### Pasos de Instalacion

```bash
# 1. Instalar dependencias del backend
cd backend
npm install

# 2. Configurar variables de entorno
#    Copiar .env.example a .env y editar con tus datos
#    (ver seccion "Variables de Entorno" mas abajo)

# 3. Iniciar MySQL en XAMPP y luego inicializar la base de datos
node init-db.js

# 4. Iniciar el servidor
npm run dev     # desarrollo (auto-reload con nodemon)
npm start       # produccion
```

El sistema estara disponible en **http://localhost:3000**

### Credenciales por Defecto
- **Email:** admin@lamilagrosa.com
- **Contrasena:** admin123

## Variables de Entorno (.env)

```env
# Base de datos
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=lamilagrosa

# Servidor
PORT=3000
BASE_URL=http://localhost:3000
SESSION_SECRET=tu_clave_secreta_aqui

# Chatbot con IA (obtener gratis en https://console.groq.com/keys)
GROQ_API_KEY=gsk_tu_clave_aqui

# Correo para recuperacion de contrasena (Gmail)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=tu_correo@gmail.com
EMAIL_PASS=tu_contrasena_de_aplicacion
EMAIL_FROM="La Milagrosa" <tu_correo@gmail.com>
```

## Estructura del Proyecto

```
Proyecto Milagrosa/
├── backend/
│   ├── config/
│   │   └── database.js              # Pool de conexiones MySQL
│   ├── controllers/
│   │   ├── authController.js        # Login, logout, recuperar contrasena
│   │   ├── chatbotController.js     # Asistente virtual con IA (Groq/LLaMA)
│   │   ├── productoController.js    # CRUD de productos del catalogo
│   │   ├── pedidoController.js      # Gestion de pedidos (mesa y domicilio)
│   │   ├── ventaController.js       # Registro y consulta de ventas
│   │   ├── inventarioController.js  # Entradas y salidas de inventario
│   │   ├── materiaPrimaController.js # CRUD de materias primas/insumos
│   │   ├── facturacionController.js # Generacion de facturas
│   │   ├── empleadoController.js    # Gestion de empleados
│   │   ├── usuarioController.js     # CRUD de usuarios del sistema
│   │   ├── mesasController.js       # Estado de mesas del salon
│   │   ├── cocinaController.js      # Vista de cocina en tiempo real
│   │   ├── proveedorController.js   # Directorio de proveedores
│   │   ├── estadisticasController.js # Reportes y graficas
│   │   ├── auditoriaController.js   # Historial de acciones del sistema
│   │   ├── clienteController.js     # Gestion de clientes
│   │   └── dashboardController.js   # Datos del panel principal
│   ├── middlewares/
│   │   ├── auth.js                  # Verificacion de sesion y permisos por rol
│   │   ├── session.js               # Configuracion de express-session
│   │   ├── auditoria.js             # Registro automatico de acciones
│   │   └── validator.js             # Validacion de datos de entrada
│   ├── models/
│   │   ├── Usuario.js               # Modelo: cuentas y roles del sistema
│   │   ├── Producto.js              # Modelo: platos y bebidas del catalogo
│   │   ├── Pedido.js                # Modelo: ordenes de mesa y domicilio
│   │   ├── Venta.js                 # Modelo: transacciones de cobro
│   │   ├── Inventario.js            # Modelo: movimientos de stock
│   │   ├── MateriaPrima.js          # Modelo: ingredientes e insumos
│   │   ├── Factura.js               # Modelo: comprobantes de venta
│   │   ├── Empleado.js              # Modelo: datos laborales del personal
│   │   ├── Proveedor.js             # Modelo: contactos comerciales
│   │   ├── Cliente.js               # Modelo: clientes del restaurante
│   │   ├── LoteEntrada.js           # Modelo: lotes de ingreso de insumos
│   │   ├── Auditoria.js             # Modelo: log de acciones (solo lectura)
│   │   └── ResetToken.js            # Modelo: tokens de recuperacion de contrasena
│   ├── routes/
│   │   ├── auth.js                  # POST /api/auth/login, logout, reset
│   │   ├── chatbot.js               # POST /api/chatbot
│   │   ├── productos.js             # CRUD /api/productos
│   │   ├── pedidos.js               # CRUD /api/pedidos
│   │   ├── ventas.js                # CRUD /api/ventas
│   │   ├── inventario.js            # CRUD /api/inventario
│   │   ├── materiasPrimas.js        # CRUD /api/materias-primas
│   │   ├── facturacion.js           # CRUD /api/facturacion
│   │   ├── empleados.js             # CRUD /api/empleados
│   │   ├── usuarios.js              # CRUD /api/usuarios
│   │   ├── mesas.js                 # CRUD /api/mesas
│   │   ├── cocina.js                # GET  /api/cocina
│   │   ├── proveedores.js           # CRUD /api/proveedores
│   │   ├── clientes.js              # CRUD /api/clientes
│   │   ├── estadisticas.js          # GET  /api/estadisticas
│   │   ├── auditoria.js             # GET  /api/auditoria
│   │   └── dashboard.js             # GET  /api/dashboard/stats
│   ├── utils/
│   │   └── email.js                 # Envio de correos con nodemailer
│   ├── .env                         # Variables de entorno (NO subir a git)
│   ├── .env.example                 # Plantilla de variables de entorno
│   ├── database.sql                 # Script SQL de creacion de tablas
│   ├── migration.sql                # Migraciones y actualizaciones de BD
│   ├── seed.js                      # Datos de ejemplo para desarrollo
│   ├── init-db.js                   # Script para inicializar la BD completa
│   ├── package.json                 # Dependencias y scripts npm
│   └── server.js                    # Punto de entrada del servidor Express
├── frontend/
│   ├── css/
│   │   ├── styles.css               # Estilos globales (landing page)
│   │   ├── login.css                # Estilos de login y recuperacion
│   │   └── dashboard.css            # Estilos del panel administrativo
│   ├── js/
│   │   ├── login.js                 # Logica de login y recuperacion
│   │   └── dashboard.js             # Logica completa del panel (5000+ lineas)
│   ├── img/
│   │   └── Logo_La_Milagrosa.jpg    # Logo del restaurante
│   ├── index.html                   # Landing page publica
│   ├── login.html                   # Pagina de login
│   ├── dashboard.html               # Panel administrativo (SPA)
│   └── reset-password.html          # Pagina de restablecer contrasena
└── README.md
```

## Modulos del Sistema

### Productos
Gestion del catalogo del restaurante. Permite agregar, editar, activar/desactivar platos y bebidas con nombre, precio, categoria, descripcion, stock e imagen.

### Inventario y Materias Primas
Control de stock de ingredientes e insumos. Registra entradas (compras) y salidas (consumo/merma). El stock se calcula automaticamente. Alerta cuando un insumo cae bajo su minimo configurado.

### Pedidos
Creacion y seguimiento de ordenes de mesa y domicilio. Flujo de estados: pendiente → en preparacion → listo → entregado. Los pedidos cancelados requieren motivo. Se pueden agregar observaciones por item.

### Ventas
Registro de transacciones financieras. Soporta metodos de pago: efectivo, tarjeta, transferencia. Vinculacion automatica con pedidos. Historial filtrable por fecha.

### Facturacion
Generacion de comprobantes formales a partir de ventas completadas. Permite enviar facturas por correo electronico e imprimir/descargar en PDF.

### Cocina
Vista en tiempo real para el equipo de preparacion. Muestra pedidos activos como tarjetas con items pendientes. Se actualiza automaticamente sin recargar la pagina.

### Mesas
Control de disponibilidad del salon. Muestra estado de cada mesa (libre/ocupada). Se actualiza automaticamente al crear o completar pedidos.

### Empleados
Gestion del personal: datos laborales, cargo, tipo de contrato, estado (activo, vacaciones, permiso, retirado). Historial de cambios de estado con motivo.

### Usuarios
Administracion de cuentas de acceso al sistema. Roles: administrador, cajero, cocinero, mesero. Cada rol tiene acceso solo a los modulos que le corresponden.

### Proveedores
Directorio de contactos comerciales con nombre, telefono y productos que ofrecen. Se vinculan al registrar entradas de inventario.

### Estadisticas
Reportes y graficas: ventas por periodo, productos mas vendidos, distribucion de pedidos por estado, metodos de pago, comparativas mensuales. Exportable en PDF y CSV.

### Auditoria
Registro automatico e inmutable de todas las acciones realizadas en el sistema. Incluye: quien, que, cuando y desde donde. Filtrable por accion, modulo, usuario y fecha.

### Configuracion
Perfil personal (nombre, foto) y preferencias de accesibilidad: tema oscuro/claro, alto contraste, tamano de texto, espaciado, fuente para dislexia, alineacion de texto y saturacion de color.

### Chatbot con IA (Asistente Virtual "Mila")
Asistente virtual integrado con inteligencia artificial que responde preguntas sobre el negocio usando datos reales de la base de datos.

**Como funciona:**
1. El usuario escribe una pregunta en el chat
2. El backend consulta la BD y recopila ~30 metricas del negocio en paralelo
3. Los datos + la pregunta se envian a Groq (LLaMA 3.3 70B)
4. La IA genera una respuesta natural basada en datos reales

**Que puede hacer:**
- Consultar ventas por cualquier periodo ("cuanto vendimos en enero?")
- Analizar tendencias y comparar meses
- Mostrar productos mas y menos vendidos
- Revisar estado del inventario y alertas de stock
- Informar sobre pedidos activos y su estado
- Dar estadisticas de rendimiento por empleado
- Calcular ticket promedio, tasa de cancelacion, hora pico
- Dar recomendaciones de negocio basadas en datos
- Explicar como usar cada modulo del sistema

**Seguridad del chatbot:**
- No expone contrasenas, emails, telefonos, documentos ni salarios
- Las queries excluyen campos sensibles a nivel de SQL
- El prompt de sistema refuerza la restriccion

**Modelo de fallback:**
Si el modelo principal (LLaMA 3.3 70B) alcanza su limite diario, el sistema intenta automaticamente con modelos alternativos (LLaMA 3.1 8B, Gemma2 9B) que tienen cuotas independientes.

## API Endpoints

### Autenticacion
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| POST | /api/auth/login | Iniciar sesion |
| POST | /api/auth/logout | Cerrar sesion |
| GET | /api/auth/check | Verificar sesion activa |
| POST | /api/auth/forgot-password | Solicitar restablecimiento |
| POST | /api/auth/reset-password | Restablecer contrasena |

### Chatbot
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| POST | /api/chatbot | Enviar pregunta al asistente IA |

**Body:** `{ "pregunta": "texto", "historial": [...] }`
**Response:** `{ "respuesta": "texto generado por IA" }`

### Productos
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | /api/productos | Listar productos |
| GET | /api/productos/:id | Obtener producto |
| GET | /api/productos/low-stock | Productos con bajo stock |
| POST | /api/productos | Crear producto |
| PUT | /api/productos/:id | Actualizar producto |
| DELETE | /api/productos/:id | Eliminar producto |

### Pedidos
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | /api/pedidos | Listar pedidos |
| POST | /api/pedidos | Crear pedido |
| PUT | /api/pedidos/:id | Actualizar pedido |
| PUT | /api/pedidos/:id/estado | Cambiar estado |

### Ventas, Inventario, Facturacion, Empleados, Usuarios, Mesas, Proveedores
Todos siguen el patron CRUD estandar: GET (listar), GET/:id (detalle), POST (crear), PUT/:id (actualizar), DELETE/:id (eliminar).

### Dashboard y Estadisticas
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | /api/dashboard/stats | Resumen para el panel principal |
| GET | /api/estadisticas/* | Reportes y graficas |
| GET | /api/auditoria | Historial de acciones |
| GET | /api/cocina | Pedidos activos para cocina |

## Roles y Permisos

| Modulo | Admin | Cajero | Cocinero | Mesero |
|--------|-------|--------|----------|--------|
| Dashboard | Si | Si | Si | Si |
| Productos | Si | No | No | No |
| Inventario | Si | No | No | No |
| Pedidos | Si | Si | Lectura | Si |
| Ventas | Si | Si | No | No |
| Facturacion | Si | Si | No | No |
| Cocina | Si | No | Si | No |
| Mesas | Si | No | No | Si |
| Empleados | Si | No | No | No |
| Usuarios | Si | No | No | No |
| Proveedores | Si | No | No | No |
| Estadisticas | Si | No | No | No |
| Auditoria | Si | No | No | No |
| Configuracion | Si | Si | Si | Si |
| Chatbot | Si | Si | Si | Si |

## Diseno Visual

Paleta de colores premium:
- **Negro** `#0a0a0a` — fondo principal
- **Dorado** `#d4af37` — acentos y elementos destacados
- **Rojo** `#c41e3a` — alertas y acciones importantes

## Solucion de Problemas

### MySQL no inicia en XAMPP
- Verificar que el puerto 3306 no este ocupado por otro proceso
- Si hay archivos `master-*` corruptos en `C:\xampp\mysql\data\`, eliminarlos
- Reiniciar el servicio de MySQL

### Error de conexion a la base de datos
- Verificar que XAMPP/MySQL este corriendo
- Verificar credenciales en el archivo `.env`
- Ejecutar `node init-db.js` para recrear las tablas

### El chatbot no responde
- Verificar que `GROQ_API_KEY` este configurada en `.env`
- La clave debe empezar con `gsk_`
- Obtener una nueva gratis en https://console.groq.com/keys
- Si dice "temporalmente ocupado", esperar unos minutos (limite de cuota diaria)

## Licencia

Este proyecto es propiedad de La Milagrosa - Ocana, Norte de Santander, Colombia.
