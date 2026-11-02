import { lazy, Suspense, startTransition, useState, useEffect } from 'react';
import { cerrarSesion, limpiarSesion, haySesion, me } from './services/api';
import LoginAgente from './components/publico/LoginAgente';

const cargadores = {
  layout: () => import('./components/layout/Layout'),
  personas: () => import('./components/personas/PersonaList'),
  leads: () => import('./components/leads/LeadsWeb'),
  dashboard: () => import('./components/dashboard/PanelGeneral'),
  propiedades: () => import('./components/propiedades/PropiedadList'),
  contratos: () => import('./components/contratos/ContratoList'),
  finanzas: () => import('./components/Finanzas/FinanzasList'),
  auditoria: () => import('./components/auditoria/AuditoriaPanel'),
};
const precargarPanel = () => Object.values(cargadores).forEach(cargar => { cargar().catch(() => {  }); });

const Layout = lazy(cargadores.layout);
const PersonaList = lazy(cargadores.personas);
const LeadsWeb = lazy(cargadores.leads);
const PanelGeneral = lazy(cargadores.dashboard);
const PropiedadList = lazy(cargadores.propiedades);
const ContratoList = lazy(cargadores.contratos);
const FinanzasList = lazy(cargadores.finanzas);
const AuditoriaPanel = lazy(cargadores.auditoria);
import MapaInteractivo from './components/publico/MapaInteractivo';

function App() {
  const hayToken = haySesion() && localStorage.getItem('inmobiliaria_panel') === '1';
  const [appMode, setAppMode] = useState(hayToken ? 'admin' : 'mapa');
  const [usuario, setUsuario] = useState(null);
  const [vista, setVistaActual] = useState('dashboard');
  const setVista = (v) => startTransition(() => setVistaActual(v));
  const [cargandoUsuario, setCargandoUsuario] = useState(hayToken);

  useEffect(() => {
    if (appMode === 'login' || appMode === 'admin') precargarPanel();
  }, [appMode]);

  useEffect(() => {
    const onExpired = () => {
      limpiarSesion();
      localStorage.removeItem('inmobiliaria_panel');
      setUsuario(null);
      setAppMode('login');
    };
    window.addEventListener('auth-expired', onExpired);
    return () => window.removeEventListener('auth-expired', onExpired);
  }, []);

  useEffect(() => {
    if (appMode === 'admin' && !usuario && haySesion()) {
      me()
        .then(({ data }) => {
          const u = data.usuario || data;
          if (u.rol === 'ADMIN' || u.rol === 'AGENTE') {
            setUsuario({ nombre: u.nombre || u.username || '', iniciales: u.iniciales || '', rol: u.rol || '', id: u.id });
          } else {
            localStorage.removeItem('inmobiliaria_panel');
            setAppMode('mapa');
          }
        })
        .catch((err) => {
          console.error('No se pudo cargar la sesión', err?.response?.status || err?.message);
          if (err?.response?.status === 401) limpiarSesion();
          setAppMode('mapa');
        })
        .finally(() => setCargandoUsuario(false));
    }
  }, [appMode, usuario]);

  if (cargandoUsuario) {
    return <div style={{ minHeight: '100vh', background: '#f5f5f5' }} />;
  }

  if (appMode === 'admin' && usuario) {
    return (
      <Suspense fallback={null}>
      <Layout vistaActual={vista} setVista={setVista} usuarioActual={usuario} onLogout={() => {
        cerrarSesion();
        localStorage.removeItem('inmobiliaria_panel');
        setUsuario(null);
        setAppMode('mapa');
      }}>
        <Suspense fallback={null}>
          {vista === 'dashboard' && <PanelGeneral usuario={usuario} setVista={setVista} />}
          {vista === 'leads' && <LeadsWeb onVerClientes={() => setVista('personas')} />}
          {vista === 'personas' && <PersonaList />}
          {vista === 'propiedades' && <PropiedadList />}
          {vista === 'contratos' && <ContratoList />}
          {vista === 'finanzas' && <FinanzasList />}
          {vista === 'auditoria' && usuario.rol === 'ADMIN' && <AuditoriaPanel />}
        </Suspense>
      </Layout>
      </Suspense>
    );
  }

  if (appMode === 'login') {
    return (
      <LoginAgente
        onVolver={() => setAppMode('mapa')}
        onIngreso={(u) => {
          const esStaff = u.rol === 'ADMIN' || u.rol === 'AGENTE';
          if (esStaff) {
            try { localStorage.setItem('inmobiliaria_panel', '1'); } catch { }
            setUsuario({ nombre: u.nombre, iniciales: u.iniciales, rol: u.rol, id: u.id });
            startTransition(() => setAppMode('admin'));
          } else {
            setAppMode('mapa');
          }
        }}
      />
    );
  }

  return (
    <MapaInteractivo
      onGoToAdmin={(yaLogueado) =>
        setAppMode(yaLogueado === true || localStorage.getItem('inmobiliaria_panel') === '1' ? 'admin' : 'login')
      }
    />
  );
}

export default App;
