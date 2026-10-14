// Librerías de terceros que antes se cargaban desde internet (unpkg, cdnjs y Google Fonts).
// Ahora viajan dentro de la aplicación: el mapa, los íconos y la tipografía funcionan aunque
// el CDN esté caído o no haya conexión a esos servicios.
//
// El orden importa: Leaflet tiene que cargarse antes que el plugin de agrupación de pines,
// y se deja en window.L porque los mapas del sistema lo leen de ahí.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

import '@fortawesome/fontawesome-free/css/all.min.css';

import '@fontsource/inter/latin-300.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-800.css';

if (typeof window !== 'undefined') window.L = window.L || L;

export default L;
