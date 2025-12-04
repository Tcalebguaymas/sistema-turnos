document.addEventListener('DOMContentLoaded', () => {
    cargarEmpleados();
    const modal = document.getElementById('modal-reserva');
    window.onclick = (e) => { if (e.target == modal) cerrarModal() };

    document.getElementById('formulario-reserva').addEventListener('submit', async (e) => {
        e.preventDefault();

        const data = {
            nombre_cliente: document.getElementById('nombre').value,
            telefono: document.getElementById('telefono').value,
            email_cliente: document.getElementById('email').value, // <--- EMAIL
            servicio: document.getElementById('servicio').value,
            UsuarioId: document.getElementById('empleado').value || null,
            fecha: document.getElementById('fecha').value,
            hora: document.getElementById('hora').value
        };

        try {
            const res = await fetch('http://localhost:3000/api/turnos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (res.ok) {
                alert(`🎉 Turno reservado. Revisa tu correo: ${data.email_cliente}`);
                cerrarModal();
                e.target.reset();
            } else { alert('Error al reservar'); }
        } catch (error) { alert('Servidor desconectado'); }
    });
});

function toggleDesc(id) {
    const el = document.getElementById(id);
    el.classList.toggle('mostrar');
}
async function cargarEmpleados() {
    try {
        const res = await fetch('http://localhost:3000/api/empleados-lista');
        const emps = await res.json();
        const sel = document.getElementById('empleado');
        emps.forEach(e => {
            const opt = document.createElement('option');
            opt.value = e.id; opt.textContent = e.nombre; sel.appendChild(opt);
        });
    } catch (e) { }
}
function abrirModal(s) {
    document.getElementById('modal-reserva').classList.remove('oculto');
    if (s) document.getElementById('servicio').value = s;
}
function cerrarModal() { document.getElementById('modal-reserva').classList.add('oculto'); }