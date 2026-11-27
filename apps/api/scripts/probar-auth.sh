#!/usr/bin/env bash
# Prueba de humo de los flujos de autenticacion, roles y CRUD contra la API local.
#
# Requiere la API corriendo (pnpm dev) y el seed cargado (pnpm db:seed).
# Uso: bash apps/api/scripts/probar-auth.sh
#      API_URL=http://localhost:3002/api/v1 bash apps/api/scripts/probar-auth.sh
set -u

API="${API_URL:-http://localhost:3001/api/v1}"
# Carpeta propia por corrida: dos ejecuciones a la vez sobre el mismo tarro de
# cookies se pisan entre si y el resultado deja de significar algo.
DIR="$(mktemp -d)"
trap 'rm -rf "$DIR"' EXIT
ADMIN="$DIR/cookies-admin.txt"
ASPIRANTE="$DIR/cookies-aspirante.txt"

fallos=0

codigo() { # metodo url [cookiejar] [body]
  local metodo="$1" url="$2" jar="${3:-}" body="${4:-}"
  local args=(-s -o "$DIR/salida.json" -w '%{http_code}' -X "$metodo" "$url")
  [ -n "$jar" ] && args+=(-b "$jar" -c "$jar")
  # El cuerpo va por archivo y no en la linea de comandos: en Git Bash sobre
  # Windows, lo que se le pasa como argumento a curl.exe se reescribe a la
  # pagina de codigos del sistema, y una tilde llega rota. Con --data-binary
  # viajan los bytes tal cual, que es lo unico que vale para UTF-8.
  if [ -n "$body" ]; then
    printf '%s' "$body" > "$DIR/cuerpo.json"
    args+=(-H 'Content-Type: application/json; charset=utf-8' --data-binary "@$DIR/cuerpo.json")
  fi
  curl "${args[@]}"
}

revisar() { # descripcion esperado obtenido
  if [ "$2" = "$3" ]; then
    printf '  ok    %-55s %s\n' "$1" "$3"
  else
    printf '  FALLA %-55s esperado %s, obtenido %s\n' "$1" "$2" "$3"
    cat "$DIR/salida.json" 2>/dev/null | head -c 300; echo
    fallos=$((fallos + 1))
  fi
}

# Lee una propiedad de la ultima respuesta. El JSON entra por stdin para no
# depender de como traduce Windows las rutas de MSYS.
leer() {
  node -e "
    let s='';
    process.stdin.on('data', (c) => (s += c)).on('end', () => {
      const d = JSON.parse(s);
      const valor = '$1'.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), d);
      console.log(valor ?? '');
    });
  " < "$DIR/salida.json" 2>/dev/null
}

echo "== Acceso publico =="
revisar "GET /health" 200 "$(codigo GET "$API/health")"
revisar "GET /novedades sin sesion" 200 "$(codigo GET "$API/novedades")"
revisar "GET /usuarios sin sesion" 401 "$(codigo GET "$API/usuarios")"
revisar "GET /novedades/admin sin sesion" 401 "$(codigo GET "$API/novedades/admin")"

# Los filtros de los listados publicos tienen que estar declarados en un DTO:
# con forbidNonWhitelisted activo, un parametro suelto termina en 400.
revisar "filtro destacados de graduados" 200 "$(codigo GET "$API/graduados?destacados=true")"
revisar "filtro tipo de trayectorias" 200   "$(codigo GET "$API/trayectorias?tipo=RUTA_CERTIFICABLE")"

echo "== Ingreso =="
revisar "ingreso con clave incorrecta" 401 \
  "$(codigo POST "$API/auth/ingreso" "" '{"email":"admin@icesi.edu.co","password":"claveIncorrecta"}')"
revisar "ingreso de administrador" 200 \
  "$(codigo POST "$API/auth/ingreso" "$ADMIN" '{"email":"admin@icesi.edu.co","password":"AdminDesarrollo2026"}')"
revisar "GET /auth/yo con sesion" 200 "$(codigo GET "$API/auth/yo" "$ADMIN")"
revisar "rol del administrador" "ADMIN" "$(leer rol)"
revisar "cookie de acceso httpOnly" "1" "$(grep -c HttpOnly "$ADMIN" >/dev/null && echo 1 || echo 0)"

