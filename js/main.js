// 1. Mostrar el nombre del usuario en el navbar si está guardado en localStorage
let spanUsuario = document.getElementById("nombreUsuarioNav");
let usuarioGuardado = localStorage.getItem("username");

if (spanUsuario && usuarioGuardado !== null) {
    spanUsuario.innerHTML = usuarioGuardado;
}

// Arrays globales para guardar todos los coches y los IDs de los coches del usuario actual
let listaCoches = [];
let misCochesIds = [];

// Detecta si un coche figura como comprado/vendido según el campo que devuelva el servidor
function esCocheComprado(c) {
    if (
        c.isBought === true || c.bought === true ||
        c.isSold === true || c.sold === true ||
        c.isPurchased === true || c.purchased === true ||
        c.comprado === true || c.vendido === true ||
        c.available === false || c.disponible === false
    ) {
        return true;
    }

    let estadoTexto = String(c.status || c.estado || c.state || "").toLowerCase().trim();
    if (
        estadoTexto === "comprado" ||
        estadoTexto === "vendido" ||
        estadoTexto === "sold" ||
        estadoTexto === "bought" ||
        estadoTexto === "purchased" ||
        estadoTexto === "no disponible"
    ) {
        return true;
    }

    return false;
}

// 2. Función para obtener los coches del API al cargar la página
function cargarCoches() {
    let tbody = document.getElementById("tablaCoches");
    let mensaje = document.getElementById("mensajeSinResultados");
    if (!tbody) return;

    let token = localStorage.getItem("token");

    // Primero consultamos tus propios coches para impedir añadirlos al carrito
    fetch(URL_API + "/cars/my", {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(response => response.ok ? response.json() : [])
    .then(misCoches => {
        misCochesIds = [];
        let listaMios = Array.isArray(misCoches) ? misCoches : (misCoches.cars || misCoches.data || misCoches.items || []);
        for (let i = 0; i < listaMios.length; i++) {
            misCochesIds.push(String(listaMios[i].id || listaMios[i]._id));
        }
    })
    .catch(() => {
        misCochesIds = [];
    })
    .finally(() => {
        // Después pedimos el listado general de coches
        fetch(URL_API + "/cars", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(async response => {
            if (!response.ok) {
                let detalle = await response.text();
                if (mensaje) mensaje.innerHTML = "Error " + response.status + ": " + detalle;
                return null;
            }
            return response.json();
        })
        .then(datos => {
            if (!datos) return;
            let coches = Array.isArray(datos) ? datos : (datos.cars || datos.data || datos.items || []);
            listaCoches = coches;
            cargarCategoriasFiltro();
            pintarTablaCoches(listaCoches);
        })
        .catch(error => {
            if (mensaje) mensaje.innerHTML = "Error de conexión: " + error;
            console.error("Error al cargar los coches:", error);
        });
    });
}

// 3. Función para rellenar automáticamente el desplegable de categorías según los coches del API
function cargarCategoriasFiltro() {
    let selectCategoria = document.getElementById("filtroCategoria");
    if (!selectCategoria) return;

    let categoriasUnicas = [];

    for (let i = 0; i < listaCoches.length; i++) {
        let cat = listaCoches[i].category || listaCoches[i].categoria || "";
        if (cat !== "" && !categoriasUnicas.includes(cat)) {
            categoriasUnicas.push(cat);
        }
    }

    selectCategoria.innerHTML = "<option value=''>Todas las categorías</option>";
    for (let i = 0; i < categoriasUnicas.length; i++) {
        selectCategoria.innerHTML += "<option value='" + categoriasUnicas[i] + "'>" + categoriasUnicas[i] + "</option>";
    }
}

// 4. Función para dibujar en la tabla el array de coches que reciba (todos o filtrados)
function pintarTablaCoches(coches) {
    let tbody = document.getElementById("tablaCoches");
    let mensaje = document.getElementById("mensajeSinResultados");
    if (!tbody) return;

    tbody.innerHTML = "";

    // Si no hay coincidencias tras filtrar, mostramos un aviso
    if (coches.length === 0) {
        if (mensaje) {
            mensaje.innerHTML = "No se encontraron coches que coincidan con la búsqueda.";
        }
        return;
    }

    if (mensaje) {
        mensaje.innerHTML = "";
    }

    for (let i = 0; i < coches.length; i++) {
        let c = coches[i];

        // Leemos las propiedades del coche (compatible con nombres en inglés o español en el API)
        let idCoche = c.id || c._id;
        let modelo = c.name || c.model || c.modelo || "";
        let descripcion = c.description || c.descripcion || "";
        let km = c.km || c.kilometros || 0;
        let precio = c.price || c.precio || 0;
        let categoria = c.category || c.categoria || "";
        let imagen = c.image || c.imagen || "";

        // Comprobamos estado, si el coche es tuyo y si ya está metido en el carrito
        let estaComprado = esCocheComprado(c);
        let textoEstado = estaComprado ? "Comprado" : "Disponible";
        let miId = obtenerIdUsuario();
        let propietario = c.idUser || c.userId || c.user_id || (c.user && (c.user._id || c.user.id)) || "";
        let esPropio = misCochesIds.includes(String(idCoche)) || (miId !== "" && String(propietario) === String(miId));
        let yaEnCarrito = estaEnCarrito(idCoche);

        // Solo se permite añadir coches disponibles, que no sean tuyos y que no estén ya en el carrito
        let botonHtml = "";
        if (estaComprado) {
            botonHtml = "<button class='btn btn-secondary btn-sm' disabled>No disponible</button>";
        } else if (esPropio) {
            botonHtml = "<button class='btn btn-outline-secondary btn-sm' disabled>Tu coche</button>";
        } else if (yaEnCarrito) {
            botonHtml = "<button class='btn btn-secondary btn-sm' disabled>En el carrito</button>";
        } else {
            botonHtml = "<button onclick='anadirAlCarrito(\"" + idCoche + "\")' class='btn btn-success btn-sm'>Añadir al carrito</button>";
        }

        tbody.innerHTML += "<tr>" +
            "<td><img src='" + imagen + "' width='100' alt='coche'></td>" +
            "<td>" + modelo + "</td>" +
            "<td>" + descripcion + "</td>" +
            "<td>" + km + " km</td>" +
            "<td>" + precio + " €</td>" +
            "<td>" + categoria + "</td>" +
            "<td>" + textoEstado + "</td>" +
            "<td>" + botonHtml + "</td>" +
        "</tr>";
    }
}

// 5. Función para aplicar el buscador, los filtros combinados y la ordenación por precio
function aplicarFiltros() {
    let texto = document.getElementById("buscadorTexto").value.toLowerCase();
    let categoriaFiltro = document.getElementById("filtroCategoria").value;
    let precioMax = document.getElementById("filtroPrecioMax").value;
    let estadoFiltro = document.getElementById("filtroEstado").value;

    let cochesFiltrados = [];

    for (let i = 0; i < listaCoches.length; i++) {
        let c = listaCoches[i];

        let modelo = (c.name || c.model || c.modelo || "").toLowerCase();
        let descripcion = (c.description || c.descripcion || "").toLowerCase();
        let categoria = c.category || c.categoria || "";
        let precio = parseFloat(c.price || c.precio || 0);
        let estaComprado = esCocheComprado(c);
        let textoEstado = estaComprado ? "Comprado" : "Disponible";

        let cumple = true;

        if (texto !== "" && !modelo.includes(texto) && !descripcion.includes(texto)) {
            cumple = false;
        }
        if (categoriaFiltro !== "" && categoria !== categoriaFiltro) {
            cumple = false;
        }
        if (precioMax !== "" && precio > parseFloat(precioMax)) {
            cumple = false;
        }
        if (estadoFiltro !== "" && textoEstado !== estadoFiltro) {
            cumple = false;
        }

        if (cumple) {
            cochesFiltrados.push(c);
        }
    }

    // Ordenación por precio con .sort()
    let ordenSelect = document.getElementById("ordenPrecio");
    let orden = ordenSelect ? ordenSelect.value : "";

    if (orden === "asc") {
        cochesFiltrados.sort(function(a, b) {
            return parseFloat(a.price || a.precio || 0) - parseFloat(b.price || b.precio || 0);
        });
    } else if (orden === "desc") {
        cochesFiltrados.sort(function(a, b) {
            return parseFloat(b.price || b.precio || 0) - parseFloat(a.price || a.precio || 0);
        });
    }

    pintarTablaCoches(cochesFiltrados);
}

// 6. Función para vaciar todos los filtros y volver a mostrar la lista completa
function limpiarFiltros() {
    document.getElementById("buscadorTexto").value = "";
    document.getElementById("filtroCategoria").value = "";
    document.getElementById("filtroPrecioMax").value = "";
    document.getElementById("filtroEstado").value = "";

    let ordenSelect = document.getElementById("ordenPrecio");
    if (ordenSelect) ordenSelect.value = "";

    pintarTablaCoches(listaCoches);
}
// Ejecutamos la carga al abrir la página
cargarCoches();





// 7. Función para cargar solo los coches del usuario logueado
// 7. Función para cargar solo los coches del usuario logueado
function cargarMisCoches() {
    let tbody = document.getElementById("tablaMisCoches");
    let mensaje = document.getElementById("mensajeMisCoches");
    if (!tbody) return;

    let token = localStorage.getItem("token");
    let miId = obtenerIdUsuario();

    fetch(URL_API + "/cars/my", {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(async response => {
        if (response.ok) {
            let datos = await response.json();
            let lista = Array.isArray(datos) ? datos : (datos.cars || datos.data || datos.items || []);
            if (Array.isArray(datos) || lista.length > 0) {
                return lista;
            }
        }

        // Si /cars/my no existe o falla, descargamos todos los coches y filtramos por tu idUser
        let respTodos = await fetch(URL_API + "/cars", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });
        if (!respTodos.ok) {
            let detalle = await respTodos.text();
            throw new Error("Error " + respTodos.status + ": " + detalle);
        }
        let todos = await respTodos.json();
        let listaTodos = Array.isArray(todos) ? todos : (todos.cars || todos.data || todos.items || []);

        return listaTodos.filter(c => {
            let propietario = c.idUser || c.userId || c.user_id || (c.user && (c.user._id || c.user.id)) || "";
            return miId !== "" && String(propietario) === String(miId);
        });
    })
    .then(coches => {
        tbody.innerHTML = "";

        if (!coches || coches.length === 0) {
            if (mensaje) {
                if (miId === "") {
                    mensaje.innerHTML = "No se ha detectado tu ID de usuario. Cierra sesión y vuelve a iniciar sesión.";
                    mensaje.style.color = "red";
                } else {
                    mensaje.innerHTML = "Todavía no has publicado ningún coche.";
                    mensaje.style.color = "gray";
                }
            }
            return;
        }

        if (mensaje) mensaje.innerHTML = "";

        for (let i = 0; i < coches.length; i++) {
            let c = coches[i];

            let idCoche = c.id || c._id;
            let modelo = c.name || c.model || c.modelo || "";
            let descripcion = c.description || c.descripcion || "";
            let km = c.km || c.kilometros || 0;
            let precio = c.price || c.precio || 0;
            let categoria = c.category || c.categoria || "";
            let imagen = c.image || c.imagen || "";

            let estaComprado = esCocheComprado(c);
            let textoEstado = estaComprado ? "Comprado" : "Disponible";

            let botonesAccion =
                "<a href='editar.html?id=" + idCoche + "' class='btn btn-warning btn-sm me-1'>Editar</a>" +
                "<button onclick='eliminarCoche(\"" + idCoche + "\")' class='btn btn-danger btn-sm'>Eliminar</button>";

            tbody.innerHTML += "<tr>" +
                "<td><img src='" + imagen + "' width='100' alt='coche'></td>" +
                "<td>" + modelo + "</td>" +
                "<td>" + descripcion + "</td>" +
                "<td>" + km + " km</td>" +
                "<td>" + precio + " €</td>" +
                "<td>" + categoria + "</td>" +
                "<td>" + textoEstado + "</td>" +
                "<td>" + botonesAccion + "</td>" +
            "</tr>";
        }
    })
    .catch(error => {
        if (mensaje) {
            mensaje.innerHTML = "Error al cargar mis coches: " + error.message;
            mensaje.style.color = "red";
        }
        console.error("Error al cargar mis coches:", error);
    });
}

// 8. Función para eliminar un coche del servidor mediante DELETE /cars/{id}
function eliminarCoche(id) {
    let confirmar = confirm("¿Seguro que quieres eliminar este coche?");
    if (!confirmar) return;

    let token = localStorage.getItem("token");

    fetch(URL_API + "/cars/" + id, {
        method: "DELETE",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(response => {
        if (response.ok) {
            // Volvemos a cargar la tabla para que desaparezca la fila eliminada
            cargarMisCoches();
        } else {
            alert("No se pudo eliminar el coche en el servidor.");
        }
    })
    .catch(error => console.error("Error al eliminar el coche:", error));
}

// Ejecutamos la carga si estamos en mis_coches.html
cargarMisCoches();



// Extrae el id del usuario desde localStorage o desde el token JWT
function obtenerIdUsuario() {
    let idGuardado = localStorage.getItem("idUser");
    if (idGuardado && idGuardado !== "undefined" && idGuardado !== "null") {
        return String(idGuardado);
    }

    let token = localStorage.getItem("token");
    if (!token || !token.includes(".")) return "";

    try {
        let base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        let payload = JSON.parse(atob(base64));
        return String(payload.sub || payload.idUser || payload.userId || payload.user_id || payload.id || payload._id || "");
    } catch (error) {
        return "";
    }
}


// 9. Función para publicar un coche nuevo mediante POST /cars
function agregarCoche() {
    let modelo = document.getElementById("addModelo").value;
    let descripcion = document.getElementById("addDescripcion").value;
    let km = document.getElementById("addKm").value;
    let precio = document.getElementById("addPrecio").value;
    let categoria = document.getElementById("addCategoria").value;
    let imagen = document.getElementById("addImagen").value;
    let mensaje = document.getElementById("mensajeAgregar");

    // Comprobamos que ningún campo esté vacío
    if (modelo === "" || descripcion === "" || km === "" || precio === "" || categoria === "" || imagen === "") {
        mensaje.innerHTML = "Error: Rellena todos los campos.";
        mensaje.style.color = "red";
        return;
    }

    let token = localStorage.getItem("token");

    let nuevoCoche = {
        name: modelo,
        description: descripcion,
        km: parseInt(km),
        price: parseFloat(precio),
        category: categoria,
        image: imagen,
        idUser: obtenerIdUsuario()

    };

    fetch(URL_API + "/cars", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token
        },
        body: JSON.stringify(nuevoCoche)
    })
    .then(async response => {
        if (response.ok) {
            mensaje.innerHTML = "Coche publicado con éxito. Redirigiendo...";
            mensaje.style.color = "green";
            window.location.href = "mis_coches.html";
        } else {
            let detalle = await response.text();
            mensaje.innerHTML = "Error " + response.status + ": " + detalle;
            mensaje.style.color = "red";
        }
    })
    .catch(error => {
        mensaje.innerHTML = "Error de conexión con el servidor.";
        mensaje.style.color = "red";
        console.error("Error al agregar coche:", error);
    });
}

// 10. Función para leer el ?id=... de la URL y rellenar el formulario de editar.html
function cargarDatosEdicion() {
    let inputModelo = document.getElementById("editModelo");
    if (!inputModelo) return;

    let parametros = new URLSearchParams(window.location.search);
    let id = parametros.get("id");
    let mensaje = document.getElementById("mensajeEditar");

    if (!id) {
        mensaje.innerHTML = "Error: No se ha indicado ningún coche para editar.";
        mensaje.style.color = "red";
        return;
    }

    let token = localStorage.getItem("token");

    fetch(URL_API + "/cars/" + id, {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(response => response.json())
    .then(c => {
        // Rellenamos los campos del formulario con los datos actuales del servidor
        document.getElementById("editModelo").value = c.name || c.model || c.modelo || "";
        document.getElementById("editDescripcion").value = c.description || c.descripcion || "";
        document.getElementById("editKm").value = c.km || c.kilometros || 0;
        document.getElementById("editPrecio").value = c.price || c.precio || 0;
        document.getElementById("editCategoria").value = c.category || c.categoria || "";
        document.getElementById("editImagen").value = c.image || c.imagen || "";
    })
    .catch(error => {
        mensaje.innerHTML = "Error al cargar los datos del coche.";
        mensaje.style.color = "red";
        console.error("Error al cargar edición:", error);
    });
}

// 11. Función para enviar los datos actualizados mediante PUT /cars/{id}
function guardarEdicion() {
    let parametros = new URLSearchParams(window.location.search);
    let id = parametros.get("id");

    let modelo = document.getElementById("editModelo").value;
    let descripcion = document.getElementById("editDescripcion").value;
    let km = document.getElementById("editKm").value;
    let precio = document.getElementById("editPrecio").value;
    let categoria = document.getElementById("editCategoria").value;
    let imagen = document.getElementById("editImagen").value;
    let mensaje = document.getElementById("mensajeEditar");

    if (modelo === "" || descripcion === "" || km === "" || precio === "" || categoria === "" || imagen === "") {
        mensaje.innerHTML = "Error: Rellena todos los campos.";
        mensaje.style.color = "red";
        return;
    }

    let token = localStorage.getItem("token");

    let cocheActualizado = {
        name: modelo,
        description: descripcion,
        km: parseInt(km),
        price: parseFloat(precio),
        category: categoria,
        image: imagen,
        idUser: obtenerIdUsuario()
    };

    fetch(URL_API + "/cars/" + id, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token
        },
        body: JSON.stringify(cocheActualizado)
    })
    .then(async response => {
        if (response.ok) {
            mensaje.innerHTML = "Cambios guardados con éxito. Redirigiendo...";
            mensaje.style.color = "green";
            window.location.href = "mis_coches.html";
        } else {
            let detalle = await response.text();
            mensaje.innerHTML = "Error " + response.status + ": " + detalle;
            mensaje.style.color = "red";
        }
    })
    .catch(error => {
        mensaje.innerHTML = "Error de conexión con el servidor.";
        mensaje.style.color = "red";
        console.error("Error al editar coche:", error);
    });
}

// Ejecutamos la carga de datos si estamos en editar.html
cargarDatosEdicion();



// 12. Función auxiliar para leer el array del carrito desde localStorage
function obtenerCarrito() {
    let datos = localStorage.getItem("carrito");
    if (datos !== null) {
        return JSON.parse(datos);
    }
    return [];
}

// 13. Comprueba si un coche ya está guardado en el carrito
function estaEnCarrito(id) {
    let carrito = obtenerCarrito();
    for (let i = 0; i < carrito.length; i++) {
        let idGuardado = carrito[i].id || carrito[i]._id;
        if (String(idGuardado) === String(id)) {
            return true;
        }
    }
    return false;
}

// 14. Añade un coche al carrito en localStorage y deshabilita su botón en la tabla
function anadirAlCarrito(id) {
    if (estaEnCarrito(id)) return;

    let cocheEncontrado = null;
    for (let i = 0; i < listaCoches.length; i++) {
        let idLista = listaCoches[i].id || listaCoches[i]._id;
        if (String(idLista) === String(id)) {
            cocheEncontrado = listaCoches[i];
            break;
        }
    }

    if (cocheEncontrado !== null) {
        let carrito = obtenerCarrito();
        carrito.push(cocheEncontrado);
        localStorage.setItem("carrito", JSON.stringify(carrito));

        // Repintamos respetando los filtros activos para que el botón pase a "En el carrito" (disabled)
        aplicarFiltros();
    }
}

// 15. Pinta los coches seleccionados en carrito.html y calcula el precio total
function cargarCarrito() {
    let tbody = document.getElementById("tablaCarrito");
    let spanTotal = document.getElementById("totalCarrito");
    if (!tbody) return;

    let carrito = obtenerCarrito();
    tbody.innerHTML = "";

    if (carrito.length === 0) {
        tbody.innerHTML = "<tr><td colspan='7' class='text-muted py-4'>No hay coches en el carrito.</td></tr>";
        if (spanTotal) spanTotal.innerHTML = "0";
        return;
    }

    let total = 0;

    for (let i = 0; i < carrito.length; i++) {
        let c = carrito[i];

        let idCoche = c.id || c._id;
        let modelo = c.model || c.modelo || "";
        let descripcion = c.description || c.descripcion || "";
        let km = c.km || c.kilometros || 0;
        let precio = parseFloat(c.price || c.precio || 0);
        let categoria = c.category || c.categoria || "";
        let imagen = c.image || c.imagen || "";

        total += precio;

        tbody.innerHTML += "<tr>" +
            "<td><img src='" + imagen + "' width='100' alt='coche'></td>" +
            "<td>" + modelo + "</td>" +
            "<td>" + descripcion + "</td>" +
            "<td>" + km + " km</td>" +
            "<td>" + precio + " €</td>" +
            "<td>" + categoria + "</td>" +
            "<td><button onclick='eliminarDelCarrito(\"" + idCoche + "\")' class='btn btn-danger btn-sm'>Quitar</button></td>" +
        "</tr>";
    }

    if (spanTotal) {
        spanTotal.innerHTML = total;
    }
}

// 16. Quita un coche concreto del carrito y actualiza localStorage y el DOM
function eliminarDelCarrito(id) {
    let carrito = obtenerCarrito();
    let nuevoCarrito = [];

    for (let i = 0; i < carrito.length; i++) {
        let idGuardado = carrito[i].id || carrito[i]._id;
        if (String(idGuardado) !== String(id)) {
            nuevoCarrito.push(carrito[i]);
        }
    }

    localStorage.setItem("carrito", JSON.stringify(nuevoCarrito));
    cargarCarrito();
}

// 17. Vacía por completo el carrito en localStorage
function limpiarCarrito() {
    localStorage.removeItem("carrito");
    let mensaje = document.getElementById("mensajeCarrito");
    if (mensaje) {
        mensaje.innerHTML = "<div class='alert alert-info'>Se ha vaciado el carrito.</div>";
    }
    cargarCarrito();
}

// 18. Compra todos los coches del carrito llamando a PUT /cars/buy/{id}
async function comprarCarrito() {
    let carrito = obtenerCarrito();
    let mensaje = document.getElementById("mensajeCarrito");

    if (carrito.length === 0) {
        if (mensaje) {
            mensaje.innerHTML = "<div class='alert alert-warning'>El carrito está vacío. Añade algún coche antes de comprar.</div>";
        }
        return;
    }

    let token = localStorage.getItem("token");
    let errores = 0;
    let detalleError = "";

    for (let i = 0; i < carrito.length; i++) {
        let idCoche = carrito[i].id || carrito[i]._id;

        try {
            let response = await fetch(URL_API + "/cars/buy/" + idCoche, {
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + token
                }
            });

            if (!response.ok) {
                errores++;
                detalleError = await response.text();
            }
        } catch (error) {
            errores++;
            console.error("Error al comprar coche " + idCoche + ":", error);
        }
    }

    if (errores === 0) {
        localStorage.removeItem("carrito");
        cargarCarrito();
        if (mensaje) {
            mensaje.innerHTML = "<div class='alert alert-success'>¡Compra realizada con éxito! Los coches seleccionados ya figuran como comprados.</div>";
        }
    } else {
        if (mensaje) {
            mensaje.innerHTML = "<div class='alert alert-danger'>No se pudieron comprar todos los coches (" + detalleError + ").</div>";
        }
    }
}

// Ejecutamos la carga del carrito si estamos en carrito.html
cargarCarrito();



// 19. Gráfico de proporción de coches vendidos vs. disponibles con Chart.js
function cargarGraficoEstadisticas() {
    let canvas = document.getElementById("graficoCoches");
    let mensaje = document.getElementById("mensajeGrafico");
    if (!canvas) return;

    let token = localStorage.getItem("token");

    fetch(URL_API + "/cars", {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(async response => {
        if (!response.ok) {
            let detalle = await response.text();
            if (mensaje) {
                mensaje.innerHTML = "Error al cargar los coches (" + response.status + "): " + detalle;
                mensaje.style.color = "red";
            }
            return null;
        }
        return response.json();
    })
    .then(datos => {
        if (!datos) return;

        let coches = Array.isArray(datos) ? datos : (datos.cars || datos.data || datos.items || []);
        let vendidos = 0;
        let disponibles = 0;

        for (let i = 0; i < coches.length; i++) {
            let c = coches[i];
            let estaComprado = esCocheComprado(c);
            if (estaComprado) {
                vendidos++;
            } else {
                disponibles++;
            }
        }

        if (mensaje) {
            mensaje.innerHTML = "Vendidos: " + vendidos + " | Disponibles: " + disponibles;
            mensaje.style.color = "black";
        }

        new Chart(canvas, {
            type: "doughnut",
            data: {
                labels: ["Vendidos", "Disponibles"],
                datasets: [{
                    label: "Cantidad de coches",
                    data: [vendidos, disponibles],
                    backgroundColor: ["#6b152a", "#ee9999"]
                }]
            },
            options: {
                plugins: {
                    title: {
                        display: true,
                        text: "Proporción de coches vendidos y no vendidos"
                    }
                }
            }
        });
    })
    .catch(error => {
        if (mensaje) {
            mensaje.innerHTML = "Error de conexión al cargar el gráfico.";
            mensaje.style.color = "red";
        }
        console.error("Error al cargar gráfico:", error);
    });
}

// 20. Mapa interactivo con OpenLayers usando el endpoint GET /users/locations
function cargarMapaUsuarios() {
    let contenedorMapa = document.getElementById("mapaUsuarios");
    let mensaje = document.getElementById("mensajeMapa");
    if (!contenedorMapa) return;

    let token = localStorage.getItem("token");

    fetch(URL_API + "/users/locations", {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(async response => {
        if (!response.ok) {
            let detalle = await response.text();
            if (mensaje) {
                mensaje.innerHTML = "Error al cargar ubicaciones (" + response.status + "): " + detalle;
                mensaje.style.color = "red";
            }
            return null;
        }
        return response.json();
    })
    .then(datos => {
        if (!datos) return;

        let ubicaciones = Array.isArray(datos) ? datos : (datos.locations || datos.users || datos.data || []);
        let marcadores = [];

        for (let i = 0; i < ubicaciones.length; i++) {
            let u = ubicaciones[i];

            // Compatible con nombres latitude/longitude o lat/lng/lon
            let lat = parseFloat(u.latitude ?? u.lat ?? u.latitud);
            let lon = parseFloat(u.longitude ?? u.lng ?? u.lon ?? u.longitud);

            // Solo añadimos el marcador si ambas coordenadas son números válidos
            if (!isNaN(lat) && !isNaN(lon)) {
                // OpenLayers requiere el orden [longitud, latitud]
                let marcador = new ol.Feature({
                    geometry: new ol.geom.Point(ol.proj.fromLonLat([lon, lat]))
                });
                marcadores.push(marcador);
            }
        }

        // Capa vectorial con estilo visible para los marcadores de los usuarios
        let capaMarcadores = new ol.layer.Vector({
            source: new ol.source.Vector({
                features: marcadores
            }),
            style: new ol.style.Style({
                image: new ol.style.Circle({
                    radius: 7,
                    fill: new ol.style.Fill({ color: "#7a1b32" }),
                    stroke: new ol.style.Stroke({ color: "#ffffff", width: 2 })
                })
            })
        });

        // Inicializamos el mapa centrado en España con fondo OpenStreetMap
        new ol.Map({
            target: "mapaUsuarios",
            layers: [
                new ol.layer.Tile({
                    source: new ol.source.OSM()
                }),
                capaMarcadores
            ],
            view: new ol.View({
                center: ol.proj.fromLonLat([-3.7038, 40.4168]),
                zoom: 6
            })
        });

        if (mensaje) {
            mensaje.innerHTML = "Usuarios ubicados en el mapa: " + marcadores.length;
            mensaje.style.color = "black";
        }
    })
    .catch(error => {
        if (mensaje) {
            mensaje.innerHTML = "Error de conexión al cargar el mapa de usuarios.";
            mensaje.style.color = "red";
        }
        console.error("Error al cargar mapa:", error);
    });
}

// Ejecutamos gráfico y mapa si estamos en estadisticas.html
cargarGraficoEstadisticas();
cargarMapaUsuarios();