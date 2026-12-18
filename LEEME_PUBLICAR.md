# Asistente de postulación · XVIII Convocatoria ECG (piloto 1)

Página estática (HTML + JavaScript). No usa servidor ni guarda datos: el perfil (Word) y los Anexos 1 y 2 (Excel) se generan en el computador de cada postulante.

## Publicar en GitHub Pages
1. Cree un repositorio en GitHub (por ejemplo `postulacion-ecg18`) y suba TODO el contenido de esta carpeta (`index.html`, `css/`, `js/`, `lib/`).
2. En el repositorio: Settings → Pages → Source: "Deploy from a branch" → Branch `main` / carpeta `/ (root)` → Save.
3. En 1–2 minutos la página queda en `https://<usuario>.github.io/postulacion-ecg18/`. Ese es el enlace para los postulantes.

## Conectar la recepción (Microsoft Forms → su OneDrive)
1. Cree en Forms (con su cuenta @ucacue.edu.ec) un formulario con los datos del proyecto (título, categoría, facultad) y preguntas de "Cargar archivo", **un archivo por pregunta**. El docente descomprime el ZIP que descarga del asistente y sube cada archivo por separado:
   - Obligatorias: Perfil (Word), Anexo 1 (Excel), Anexo 2 (Excel), Producción científica del ERP (PDF), Anexo 3 (PDF) y Anexo 4 (PDF).
   - Opcionales (no marque "obligatoria", porque no aplican a todos): Registro Senescyt, respaldo de red nacional, respaldo de red internacional, cotizaciones de equipos, evidencia del ranking (categoría B), aval CEISH y documentación complementaria.
   - En la categoría C no hay pregunta aparte de carta de intención: el Anexo 3 (carta del representante legal) cumple esa función.
2. Los archivos cargados se guardan en la OneDrive de quien crea el formulario.
3. Copie el enlace del formulario en `js/config.js` (`FORMULARIO_URL`) y vuelva a subir ese archivo.

## Códigos y documentos que carga el docente
- El código (ECG-01, ECG-02…) lo asigna la Dirección al recibir cada postulación, en orden de llegada, y consta en la portada del perfil: abra `direccion.html` (en la misma página publicada, o desde su computador), cargue los perfiles recibidos y descargue los perfiles numerados. Use el archivo «Registro de postulaciones ECG.xlsx»: al escribir el título de una postulación en una fila, el código se genera solo y la columna «¿Completa?» verifica los documentos recibidos.
- Los Anexos 3 y 4, la producción científica del ERP y los demás documentos de respaldo (Senescyt, redes, cotizaciones, ranking, aval CEISH) no los genera la página: el docente los carga en el formulario de recepción. La última pantalla del asistente le lista exactamente cuáles necesita según lo que declaró.

## Antes de enviar el enlace
Haga una postulación de prueba completa y revise los xlsx descargados.