echo "== CRUD de contenido =="
MARCA="$(date +%s)"
revisar "crear novedad" 201 \
  "$(codigo POST "$API/novedades" "$ADMIN" "{\"titulo\":\"Prueba de la fase 4 $MARCA\",\"resumen\":\"Contenido placeholder para verificar el CRUD.\"}")"
ID="$(leer id)"
SLUG="$(leer slug)"
revisar "la novedad nace en borrador" 200 "$(codigo GET "$API/novedades/admin/$ID" "$ADMIN")"
revisar "estado inicial" "BORRADOR" "$(leer estado)"
revisar "slug derivado del titulo" "prueba-de-la-fase-4-$MARCA" "$SLUG"

revisar "borrador invisible en el sitio publico" 404 \
  "$(codigo GET "$API/novedades/$SLUG")"
revisar "publicar la novedad" 200 \
  "$(codigo PATCH "$API/novedades/$ID/estado" "$ADMIN" '{"estado":"PUBLICADO"}')"
revisar "ya es visible en el sitio publico" 200 \
  "$(codigo GET "$API/novedades/$SLUG")"
revisar "editar la novedad" 200 \
  "$(codigo PATCH "$API/novedades/$ID" "$ADMIN" '{"resumen":"Resumen corregido desde la prueba."}')"
revisar "archivar la novedad" 200 \
  "$(codigo PATCH "$API/novedades/$ID/estado" "$ADMIN" '{"estado":"ARCHIVADO"}')"
revisar "archivada deja de verse" 404 "$(codigo GET "$API/novedades/$SLUG")"

echo "== Validacion =="
revisar "titulo demasiado corto" 400 \
  "$(codigo POST "$API/novedades" "$ADMIN" '{"titulo":"x","resumen":"corto"}')"
revisar "campo desconocido rechazado" 400 \
  "$(codigo POST "$API/novedades" "$ADMIN" '{"titulo":"Titulo valido","resumen":"Resumen suficientemente largo","otroCampo":1}')"

echo "== Roles =="
CORREO="aspirante+$(date +%s)@correo.com"
revisar "registro de aspirante" 201 \
  "$(codigo POST "$API/auth/registro" "$ASPIRANTE" "{\"email\":\"$CORREO\",\"password\":\"ClaveDePrueba2026\",\"nombre\":\"Ana\",\"autorizaDatos\":true}")"
revisar "rol asignado al registrarse" "ASPIRANTE" "$(leer rol)"
revisar "aspirante no entra a /usuarios" 403 "$(codigo GET "$API/usuarios" "$ASPIRANTE")"
revisar "aspirante no crea novedades" 403 \
  "$(codigo POST "$API/novedades" "$ASPIRANTE" '{"titulo":"Intento no autorizado","resumen":"No deberia poder crearse nunca."}')"
revisar "registro sin autorizar datos" 400 \
  "$(codigo POST "$API/auth/registro" "" '{"email":"otro@correo.com","password":"ClaveDePrueba2026","nombre":"Luis","autorizaDatos":false}')"
revisar "correo repetido" 409 \
  "$(codigo POST "$API/auth/registro" "" "{\"email\":\"$CORREO\",\"password\":\"ClaveDePrueba2026\",\"nombre\":\"Ana\",\"autorizaDatos\":true}")"

echo "== Inscripciones =="
EVENTO="open-house-ingenieria-de-sistemas"
CORREO_INS="aspirante.inscripcion+$MARCA@correo.com"
RESPUESTAS="{\"nombre\":\"Ana\",\"apellido\":\"Prueba\",\"email\":\"$CORREO_INS\",\"telefono\":\"3001234567\",\"ciudad\":\"Cali\",\"colegio\":\"Colegio de prueba\",\"anioGrado\":2026,\"interes\":\"Inteligencia artificial\",\"autorizaDatos\":true}"

revisar "GET /inscripciones/formulario publico" 200 "$(codigo GET "$API/inscripciones/formulario")"
revisar "listado de admisiones sin sesion" 401 "$(codigo GET "$API/inscripciones/admin")"
revisar "listado de admisiones como aspirante" 403 "$(codigo GET "$API/inscripciones/admin" "$ASPIRANTE")"
revisar "listado de admisiones como admin" 200 "$(codigo GET "$API/inscripciones/admin" "$ADMIN")"
revisar "resumen por estado como admin" 200 "$(codigo GET "$API/inscripciones/admin/resumen" "$ADMIN")"

