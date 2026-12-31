# Rumbo — Agenda de Time-Blocking y Prioridad Visual

**Demo en vivo:** [https://time-blocking-sigma.vercel.app](https://time-blocking-sigma.vercel.app)

**Rumbo** es una aplicación web de *time-blocking* construida con **Angular** y pensada para organizar el día sin fricción. Combina un buzón rápido de tareas con una línea de tiempo visual diaria y un motor de prioridad inteligente.

## Características principales (MVP)

- **Buzón rápido**: añade tareas y hábitos sin preocuparte por la fecha (categoría, duración estimada, prioridad y nivel de energía).
- **Línea de tiempo visual (08:00 – 20:00)**: arrastra tareas desde el buzón o muévelas entre franjas horarias de 30 minutos con `@angular/cdk/drag-drop`.
- **Motor de prioridad («Organizar mi día»)**: ordena las tareas pendientes del buzón por puntuación (prioridad, energía y duración) y las encaja automáticamente en los huecos libres del calendario.
- **Control de capacidad**: indicador en tiempo real de las horas planificadas y aviso visual en caso de sobrecarga.
- **Persistencia local + datos de ejemplo**: guarda automáticamente en `localStorage` con validación de esquema e incluye un botón **«Cargar ejemplo»** para probar la app al instante.
- **Tema oscuro / claro mate** y diseño *responsive*.

## Stack técnico

- **Angular 21** (Standalone Components + Signals)
- **Angular CDK** (`@angular/cdk/drag-drop`)
- **SCSS** con variables CSS para tematización

## Cómo arrancarlo en local

### Requisitos previos

- [Node.js](https://nodejs.org/) (v20 o superior recomendado)
- npm

### Instalación y ejecución

1. Clona el repositorio:
   ```bash
   git clone https://github.com/antonionieto-ING/time-blocking.git
   cd time-blocking
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Arranca el servidor de desarrollo:
   ```bash
   npm start
   ```

4. Abre tu navegador en `http://localhost:4200`.

### Build de producción

```bash
npx ng build
```

Los archivos compilados se generarán en `dist/rumbo`.

## Roadmap

- **Fase 1 (Actual)**: MVP funcional en local con `localStorage`, Drag & Drop y motor de prioridad determinista.
- **Fase 2**: Autenticación y persistencia en la nube (Supabase / Firebase) + recomendaciones de planificación asistidas por IA.
