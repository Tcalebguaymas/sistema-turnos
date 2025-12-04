const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer'); // Librería de emails

const app = express();
const port = 3000;
const SECRET_KEY = 'mi_secreto_super_seguro';

app.use(express.json());
app.use(cors());

// CONEXIÓN A BASE DE DATOS
const sequelize = new Sequelize('salon_de_unas', 'root', '', {
    host: 'localhost',
    dialect: 'mysql'
});

// --- CONFIGURACIÓN DE CORREO (GMAIL) ---
// Aquí ya están puestos tus datos
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'tobiasguaymas022@gmail.com', // Tu correo
        pass: 'Xfry plnc vohz qtah'         // Tu Contraseña de Aplicación
    }
});

// --- MODELOS ---
const Usuario = sequelize.define('Usuario', {
    nombre: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    rol: { type: DataTypes.ENUM('admin', 'supervisor', 'empleado'), defaultValue: 'empleado' }
});

const Turno = sequelize.define('Turno', {
    nombre_cliente: { type: DataTypes.STRING, allowNull: false },
    telefono: { type: DataTypes.STRING, allowNull: false },
    email_cliente: { type: DataTypes.STRING, allowNull: false },
    servicio: { type: DataTypes.STRING, allowNull: false },
    fecha: { type: DataTypes.STRING, allowNull: false },
    hora: { type: DataTypes.STRING, allowNull: false },
    estado: { type: DataTypes.STRING, defaultValue: 'pendiente' }
});

Usuario.hasMany(Turno);
Turno.belongsTo(Usuario);

// --- RUTAS ---

// Login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const usuario = await Usuario.findOne({ where: { email } });
        if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
        const validPassword = await bcrypt.compare(password, usuario.password);
        if (!validPassword) return res.status(401).json({ error: 'Contraseña incorrecta' });
        const token = jwt.sign({ id: usuario.id, rol: usuario.rol, nombre: usuario.nombre }, SECRET_KEY);
        res.json({ token, rol: usuario.rol, nombre: usuario.nombre, id: usuario.id });
    } catch (error) { res.status(500).json({ error: 'Error de servidor' }); }
});

// Crear Admin
app.get('/api/crear-admin', async (req, res) => {
    try {
        const passwordHash = await bcrypt.hash('admin123', 10);
        await Usuario.create({ nombre: 'Admin Principal', email: 'admin@salon.com', password: passwordHash, rol: 'admin' });
        res.json({ message: 'Admin creado' });
    } catch (e) { res.json({ message: 'El admin ya existe' }); }
});

// Lista Empleados
app.get('/api/empleados-lista', async (req, res) => {
    const empleados = await Usuario.findAll({ where: { rol: 'empleado' }, attributes: ['id', 'nombre'] });
    res.json(empleados);
});

// CREAR TURNO + ENVIAR EMAIL
app.post('/api/turnos', async (req, res) => {
    try {
        const { nombre_cliente, telefono, email_cliente, servicio, fecha, hora, UsuarioId } = req.body;
        const empleadoAsignado = UsuarioId ? UsuarioId : null;

        // 1. Guardar turno
        const turno = await Turno.create({
            nombre_cliente, telefono, email_cliente, servicio, fecha, hora, UsuarioId: empleadoAsignado
        });

        // 2. Enviar Email
        const mailOptions = {
            from: 'Salón de Uñas <tobiasguaymas022@gmail.com>',
            to: email_cliente,
            subject: '💅 Turno Confirmado',
            html: `
                <div style="font-family: Arial, sans-serif; color: #333;">
                    <h2>¡Hola ${nombre_cliente}!</h2>
                    <p>Gracias por reservar con nosotros. Aquí tienes los detalles de tu turno:</p>
                    <ul>
                        <li><strong>Servicio:</strong> ${servicio}</li>
                        <li><strong>Fecha:</strong> ${fecha}</li>
                        <li><strong>Hora:</strong> ${hora}</li>
                    </ul>
                    <p>Si necesitas cancelar, avísanos por WhatsApp.</p>
                </div>
            `
        };

        transporter.sendMail(mailOptions, (err, info) => {
            if (err) console.log('Error enviando email:', err);
            else console.log('Email enviado correctamente: ' + info.response);
        });

        res.json({ message: 'Turno creado', turno });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al crear turno' });
    }
});

// Ver Turnos
app.get('/api/turnos', async (req, res) => {
    const { usuarioId, rol } = req.query;
    let whereClause = {};
    if (rol === 'empleado' && usuarioId) whereClause = { UsuarioId: usuarioId };

    const turnos = await Turno.findAll({
        where: whereClause,
        include: { model: Usuario, attributes: ['nombre'] }
    });
    res.json(turnos);
});

// HISTORIAL POR TELÉFONO
app.get('/api/historial/:telefono', async (req, res) => {
    try {
        const historial = await Turno.findAll({
            where: { telefono: req.params.telefono },
            order: [['createdAt', 'DESC']],
            include: { model: Usuario, attributes: ['nombre'] }
        });
        res.json(historial);
    } catch (error) { res.status(500).json({ error: 'Error historial' }); }
});

// Modificaciones y Usuarios
app.put('/api/turnos/:id', async (req, res) => {
    await Turno.update({ UsuarioId: req.body.usuarioId }, { where: { id: req.params.id } });
    res.json({ message: 'Actualizado' });
});

app.delete('/api/turnos/:id', async (req, res) => {
    await Turno.destroy({ where: { id: req.params.id } });
    res.json({ message: 'Eliminado' });
});

app.post('/api/usuarios', async (req, res) => {
    try {
        const hash = await bcrypt.hash(req.body.password, 10);
        await Usuario.create({ ...req.body, password: hash });
        res.json({ message: 'Usuario creado' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// INICIO
sequelize.sync({ force: false }).then(() => {
    console.log('Base de datos lista');
    app.listen(port, () => console.log(`Servidor en http://localhost:${port}`));
});