# El POST de inscripciones admite tres por minuto: estas son exactamente tres.
revisar "inscripcion sin autorizar datos" 400   "$(codigo POST "$API/inscripciones" "" "{\"respuestas\":$RESPUESTAS,\"autorizaDatos\":false}")"
revisar "inscripcion completa" 201   "$(codigo POST "$API/inscripciones" "" "{\"respuestas\":$RESPUESTAS,\"autorizaDatos\":true,\"canal\":\"prueba-de-humo\"}")"
revisar "inscripcion repetida en la convocatoria" 409   "$(codigo POST "$API/inscripciones" "" "{\"respuestas\":$RESPUESTAS,\"autorizaDatos\":true}")"
revisar "inscripciones propias con sesion" 200 "$(codigo GET "$API/inscripciones/mias" "$ASPIRANTE")"

echo "== Registro a eventos =="
revisar "mis registros sin sesion" 401 "$(codigo GET "$API/eventos/mis-registros")"
revisar "mis registros con sesion" 200 "$(codigo GET "$API/eventos/mis-registros" "$ASPIRANTE")"
revisar "invitado sin autorizar datos" 400   "$(codigo POST "$API/eventos/$EVENTO/registros" "" "{\"nombre\":\"Invitado\",\"email\":\"invitado+$MARCA@correo.com\"}")"
revisar "invitado con autorizacion" 201   "$(codigo POST "$API/eventos/$EVENTO/registros" "" "{\"nombre\":\"Invitado\",\"email\":\"invitado+$MARCA@correo.com\",\"autorizaDatos\":true}")"
revisar "invitado repetido en el evento" 409   "$(codigo POST "$API/eventos/$EVENTO/registros" "" "{\"nombre\":\"Invitado\",\"email\":\"invitado+$MARCA@correo.com\",\"autorizaDatos\":true}")"
revisar "registro con sesion de aspirante" 201   "$(codigo POST "$API/eventos/$EVENTO/registros" "$ASPIRANTE" '{}')"

echo "== Cuestionario del panel =="
# El esquema repite el del seed: publicar una version nueva deja vigente el mismo
# cuestionario, asi que el script se puede correr dos veces seguidas.
ESQUEMA="{\"pasos\":[{\"id\":\"datos-personales\",\"titulo\":\"Tus datos\",\"campos\":[{\"id\":\"nombre\",\"etiqueta\":\"Nombres\",\"tipo\":\"texto\",\"obligatorio\":true},{\"id\":\"apellido\",\"etiqueta\":\"Apellidos\",\"tipo\":\"texto\",\"obligatorio\":true},{\"id\":\"email\",\"etiqueta\":\"Correo electrónico\",\"tipo\":\"email\",\"obligatorio\":true},{\"id\":\"telefono\",\"etiqueta\":\"Teléfono\",\"tipo\":\"telefono\",\"obligatorio\":true},{\"id\":\"ciudad\",\"etiqueta\":\"Ciudad\",\"tipo\":\"texto\",\"obligatorio\":true}]},{\"id\":\"formacion\",\"titulo\":\"Tu formación\",\"campos\":[{\"id\":\"colegio\",\"etiqueta\":\"Colegio\",\"tipo\":\"texto\",\"obligatorio\":true},{\"id\":\"anioGrado\",\"etiqueta\":\"Año de grado\",\"tipo\":\"numero\",\"obligatorio\":true},{\"id\":\"interes\",\"etiqueta\":\"Qué te interesa del programa\",\"tipo\":\"seleccion\",\"obligatorio\":true,\"opciones\":[\"Desarrollo de software\",\"Inteligencia artificial\",\"Ciencia de datos\",\"Ciberseguridad\",\"Todavía no lo sé\"]}]},{\"id\":\"autorizacion\",\"titulo\":\"Autorización\",\"campos\":[{\"id\":\"autorizaDatos\",\"etiqueta\":\"Autorizo el tratamiento de mis datos personales conforme a la política de la Universidad Icesi (Ley 1581 de 2012).\",\"tipo\":\"casilla\",\"obligatorio\":true}]}]}"

