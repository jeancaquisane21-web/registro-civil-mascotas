const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 4000; 
app.use(express.static(path.join(__dirname, 'public')));
// Middleware para procesar JSON en el cuerpo (Body) de los POST
app.use(express.json());

const pathMascotas = path.join(__dirname, 'mascotas.json');

// Helper asíncrono para leer el archivo JSON
async function leerMascotas() {
    try {
        const data = await fs.readFile(pathMascotas, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        // Si el archivo no existe o está vacío, retornamos un arreglo inicial vacío
        return [];
    }
}

// Helper asíncrono para escribir en el archivo JSON
async function guardarMascotas(data) {
    await fs.writeFile(pathMascotas, JSON.stringify(data, null, 2), 'utf-8');
}

// ==========================================
// ENDPOINT ÚNICO: /mascotas
// ==========================================
app.route('/mascotas')

    // ------------------------------------------
    // MÉTODOS GET (Sin parámetros, por Nombre o por RUT)
    // ------------------------------------------
    .get(async (req, res) => {
        const { nombre, rut } = req.query; // Captura parámetros de la URL (?nombre=... o ?rut=...)

        try {
            const registro = await leerMascotas();

            // 1. GET con parámetro 'nombre'
            if (nombre) {
                const mascota = registro.find(m => m.nombre_mascota.toLowerCase() === nombre.toLowerCase());
                if (!mascota) {
                    return res.status(404).json({ error: `No existe ninguna mascota registrada con el nombre '${nombre}'.` });
                }
                return res.json(mascota);
            }

            // 2. GET con parámetro 'rut'
            if (rut) {
                const mascotasDelDueno = registro.filter(m => m.rut_dueno.replace(/\s+/g, '') === rut.replace(/\s+/g, ''));
                return res.json(mascotasDelDueno);
            }

            // 3. GET sin parámetros: Retornar todo
            return res.json(registro);

        } catch (error) {
            return res.status(500).json({ error: "Error al leer el Registro Civil de Mascotas." });
        }
    })

    // ------------------------------------------
    // MÉTODO POST: Insertar una mascota al archivo
    // ------------------------------------------
    .post(async (req, res) => {
        const { nombre_mascota, rut_dueno } = req.body;

        if (!nombre_mascota || !rut_dueno) {
            return res.status(400).json({ error: "Faltan datos obligatorios en el JSON (nombre_mascota y rut_dueno)." });
        }

        try {
            const registro = await leerMascotas();

            // Creamos el nuevo espécimen a registrar
            const nuevaMascota = {
                nombre_mascota,
                rut_dueno
            };

            registro.push(nuevaMascota);
            await guardarMascotas(registro);

            return res.status(201).json({ mensaje: "Mascota inscrita con éxito.", mascota: nuevaMascota });
        } catch (error) {
            return res.status(500).json({ error: "Error al guardar el registro." });
        }
    })

    // ------------------------------------------
    // MÉTODOS DELETE (Por Nombre o por RUT)
    // ------------------------------------------
    .delete(async (req, res) => {
        const { nombre, rut } = req.query;

        if (!nombre && !rut) {
            return res.status(400).json({ error: "Debe especificar el parámetro 'nombre' o 'rut' para proceder a la eliminación." });
        }

        try {
            let registro = await leerMascotas();
            const totalInicial = registro.length;

            // 1. DELETE con parámetro 'nombre' (Elimina la primera que coincida o todas las que tengan ese nombre)
            if (nombre) {
                registro = registro.filter(m => m.nombre_mascota.toLowerCase() !== nombre.toLowerCase());
            } 
            // 2. DELETE con parámetro 'rut' (Elimina todas las mascotas de ese dueño)
            else if (rut) {
                registro = registro.filter(m => m.rut_dueno.replace(/\s+/g, '') !== rut.replace(/\s+/g, ''));
            }

            // Si el tamaño del arreglo sigue igual, no se encontró nada para borrar
            if (registro.length === totalInicial) {
                return res.status(404).json({ error: "No se encontraron registros que coincidan con el criterio de eliminación." });
            }

            await guardarMascotas(registro);
            return res.json({ mensaje: "Eliminación ejecutada con éxito en el Registro Civil." });

        } catch (error) {
            return res.status(500).json({ error: "Error al procesar la baja del registro." });
        }
    })

    // Control de Métodos No Permitidos (405)
    .all((req, res) => {
        res.status(405).json({ error: `Método ${req.method} no habilitado en el Ministerio.` });
    });


app.listen(PORT, () => {
    console.log(`🇨🇱 Ministerio de las Mascotas operando en: http://localhost:${PORT}`);
});