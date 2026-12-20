# VIRALMIND AI

Estudio creativo en español con interfaz adaptable, proyectos locales, guiones, plantillas, ideas, calendario y editor de escenas.

## Ejecutar

Abre `index.html` en el navegador para usar el modo local. Para iniciar el servidor de desarrollo, instala Node.js 20 o posterior y ejecuta desde esta carpeta

```powershell
node server.mjs
```

Abre http://127.0.0.1:3000. No se necesitan paquetes adicionales. La tipografía web es opcional y utiliza una fuente del sistema si no hay conexión.

## Alcance

Sin un proveedor conectado, «Generar mi video con IA» crea un borrador con escenas de ejemplo editables. La reproducción local muestra las escenas y puede leer el texto con la síntesis del navegador. El editor permite cambiar textos, duración, transición e imágenes de la biblioteca. La transición se guarda como dato del proyecto. La exportación local descarga JSON. Los datos se guardan en el almacenamiento del navegador y pueden perderse al borrarlo.

Las ideas, tendencias y guiones son ejemplos basados en reglas. Las tendencias no consultan datos reales. Los planes son informativos. No hay cobros, cuentas autenticadas, administración protegida ni generación de video integrada de forma predeterminada.

## Adaptador de video

El servidor expone `GET /api/status`, `POST /api/jobs` y `GET /api/jobs/:id`. Los trabajos se conservan en memoria durante la sesión del servidor. Para conectar un proveedor, crea un módulo JavaScript que exporte `generateVideo(project, reportStage)` y devuelva una promesa con `{ videoUrl }`, una URL HTTPS del video terminado. El archivo de ejemplo contiene únicamente la interfaz pendiente. Configura la ruta al módulo antes de iniciar el servidor

```powershell
$env:VIRALMIND_PROVIDER = ".\mi-proveedor.mjs"
node server.mjs
```

El objeto project incluye idea, plataforma, duración, estilo, voz, idioma y opciones adicionales. El adaptador puede informar de etapas mediante `reportStage('...')`. La conexión real, sus credenciales y los costes dependen del proveedor elegido.

## Antes de publicar

Esta versión está orientada a ejecución local. Para una plataforma pública quedan pendientes la autenticación y los roles mediante un servicio de identidad, una base de datos y almacenamiento compartidos, trabajos persistentes, administración, control de créditos en servidor, pagos con un proveedor real y revisión de privacidad y derechos de uso. El editor conserva decisiones de montaje, pero aplicar cambios a un video renderizado requiere un servicio de edición y render.

## Publicación continua

El sitio de Netlify se conecta a la rama main de este repositorio. Al publicar un cambio en main, Netlify ejecuta build.mjs y despliega dist. Edita index.html para cambiar la interfaz. El servidor Node es una opción local y no se ejecuta en este despliegue estático.