revisar "formulario para editar sin sesion" 401 "$(codigo GET "$API/inscripciones/admin/formulario")"
revisar "formulario para editar como aspirante" 403 "$(codigo GET "$API/inscripciones/admin/formulario" "$ASPIRANTE")"
revisar "formulario para editar como admin" 200 "$(codigo GET "$API/inscripciones/admin/formulario" "$ADMIN")"
revisar "publicar cuestionario sin sesion" 401   "$(codigo POST "$API/inscripciones/formulario" "" "{\"titulo\":\"Intento\",\"esquema\":$ESQUEMA}")"
revisar "publicar cuestionario como aspirante" 403   "$(codigo POST "$API/inscripciones/formulario" "$ASPIRANTE" "{\"titulo\":\"Intento\",\"esquema\":$ESQUEMA}")"
revisar "publicar esquema sin pasos" 400   "$(codigo POST "$API/inscripciones/formulario" "$ADMIN" '{"titulo":"Cuestionario de inscripcion","esquema":{"pasos":[]}}')"
revisar "publicar seleccion sin opciones" 400   "$(codigo POST "$API/inscripciones/formulario" "$ADMIN" '{"titulo":"Cuestionario de inscripcion","esquema":{"pasos":[{"id":"p1","titulo":"Paso","campos":[{"id":"c1","etiqueta":"Elige","tipo":"seleccion"}]}]}}')"
revisar "publicar ids repetidos" 400   "$(codigo POST "$API/inscripciones/formulario" "$ADMIN" '{"titulo":"Cuestionario de inscripcion","esquema":{"pasos":[{"id":"p1","titulo":"Paso","campos":[{"id":"c1","etiqueta":"Uno","tipo":"texto"},{"id":"c1","etiqueta":"Otro","tipo":"texto"}]}]}}')"
revisar "publicar cuestionario como admin" 201   "$(codigo POST "$API/inscripciones/formulario" "$ADMIN" "{\"titulo\":\"Cuestionario de inscripcion\",\"descripcion\":\"Publicado por la prueba de humo.\",\"esquema\":$ESQUEMA}")"
revisar "el formulario publico sigue sirviendo" 200 "$(codigo GET "$API/inscripciones/formulario")"

echo "== Portal del estudiante =="
# Los dos endpoints que agrega la fase 8: el detalle de novedades con sesion
# (que es lo que deja ver las internas) y la edicion del propio perfil.
codigo GET "$API/novedades" > /dev/null
SLUG="$(leer datos.0.slug)"

revisar "detalle con sesion sin sesion" 401 "$(codigo GET "$API/novedades/mias/$SLUG")"
revisar "detalle con sesion de aspirante" 200 "$(codigo GET "$API/novedades/mias/$SLUG" "$ASPIRANTE")"
revisar "detalle con sesion que no existe" 404   "$(codigo GET "$API/novedades/mias/esta-novedad-no-existe" "$ASPIRANTE")"
revisar "listado con internas sin sesion" 401 "$(codigo GET "$API/novedades/mias")"
revisar "listado con internas con sesion" 200 "$(codigo GET "$API/novedades/mias" "$ASPIRANTE")"

revisar "editar mi perfil sin sesion" 401   "$(codigo PATCH "$API/auth/yo" "" '{"nombre":"Nadie"}')"
revisar "editar mi perfil con nombre corto" 400   "$(codigo PATCH "$API/auth/yo" "$ASPIRANTE" '{"nombre":"A"}')"
revisar "editar mi perfil sin tocar el rol" 200   "$(codigo PATCH "$API/auth/yo" "$ASPIRANTE" '{"nombre":"Ana Maria","apellido":"Prueba"}')"
revisar "el nombre quedo guardado" "Ana Maria" "$(leer nombre)"
revisar "el rol sigue siendo el mismo" "ASPIRANTE" "$(leer rol)"
# El rol no es un campo editable del perfil: con forbidNonWhitelisted, mandarlo
# no lo cambia a escondidas, lo rechaza.
revisar "el rol no viaja en el perfil" 400   "$(codigo PATCH "$API/auth/yo" "$ASPIRANTE" '{"nombre":"Ana Maria","rol":"ADMIN"}')"

