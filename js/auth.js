const URL_API = "https://practicaprogramacionweb.duckdns.org";

//funcion register

function registrarUsuario() {
    let nombre = document.getElementById("regNombre").value;
    let email = document.getElementById("regEmail").value;
    let lat = document.getElementById("regLat").value;
    let lng = document.getElementById("regLng").value;
    let pass = document.getElementById("regPass").value;
    let passConfirm = document.getElementById("regPassConfirm").value;
    let mensaje = document.getElementById("mensajeRegistro");

    // comprobar que ningun campo esté vacío
    if (nombre === "" || email === "" || lat === "" || lng === "" || pass === "" || passConfirm === "") {
        mensaje.innerHTML = "Error: Rellena todos los campos.";
        mensaje.style.color = "red";
        return;
    }

    // comprobar que la contraseña coincida con su confirmación
    if (pass !== passConfirm) {
        mensaje.innerHTML = "Error: las contraseñas no coinciden.";
        mensaje.style.color = "red";
        return;
    }

    // cpara rear el objeto con los nombres que aparecen en swagger, diccionario
    let nuevoUsuario = {
        username: nombre,
        email: email,
        password: pass,
        latitude: parseFloat(lat),
        longitude: parseFloat(lng)
    };

    // enviar a POST /users/register
    fetch(URL_API + "/users/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(nuevoUsuario)
    })
    
    .then(async response => {
        if (response.ok) {
            mensaje.innerHTML = "Usuario registrado con éxito--> Redirigiendo...";
            mensaje.style.color = "green";
            window.location.href = "login.html";
        } else {
            let errorServidor = await response.text();
            mensaje.innerHTML = "Error " + response.status + ": " + errorServidor;
            mensaje.style.color = "red";
        }
    })
    .catch(error => console.error("Error:", error));
}

// funcion login
function iniciarSesion() {
    let email = document.getElementById("loginEmail").value;
    let pass = document.getElementById("loginPass").value;
    let mensaje = document.getElementById("mensajeLogin");

    // comporbar que los campos no estén vacios
    if (email === "" || pass === "") {
        mensaje.innerHTML = "Error; Introduce el email y contraseña.";
        mensaje.style.color = "red";
        return;
    }

    // crear objeto con los datos de acceso
    let datosLogin = {
        email: email,
        password: pass
    };

    // enviar petición a POST /auth/login
    fetch(URL_API + "/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(datosLogin)
    })
    .then(async response => {
        if (response.ok) {
            let data = await response.json();

            // guardar el token de autenticación en localStorage, permite avanzar entre pestañas sin iniciar sesion cada vez
            let tokenRecibido = data.access_token || data.token;
            localStorage.setItem("token", tokenRecibido);

            let idUsuario = (data.user && (data.user._id || data.user.id)) || data.idUser || data._id || data.id;
            if (idUsuario) {
            localStorage.setItem("idUser", String(idUsuario));
            }


            // guardar datos del usuario si vienen en la respuesta o en el token
            if (data.user && data.user.username) {
                localStorage.setItem("username", data.user.username);
            } else if (data.username) {
                localStorage.setItem("username", data.username);
            } else {
                localStorage.setItem("username", email);
            }

            mensaje.innerHTML = "Login correcto--> Entrando...";
            mensaje.style.color = "green";

            // redirigir a coches.html
            window.location.href = "coches.html";
        } else {
            mensaje.innerHTML = "Error: Email o contraseña incorrectos.";
            mensaje.style.color = "red";
        }
    })
    .catch(error => {
        mensaje.innerHTML = "Error de conexión con el servidor.";
        mensaje.style.color = "red";
    });
}


//cerrar sesión commit3
function cerrarSesion() {
    localStorage.clear(); //borra los datos de la memoria de navegacion, necesario para cerrar sesion de forma segura
    window.location.href = "login.html"; //redirige a la pantalla de acceso
}


// rotección de páginas privadas (redirige a login.html si no hay token)
function verificarSesion() {
    let ruta = window.location.pathname;
    let esPaginaPublica = ruta.includes("login.html") || ruta.includes("register.html");
    let token = localStorage.getItem("token");

    if (!esPaginaPublica && (!token || token === "undefined")) {
        window.location.href = "login.html";
    }
}

verificarSesion();