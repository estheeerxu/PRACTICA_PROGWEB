// 1. Mostrar el nombre del usuario en el navbar si está guardado en localStorage
let spanUsuario = document.getElementById("nombreUsuarioNav");
let usuarioGuardado = localStorage.getItem("username");

if (spanUsuario && usuarioGuardado !== null) {
    spanUsuario.innerHTML = usuarioGuardado;
}

// Array global para guardar todos los coches descargados y poder filtrarlos sin repetir fetch
let listaCoches = [];

// 2. Función para obtener los coches del API al cargar la página
function cargarCoches() {
    let tbody = document.getElementById("tablaCoches");
    if (!tbody) return;

    let token = localStorage.getItem("token");

    fetch(URL_API + "/cars", {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(response => response.json())
    .then(coches => {
        listaCoches = coches;
        cargarCategoriasFiltro();
        pintarTablaCoches(listaCoches);
    })
    .catch(error => console.error("Error al cargar los coches:", error));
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
        let modelo = c.model || c.modelo || "";
        let descripcion = c.description || c.descripcion || "";
        let km = c.km || c.kilometros || 0;
        let precio = c.price || c.precio || 0;
        let categoria = c.category || c.categoria || "";
        let imagen = c.image || c.imagen || "";

        // Comprobamos si está comprado o disponible
        let estaComprado = (c.isBought === true || c.bought === true || c.status === "Comprado" || c.estado === "Comprado");
        let textoEstado = estaComprado ? "Comprado" : "Disponible";

        // Si aún no está comprado, mostramos el botón Añadir al carrito
        let botonHtml = "";
        if (!estaComprado) {
            botonHtml = "<button class='btn btn-success btn-sm'>Añadir al carrito</button>";
        } else {
            botonHtml = "<button class='btn btn-secondary btn-sm' disabled>No disponible</button>";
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

// 5. Función para aplicar el buscador y los filtros combinados
function aplicarFiltros() {
    let texto = document.getElementById("buscadorTexto").value.toLowerCase();
    let categoriaFiltro = document.getElementById("filtroCategoria").value;
    let precioMax = document.getElementById("filtroPrecioMax").value;
    let estadoFiltro = document.getElementById("filtroEstado").value;

    let cochesFiltrados = [];

    for (let i = 0; i < listaCoches.length; i++) {
        let c = listaCoches[i];

        let modelo = (c.model || c.modelo || "").toLowerCase();
        let descripcion = (c.description || c.descripcion || "").toLowerCase();
        let categoria = c.category || c.categoria || "";
        let precio = parseFloat(c.price || c.precio || 0);
        let estaComprado = (c.isBought === true || c.bought === true || c.status === "Comprado" || c.estado === "Comprado");
        let textoEstado = estaComprado ? "Comprado" : "Disponible";

        let cumple = true;

        // Filtro por texto (modelo o descripción)
        if (texto !== "" && !modelo.includes(texto) && !descripcion.includes(texto)) {
            cumple = false;
        }

        // Filtro por categoría
        if (categoriaFiltro !== "" && categoria !== categoriaFiltro) {
            cumple = false;
        }

        // Filtro por precio máximo
        if (precioMax !== "" && precio > parseFloat(precioMax)) {
            cumple = false;
        }

        // Filtro por estado (Disponible / Comprado)
        if (estadoFiltro !== "" && textoEstado !== estadoFiltro) {
            cumple = false;
        }

        if (cumple) {
            cochesFiltrados.push(c);
        }
    }

    pintarTablaCoches(cochesFiltrados);
}

// 6. Función para vaciar todos los filtros y volver a mostrar la lista completa
function limpiarFiltros() {
    document.getElementById("buscadorTexto").value = "";
    document.getElementById("filtroCategoria").value = "";
    document.getElementById("filtroPrecioMax").value = "";
    document.getElementById("filtroEstado").value = "";
    pintarTablaCoches(listaCoches);
}

// Ejecutamos la carga al abrir la página
cargarCoches();



// =========================================================
// ENTREGA 2 - COMMIT 2: MIS COCHES Y ELIMINACIÓN (DELETE)
// =========================================================

// 7. Función para cargar solo los coches del usuario logueado
function cargarMisCoches() {
    let tbody = document.getElementById("tablaMisCoches");
    let mensaje = document.getElementById("mensajeMisCoches");
    if (!tbody) return;

    let token = localStorage.getItem("token");

    // IMPORTANTE: Comprueba en Swagger si la ruta es "/cars/my", "/cars/mine" o "/users/me/cars"
    fetch(URL_API + "/cars/my", {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(response => response.json())
    .then(coches => {
        tbody.innerHTML = "";

        if (!coches || coches.length === 0) {
            if (mensaje) {
                mensaje.innerHTML = "Todavía no has publicado ningún coche.";
                mensaje.style.color = "gray";
            }
            return;
        }

        if (mensaje) mensaje.innerHTML = "";

        for (let i = 0; i < coches.length; i++) {
            let c = coches[i];

            let idCoche = c.id || c._id;
            let modelo = c.model || c.modelo || "";
            let descripcion = c.description || c.descripcion || "";
            let km = c.km || c.kilometros || 0;
            let precio = c.price || c.precio || 0;
            let categoria = c.category || c.categoria || "";
            let imagen = c.image || c.imagen || "";

            let estaComprado = (c.isBought === true || c.bought === true || c.status === "Comprado" || c.estado === "Comprado");
            let textoEstado = estaComprado ? "Comprado" : "Disponible";

            // Botón Editar (pasa el id en la URL hacia editar.html) y botón Eliminar (llama a DELETE)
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
    .catch(error => console.error("Error al cargar mis coches:", error));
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


// =========================================================
// ENTREGA 2 - COMMIT 3: AGREGAR (POST) Y EDITAR (GET / PUT)
// =========================================================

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

    // Objeto JSON con los datos del coche (comprueba en Swagger si algún nombre cambia)
    let nuevoCoche = {
        model: modelo,
        description: descripcion,
        km: parseInt(km),
        price: parseFloat(precio),
        category: categoria,
        image: imagen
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
        document.getElementById("editModelo").value = c.model || c.modelo || "";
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
        model: modelo,
        description: descripcion,
        km: parseInt(km),
        price: parseFloat(precio),
        category: categoria,
        image: imagen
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