echo "== Biblioteca de medios =="
# La firma de subida es lo unico que la fase 9 agrega a la API. Sin claves de
# Cloudinary responde "habilitada: false", que no es un error: es un despliegue
# que trabaja registrando archivos ya alojados. Por eso se comprueba el permiso
# (401 sin sesion) y no un codigo de error.
revisar "permiso de subida sin sesion" 401   "$(codigo GET "$API/medios/subida")"
revisar "permiso de subida como aspirante" 403   "$(codigo GET "$API/medios/subida" "$ASPIRANTE")"
revisar "permiso de subida como admin" 200   "$(codigo GET "$API/medios/subida" "$ADMIN")"

# Un archivo necesita descripcion: el modelo no acepta imagenes sin texto
# alternativo y el DTO lo exige antes de llegar a la base.
revisar "registrar sin texto alternativo" 400   "$(codigo POST "$API/medios" "$ADMIN" '{"url":"https://example.com/foto.jpg","tipo":"IMAGEN"}')"
revisar "registrar con url invalida" 400   "$(codigo POST "$API/medios" "$ADMIN" '{"url":"no-es-una-url","tipo":"IMAGEN","alt":"Una foto de prueba"}')"
revisar "registrar un archivo alojado" 201   "$(codigo POST "$API/medios" "$ADMIN" '{"url":"https://example.com/prueba-de-humo.jpg","tipo":"IMAGEN","alt":"Archivo de la prueba de humo","ancho":800,"alto":600}')"
MEDIO_ID="$(leer id)"
revisar "borrar el archivo que nadie usa" 204   "$(codigo DELETE "$API/medios/$MEDIO_ID" "$ADMIN")"

# Un archivo en uso no se borra: dejaria una galeria o una portada apuntando al
# vacio. El primero del listado es una foto real, que esta en una galeria.
codigo GET "$API/medios" "$ADMIN" > /dev/null
EN_USO="$(leer datos.0.id)"
revisar "borrar un archivo en uso" 400   "$(codigo DELETE "$API/medios/$EN_USO" "$ADMIN")"

echo "== Avisos de registro =="
# Los correos a los que se avisa viven en configuracion, que es publica: el pie
# de pagina la pide sin sesion. La clave `notificaciones` es la excepcion y esto
# comprueba justamente eso, que no se escapa por ninguna de las dos rutas
# abiertas. Aqui no se escribe nada: un valor de prueba quedaria recibiendo
# avisos de verdad en la base de quien corra el script.
codigo GET "$API/configuracion" > /dev/null
revisar "el listado publico no trae notificaciones" "" "$(leer notificaciones)"
revisar "la clave privada no existe para el publico" 404   "$(codigo GET "$API/configuracion/notificaciones")"
revisar "una clave publica si se lee" 200 "$(codigo GET "$API/configuracion/contacto")"
revisar "ajustes privados sin sesion" 401 "$(codigo GET "$API/configuracion/privados")"
revisar "ajustes privados como aspirante" 403   "$(codigo GET "$API/configuracion/privados" "$ASPIRANTE")"
revisar "ajustes privados como admin" 200   "$(codigo GET "$API/configuracion/privados" "$ADMIN")"
revisar "escribir notificaciones como aspirante" 403   "$(codigo PUT "$API/configuracion/notificaciones" "$ASPIRANTE" '{"valor":{"registrosEventos":["intruso@correo.com"]}}')"

echo "== Limite de peticiones =="
for _ in 1 2 3 4 5 6; do
  ULTIMO="$(codigo POST "$API/auth/ingreso" "" '{"email":"nadie@correo.com","password":"loQueSea2026"}')"
done
revisar "sexto intento de ingreso seguido" 429 "$ULTIMO"

echo "== Sesion =="
revisar "refrescar sesion" 200 "$(codigo POST "$API/auth/refrescar" "$ADMIN")"
revisar "cerrar sesion" 200 "$(codigo POST "$API/auth/salir" "$ADMIN")"
revisar "sesion cerrada no accede" 401 "$(codigo GET "$API/auth/yo" "$ADMIN")"
revisar "recuperacion no revela si existe" 200 \
  "$(codigo POST "$API/auth/recuperar" "" '{"email":"nadie@correo.com"}')"

echo
if [ "$fallos" -eq 0 ]; then
  echo "Todas las comprobaciones pasaron."
else
  echo "$fallos comprobacion(es) fallaron."
fi
exit "$fallos"
