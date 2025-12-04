document.addEventListener('DOMContentLoaded', () => {
    cargarEmpleados();

    // ELEMENTOS DEL DOM
    const modal = document.getElementById('modal-reserva');
    const btnCerrar = document.getElementById('btn-cerrar');
    const selectServicio = document.getElementById('servicio');

    // 1. CONFIGURAR BOTONES "RESERVAR"
    const botonesReservar = document.querySelectorAll('.btn-reservar');
    botonesReservar.forEach(boton => {
        boton.addEventListener('click', () => {
            // Obtenemos qué servicio tocó
            const servicio = boton.getAttribute('data-servicio');
            if (servicio) selectServicio.value = servicio;

            // ABRIMOS EL MODAL (Agregando clase activo)
            modal.classList.add('activo');
        });
    });

    // 2. CONFIGURAR BOTÓN "CANCELAR / CERRAR"
    if (btnCerrar) {
        btnCerrar.addEventListener('click', () => {
            modal.classList.remove('activo');
        });
    }

    // 3. CERRAR AL TOCAR EL FONDO OSCURO
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('activo');
        }
    });

    // 4. BOTONES INFO (i)
    const btnInfo1 = document.getElementById('info-1');
    const btnInfo2 = document.getElementById('info-2');
    const btnInfo3 = document.getElementById('info-3');

    if (btnInfo1) btnInfo1.addEventListener('click', () => toggleDesc('desc-1'));
    if (btnInfo2) btnInfo2.addEventListener('click', () => toggleDesc('desc-2'));
    if (btnInfo3) btnInfo3.addEventListener('click', () => toggleDesc('desc-3'));


    // 5. ENVIAR FORMULARIO
    const form = document.getElementById('formulario-reserva');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const data = {
                nombre_cliente: document.getElementById('nombre').value,
                telefono: document.getElementById('telefono').value,
                email_cliente: document.getElementById('email').value,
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
                    alert(`🎉 ¡Turno reservado!\nTe enviamos un email a ${data.email_cliente}`);
                    modal.classList.remove('activo'); // Cerramos modal
                    form.reset(); // Limpiamos campos
                } else {
                    alert('Hubo un error al reservar.');
                }
            } catch (error) {
                alert('El servidor parece estar apagado.');
            }
        });
    }
});

// FUNCIONES EXTRA
function toggleDesc(id) {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('mostrar');
}

async function cargarEmpleados() {
    try {
        const res = await fetch('http://localhost:3000/api/empleados-lista');
        const empleados = await res.json();
        const select = document.getElementById('empleado');

        if (select) {
            select.innerHTML = '<option value="">Cualquiera disponible</option>';
            empleados.forEach(emp => {
                const opt = document.createElement('option');
                opt.value = emp.id; opt.textContent = emp.nombre;
                select.appendChild(opt);
            });
        }
    } catch (e) {
        console.log('Servidor offline o error al cargar empleados');
    }
}