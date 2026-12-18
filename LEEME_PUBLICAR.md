# Asistente de postulación · XVIII Convocatoria ECG (piloto 1)

Página estática (HTML + JavaScript). No usa servidor ni guarda datos: el perfil (Word) y los Anexos 1 y 2 (Excel) se generan en el computador de cada postulante.

## Publicar en GitHub Pages
1. Cree un repositorio en GitHub (por ejemplo `postulacion-ecg18`) y suba TODO el contenido de esta carpeta (`index.html`, `css/`, `js/`, `lib/`).
2. En el repositorio: Settings → Pages → Source: "Deploy from a branch" → Branch `main` / carpeta `/ (root)` → Save.
3. En 1–2 minutos la página queda en `https://<usuario>.github.io/postulacion-ecg18/`. Ese es el enlace para los postulantes.

## Conectar la recepción (Microsoft Forms → su OneDrive)
1. Cree en Forms un formulario con: datos del proyecto (título, director, correo, categoría) y preguntas de "Cargar archivo" para: Perfil (Word), Anexo 1, Anexo 2 (el ZIP descargado ya trae esos tres archivos), Anexo 3, Anexo 4, carta de intención (cat. C), aval CEISH (si aplica).
2. Los archivos cargados se guardan en la OneDrive de quien crea el formulario.
3. Copie el enlace del formulario en `js/config.js` (`FORMULARIO_URL`) y vuelva a subir ese archivo.

## Códigos y documentos que carga el docente
- El código (ECG-01, ECG-02…) lo asigna la Dirección al recibir cada postulación, en orden de llegada, y consta en la portada del perfil: abra `direccion.html` (en la misma página publicada, o desde su computador), cargue los perfiles recibidos y descargue los perfiles numerados. Use el archivo «Registro de postulaciones ECG.xlsx»: al escribir el título de una postulación en una fila, el código se genera solo y la columna «¿Completa?» verifica los documentos recibidos.
- Los Anexos 3 y 4 (y el aval CEISH y la carta de intención, si corresponden) no los genera la página: el docente los carga en el formulario de recepción.

## Antes de enviar el enlace
Haga una postulación de prueba completa y revise los xlsx descargados.
