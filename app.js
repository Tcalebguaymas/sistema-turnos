document.addEventListener('DOMContentLoaded', () => {
    cargarEmpleados();

    // Cerrar modal al tocar fuera
    const modal = document.getElementById('modal-reserva');
    window.onclick = (e) => { if (e.target == modal) cerrarModal() };

    // ENVÍO DE FORMULARIO
    document.getElementById('formulario-reserva').addEventListener('submit', async (e) => {
        e.preventDefault();

        const data = {
            nombre_cliente: document.getElementById('nombre').value,
            telefono: document.getElementById('telefono').value, // <--- Dato clave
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
                alert(`🎉 ¡Listo! Turno reservado.\nTe contactaremos al ${data.telefono} si hay cambios.`);
                cerrarModal();
                e.target.reset();
            } else {
                alert('Hubo un error al reservar.');
            }
        } catch (error) { alert('El servidor está apagado o desconectado.'); }
    });
});

// FUNCIÓN PARA MOSTRAR/OCULTAR DESCRIPCIÓN
function toggleDesc(id) {
    const elemento = document.getElementById(id);
    // Alternar la clase 'mostrar'
    if (elemento.classList.contains('mostrar')) {
        elemento.classList.remove('mostrar');
    } else {
        elemento.classList.add('mostrar');
    }
}

async function cargarEmpleados() {
    try {
        const res = await fetch('http://localhost:3000/api/empleados-lista');
        const empleados = await res.json();
        const select = document.getElementById('empleado');
        empleados.forEach(emp => {
            const opt = document.createElement('option');
            opt.value = emp.id;
            opt.textContent = emp.nombre;
            select.appendChild(opt);
        });
    } catch (e) { console.log('Error cargando empleados'); }
}

function abrirModal(servicio) {
    document.getElementById('modal-reserva').classList.remove('oculto');
    if (servicio) document.getElementById('servicio').value = servicio;
}
function cerrarModal() {
    document.getElementById('modal-reserva').classList.add('oculto');
}