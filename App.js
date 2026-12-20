import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, TextInput, Image, Linking, Platform, StatusBar, Modal, Vibration } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const SUPABASE_URL = 'https://' + 'pripxtsriyxhafevokjg' + '.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ShY2V3Oh7gB4ZHSBzI5o_Q_GSMxzmds';
const RIDERS_PROJECT_ID = 'd8ac579b-f688-4459-ba90-641b868c9d79';
const ROJO = '#E50914';
const DORADO = '#F5B841';
const FONDO = '#070709';
const TARJETA = '#121218';
const BORDE = '#23232F';
const LOGO_RIDERS = require('./file_00000000ea0081f48c2e66d2ba5fd06d.png');

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});

async function registrarPushRider(riderId) {
  if (Platform.OS === 'web' || !riderId) return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('pedidos-sazon', {
        name: 'Alertas de Entregas Oriental Riders',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: new Array(0, 400, 200, 400, 200, 500),
        lightColor: '#E50914',
        sound: 'default',
        bypassDnd: true,
        enableVibrate: true
      });
    }
    const { status: estActual } = await Notifications.getPermissionsAsync();
    let estFinal = estActual;
    if (estActual !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      estFinal = status;
    }
    if (estFinal === 'granted') {
      const tokenObj = await Notifications.getExpoPushTokenAsync({ projectId: RIDERS_PROJECT_ID });
      const token = tokenObj?.data;
      if (token) {
        await fetch(`${SUPABASE_URL}/rest/v1/perfiles?id=eq.${riderId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`
          },
          body: JSON.stringify({ push_token: token })
        });
      }
    }
  } catch (e) {}
}

function sonarAlertaRider() {
  try {
    if (Platform.OS !== 'web') {
      Vibration.vibrate(new Array(0, 400, 200, 400, 200, 500));
      Notifications.scheduleNotificationAsync({
        content: {
          title: '🛵 ¡Nuevo pedido listo en cocina!',
          body: 'Tienes un delivery listo para recoger en El Sazón Oriental.',
          sound: 'default',
          channelId: 'pedidos-sazon'
        },
        trigger: null
      }).catch(() => {});
    }
  } catch (e) {}
}
const limpiarTel = (t) => {
  const n = String(t || '').replace(/\D/g, '');
  return n.length === 11 && n.startsWith('51') ? n.slice(2) : n;
};

async function api(ruta, metodo = 'GET', cuerpo = null) {
  const op = {
    method: metodo,
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, Prefer: 'return=representation' }
  };
  if (cuerpo) op.body = JSON.stringify(cuerpo);
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${ruta}`, op);
  const txt = await r.text();
  const data = txt ? JSON.parse(txt) : [];
  if (!r.ok) throw new Error(data.message || 'Error en servidor');
  return data;
}
const MapaFondoGlovo = React.memo(({ lat, lng, clientesPts, sLat, sLng }) => {
  const iframeRef = useRef(null);
  const uCss = ['https:', '', 'unpkg.com', 'leaflet@1.9.4', 'dist', 'leaflet.css'].join('/');
  const uJs = ['https:', '', 'unpkg.com', 'leaflet@1.9.4', 'dist', 'leaflet.js'].join('/');
  const uRot = ['https:', '', 'unpkg.com', 'leaflet-rotate@0.2.8', 'dist', 'leaflet-rotate-src.js'].join('/');
  const uTile = ['https:', '', 'tile.openstreetmap.org', '{z}', '{x}', '{y}.png'].join('/');

  useEffect(() => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'UPDATE_POS', lat, lng, clientesPts, sLat, sLng },
        '*'
      );
    }
  }, [lat, lng, clientesPts, sLat, sLng]);

  const htmlInicial = useMemo(() => `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5,user-scalable=no"/>
  <link rel="stylesheet" href="${uCss}"/>
  <script src="${uJs}"></script>
  <script src="${uRot}"></script>
  <style>
    html,body,#map{margin:0;padding:0;width:100%;height:100%;background:#18222d;}
          .leaflet-tile-pane{filter:grayscale(62%) invert(80%) sepia(42%) hue-rotate(174deg) saturate(194%) brightness(106%) contrast(116%);}
    .leaflet-control-attribution,.leaflet-control-rotate{display:none!important;}
  </style>
  </head><body>
  <div id="map"></div>
  <script>
    var curLat=${lat}, curLng=${lng};
    var primerGps = (curLat === -12.0464 && curLng === -77.0428);
    var map = L.map('map', {
      zoomControl: false,
      zoomSnap: 0.25,
      rotate: true,
      touchRotate: true
    }).setView([curLat, curLng], 17.2);
    L.tileLayer('${uTile}', { maxNativeZoom: 25, maxZoom: 25 }).addTo(map);

    var pulseIcon = L.divIcon({
      className: '',
      html: '<div style="width:28px;height:28px;border-radius:50%;background:rgba(59,130,246,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:15px;height:15px;border-radius:50%;background:#3B82F6;border:3px solid #FFF;box-shadow:0 0 10px #3B82F6;"></div></div>',
      iconSize: new Array(28, 28),
      iconAnchor: new Array(14, 14)
    });
    var riderMarker = L.marker([curLat, curLng], { icon: pulseIcon, zIndexOffset: 1000 }).addTo(map);
    var shopMarker = null;
    var clientMarkers = [];

    function dibujarPuntos(listaCli, sLat, sLng) {
      if (shopMarker) { map.removeLayer(shopMarker); shopMarker = null; }
      clientMarkers.forEach(function(m) { map.removeLayer(m); });
      clientMarkers = [];

      if (sLat !== null && sLng !== null) {
        var shopIcon = L.divIcon({
          className: '',
          html: '<div style="width:36px;height:36px;border-radius:18px;background:#34D399;border:2.5px solid #064E3B;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 3px 10px rgba(0,0,0,0.7);">🏪</div>',
          iconSize: new Array(36, 36),
          iconAnchor: new Array(34, 18)
        });
        shopMarker = L.marker([sLat, sLng], { icon: shopIcon, zIndexOffset: 950 }).addTo(map);
      }

      if (Array.isArray(listaCli)) {
        listaCli.forEach(function(c) {
          var clientIcon = L.divIcon({
            className: '',
            html: '<div style="display:flex;flex-direction:column;align-items:center;"><div style="width:34px;height:34px;border-radius:17px;background:#FFFFFF;border:2.5px solid #111827;display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 3px 10px rgba(0,0,0,0.7);">👤</div><div style="background:#111827;color:#F5B841;font-size:9px;font-weight:900;padding:1px 5px;border-radius:6px;margin-top:2px;border:1px solid #F5B841;">#' + (c.num || '') + '</div></div>',
            iconSize: new Array(54, 48),
            iconAnchor: new Array(27, 17)
          });
          var mk = L.marker([c.lat, c.lng], { icon: clientIcon, zIndexOffset: 900 }).addTo(map);
          clientMarkers.push(mk);
        });
      }
    }

    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'UPDATE_POS') {
        curLat = e.data.lat; curLng = e.data.lng;
        riderMarker.setLatLng([curLat, curLng]);
        if (primerGps && (curLat !== -12.0464 || curLng !== -77.0428)) {
          primerGps = false;
          map.setView([curLat, curLng], 17.2);
        }
        dibujarPuntos(e.data.clientesPts, e.data.sLat, e.data.sLng);
      } else if (e.data && e.data.type === 'RECENTER') {
        if (map.setBearing) map.setBearing(0);
        map.flyTo([curLat, curLng], 17.2, { duration: 0.6 });
      }
    });
  </script></body></html>`, []);

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      <iframe
        ref={iframeRef}
        srcDoc={htmlInicial}
        style={{ width: '100%', height: '100%', border: 'none' }}
        title="Mapa Oriental Riders"
      />
      <TouchableOpacity
        onPress={() => {
          if (iframeRef.current && iframeRef.current.contentWindow) {
            iframeRef.current.contentWindow.postMessage({ type: 'RECENTER' }, '*');
          }
        }}
        style={{
          position: 'absolute',
          top: 16,
          right: 16,
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: 'rgba(15, 23, 42, 0.96)',
          borderWidth: 2,
          borderColor: DORADO,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999
        }}
      >
        <Text style={{ fontSize: 22 }}>🎯</Text>
      </TouchableOpacity>
    </View>
  );
});

export default function App() {
  const [rider, setRider] = useState(null);
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [pedidos, setPedidos] = useState([]);
  const [puntos, setPuntos] = useState(0);
  const [puntosPorEntrega, setPuntosPorEntrega] = useState(10);
  const [tab, setTab] = useState('disponibles');
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [sonidoOn, setSonidoOn] = useState(true);
  const idsDisponiblesRef = useRef(null);
const [periodoGanancia, setPeriodoGanancia] = useState('hoy');
    const [mostrarBienvenida, setMostrarBienvenida] = useState(false);
  const [idxFrase, setIdxFrase] = useState(0);
    const [detallesAbiertos, setDetallesAbiertos] = useState({});
  const [sucursalesLista, setSucursalesLista] = useState([]);
  const [chatPedidoActivo, setChatPedidoActivo] = useState(null);
  const [mensajesChat, setMensajesChat] = useState([]);
  const [textoChat, setTextoChat] = useState('');
  const [enviandoChat, setEnviandoChat] = useState(false);
    const MONEDA_SIMBOLO = 'S/';
  const [movsBoleta, setMovsBoleta] = useState([]);
    const [historialAbiertoRider, setHistorialAbiertoRider] = useState({});
    const [comisionesActivas, setComisionesActivas] = useState(true);
  const [enLineaRider, setEnLineaRider] = useState(true);
  const [ubicacionRider, setUbicacionRider] = useState({ lat: -12.0464, lng: -77.0428 });
    const [panelMinimizado, setPanelMinimizado] = useState(false);
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [seccionPrivada, setSeccionPrivada] = useState(null);
    const [noLeidosRider, setNoLeidosRider] = useState(0);
  const [leidoChatRiderTs, setLeidoChatRiderTs] = useState(0);
  useEffect(() => {
    const ids = (pedidos || [])
      .filter((p) => p.estado !== 'Completado' && p.estado !== 'Cancelado' && (Number(p.rider_id) === Number(rider?.id) || String(p.rider_nombre || '').toLowerCase() === String(rider?.nombre_completo || '').toLowerCase()))
      .map((p) => p.id)
      .filter(Boolean);
    if (ids.length === 0) { setNoLeidosRider(0); return; }
    const checkNoLeidos = async () => {
      try {
        const res = await api(`mensajes_pedido?pedido_id=in.(${ids.join(',')})&order=creado_en.desc&limit=30`);
        if (Array.isArray(res)) {
          if (tab === 'chats' && chatPedidoActivo) {
            setLeidoChatRiderTs(Date.now());
            setNoLeidosRider(0);
          } else {
            const cnt = res.filter((m) => {
              const em = String(m.emisor || '').toLowerCase();
              return em === 'cliente' && new Date(m.creado_en || 0).getTime() > leidoChatRiderTs;
            }).length;
            setNoLeidosRider(cnt);
          }
        }
      } catch (e) {}
    };
    checkNoLeidos();
    const iv = setInterval(checkNoLeidos, 2500);
    return () => clearInterval(iv);
  }, [pedidos, rider?.id, rider?.nombre_completo, tab, chatPedidoActivo?.id, leidoChatRiderTs]);
  const touchStartYRef = useRef(0);
    const [coordsLocal, setCoordsLocal] = useState({ lat: null, lng: null });
    
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      const opts = { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 };
      const onPos = (pos) => {
        setUbicacionRider((prev) => {
          const esDefecto = prev.lat === -12.0464 && prev.lng === -77.0428;
          if (!esDefecto && pos.coords.accuracy && pos.coords.accuracy > 80) return prev;
          return { lat: pos.coords.latitude, lng: pos.coords.longitude };
        });
      };
      navigator.geolocation.getCurrentPosition(onPos, () => {}, opts);
      const watchId = navigator.geolocation.watchPosition(onPos, () => {}, opts);
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  useEffect(() => {
    const leerSwitchComisiones = () => {
      fetch(`${SUPABASE_URL}/rest/v1/config_sistema?id=eq.1&select=comisiones_delivery_activas`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      })
        .then((r) => r.json())
        .then((arr) => {
          if (Array.isArray(arr) && arr[0]) setComisionesActivas(arr[0].comisiones_delivery_activas);
        })
        .catch(() => {});
    };
    leerSwitchComisiones();
    const tSw = setInterval(leerSwitchComisiones, 5000);
    return () => clearInterval(tSw);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem('session_oriental_rider').then(s => {
      if (s) setRider(JSON.parse(s));
    });
  }, []);

  useEffect(() => {
    if (!rider?.id) return;
    registrarPushRider(rider.id);
    cargarTodo();
    const t = setInterval(cargarTodo, 2000);
    return () => clearInterval(t);
    }, [rider?.id, chatPedidoActivo?.id]);

  async function cargarTodo() {
    try {
            const [peds, perfs, cfg, sucs, msgs, movsPers] = await Promise.all([
        api(`pedidos?select=*,perfiles!cliente_id(nombre_completo),pedido_detalles(*)&order=creado_en.desc&limit=120`),
        api(`perfiles?select=puntos,sucursal_id,nombre_completo,sueldo_base,frecuencia_pago,dia_descanso,incluir_comisiones&id=eq.${rider.id}&limit=1`),
        api(`configuracion_pagos?select=titular&limit=1`),
        api(`sucursales?select=id,nombre,telefono_whatsapp,latitud,longitud`),
        chatPedidoActivo ? api(`mensajes_pedido?pedido_id=eq.${chatPedidoActivo.id}&select=*&order=creado_en.asc`) : Promise.resolve([]),
        api(`movimientos_personal?trabajador_id=eq.${rider.id}&order=creado_en.desc&limit=50`).catch(() => [])
      ]);
      if (Array.isArray(sucs)) setSucursalesLista(sucs);
            if (Array.isArray(sucs)) {
        const miSuc = sucs.find((s) => Number(s.id) === Number(rider?.sucursal_id || 1)) || sucs.find((s) => s.latitud && s.longitud);
        if (miSuc?.latitud && miSuc?.longitud) {
          setCoordsLocal({ lat: Number(miSuc.latitud), lng: Number(miSuc.longitud) });
        }
            }
      
      if (chatPedidoActivo && Array.isArray(msgs)) setMensajesChat(msgs);
      if (Array.isArray(movsPers)) setMovsBoleta(movsPers);

      const lista = Array.isArray(peds) ? peds : [];
      const disp = lista.filter(p => p.tipo_entrega === 'DELIVERY' && p.estado === 'Listo' && !p.rider_id && Number(p.sucursal_id || 1) === Number(rider.sucursal_id || 1));
      if (idsDisponiblesRef.current === null) {
        idsDisponiblesRef.current = new Set(disp.map(d => d.id));
      } else {
        const nuevos = disp.filter(d => !idsDisponiblesRef.current.has(d.id));
        idsDisponiblesRef.current = new Set(disp.map(d => d.id));
        if (nuevos.length > 0 && sonidoOn) sonarAlertaRider();
      }
      setPedidos(lista);
      if (Array.isArray(perfs) && perfs.length > 0) {
        const perfActual = perfs.at(0);
        setPuntos(Number(perfActual.puntos || 0));
                if (
          Number(perfActual.sucursal_id || 1) !== Number(rider.sucursal_id || 1) ||
          Number(perfActual.sueldo_base || 0) !== Number(rider.sueldo_base || 0) ||
          perfActual.dia_descanso !== rider.dia_descanso ||
          perfActual.frecuencia_pago !== rider.frecuencia_pago ||
          Boolean(perfActual.incluir_comisiones) !== Boolean(rider.incluir_comisiones)
        ) {

          const riderActualizado = { ...rider, ...perfActual };
          setRider(riderActualizado);
          AsyncStorage.setItem('session_oriental_rider', JSON.stringify(riderActualizado));
        }
      }

      if (Array.isArray(cfg) && cfg.length > 0) {
        const partes = String(cfg.at(0).titular || '').split('||DEL:');
        if (partes.length > 1) {
          const ptsCfg = partes.at(1).split('|').at(5);
          if (ptsCfg !== undefined) setPuntosPorEntrega(Number(ptsCfg));
        }
      }
        } catch (e) {
      if (!String(e?.message || '').toLowerCase().includes('fetch')) {
        setAviso({ t: 'Error cargando pedidos', m: e.message });
      }
    }
  }
    async function ingresar() {
    const tel = limpiarTel(telefono);
    if (tel.length < 6 || !password.trim()) return setAviso({ t: 'Campos requeridos', m: 'Ingresa tu teléfono y contraseña asignada.' });
    setCargando(true);
    try {
      const res = await api(`perfiles?select=*&telefono=eq.${tel}&rol=eq.repartidor&limit=1`);
      const p = Array.isArray(res) && res.length > 0 ? res.at(0) : null;
      if (!p) throw new Error('No existe un repartidor con ese teléfono.');
      if (String(p.password_hash || '') !== password.trim()) throw new Error('Contraseña incorrecta.');
      setRider(p);
            setIdxFrase(0); 
      setMostrarBienvenida(true);
      await AsyncStorage.setItem('session_oriental_rider', JSON.stringify(p));
    } catch (e) {
      setAviso({ t: 'Acceso denegado', m: e.message });
    } finally {
      setCargando(false);
    }
  }

  async function salir() {
    await AsyncStorage.removeItem('session_oriental_rider');
    setRider(null);
    idsDisponiblesRef.current = null;
  }
  async function aceptarPedido(ped) {
    setCargando(true);
    try {
      await api(`pedidos?id=eq.${ped.id}`, 'PATCH', {
        rider_id: rider.id,
        rider_nombre: rider.nombre_completo,
        estado_rider: 'Aceptado'
      });
      await cargarTodo();
      setSeccionPrivada(null);
      setTab('en_curso');
      setAviso({ t: '✅ Pedido aceptado', m: 'La tienda ya sabe que vas a recogerlo. Al retirarlo, pulsa Pedido recogido.' });
    } catch (e) { setAviso({ t: 'Error', m: e.message }); } finally { setCargando(false); }
  }

  async function recogerPedido(ped) {
    setCargando(true);
    try {
      await api(`pedidos?id=eq.${ped.id}`, 'PATCH', {
        rider_id: rider.id,
        rider_nombre: rider.nombre_completo,
        estado: 'En camino',
        estado_rider: 'En camino'
      });
      await cargarTodo();
      setTab('en_ruta');
      setAviso({ t: '🛵 En camino al cliente', m: 'Pedido recogido en tienda. Dirígete al punto de entrega.' });
    } catch (e) { setAviso({ t: 'Error', m: e.message }); } finally { setCargando(false); }
  }

  async function avisarEnPuerta(ped) {
    setCargando(true);
    try {
      await api(`pedidos?id=eq.${ped.id}`, 'PATCH', { estado_rider: 'En la puerta' });
      await cargarTodo();
      setAviso({ t: 'Cliente notificado', m: 'Se envió la alerta sonando al cliente de que estás en la puerta.' });
    } catch (e) { setAviso({ t: 'Error', m: e.message }); } finally { setCargando(false); }
  }

  async function finalizarEntrega(ped) {
    if (!ped.recibido_cliente) {
      return setAviso({ t: 'Espera confirmación', m: 'El cliente debe tocar "Pedido recibido" en su app primero.' });
    }
    setCargando(true);
    try {
      await api(`pedidos?id=eq.${ped.id}`, 'PATCH', { estado: 'Completado', estado_rider: 'Entregado' });
      const regalo = Math.max(0, Number(puntosPorEntrega || 0));
      if (regalo > 0) {
        const nuevoSaldo = puntos + regalo;
        await api(`perfiles?id=eq.${rider.id}`, 'PATCH', { puntos: nuevoSaldo });
        await api('historial_puntos', 'POST', {
          cliente_id: rider.id,
          tipo: 'bono',
          cantidad: regalo,
          descripcion: `Entrega completada ${ped.numero_pedido}`
        });
      }
      await cargarTodo();
      setAviso({ t: '¡Entrega completada!', m: regalo > 0 ? `Ganaste +${regalo} puntos de regalo.` : 'Entrega registrada con éxito.' });
    } catch (e) { setAviso({ t: 'Error', m: e.message }); } finally { setCargando(false); }
  }
    const modalAviso = (
    <Modal transparent animationType="fade" visible={Boolean(aviso)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        {aviso && (
          <View style={{ width: '100%', maxWidth: 360, backgroundColor: TARJETA, borderWidth: 1.5, borderColor: DORADO, borderRadius: 18, padding: 20, alignItems: 'center' }}>
            <Text style={{ color: DORADO, fontSize: 18, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>{aviso.t}</Text>
            <Text style={{ color: '#E5E7EB', fontSize: 14, textAlign: 'center', marginBottom: 16 }}>{aviso.m}</Text>
            <TouchableOpacity style={{ backgroundColor: ROJO, borderRadius: 12, paddingVertical: 12, width: '100%', alignItems: 'center' }} onPress={() => setAviso(null)}>
              <Text style={{ color: '#FFF', fontWeight: '900' }}>Entendido</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );

  if (!rider) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: FONDO, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : 10 }}>
        {modalAviso}
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22 }}>
          <View style={{ alignItems: 'center', marginBottom: 24 }}>
            <Image source={LOGO_RIDERS} style={{ width: 130, height: 130, borderRadius: 24, marginBottom: 12 }} resizeMode="contain" />
            <Text style={{ color: DORADO, fontSize: 24, fontWeight: '900', letterSpacing: 1 }}>ORIENTAL RIDERS</Text>
            <Text style={{ color: '#9CA3AF', fontSize: 13, marginTop: 4 }}>App Oficial de Motorizados • El Sazón Oriental</Text>
          </View>
          <View style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 18, padding: 18 }}>
            <Text style={{ color: '#9CA3AF', fontSize: 12, fontWeight: '800', marginBottom: 6 }}>TELÉFONO REGISTRADO</Text>
            <TextInput style={{ backgroundColor: '#0A0A0E', color: '#FFF', borderWidth: 1, borderColor: BORDE, borderRadius: 12, padding: 14, marginBottom: 14 }} placeholder="Ej. 987654321" placeholderTextColor="#6B7280" keyboardType="phone-pad" value={telefono} onChangeText={setTelefono} />
            <Text style={{ color: '#9CA3AF', fontSize: 12, fontWeight: '800', marginBottom: 6 }}>CONTRASEÑA ASIGNADA</Text>
            <TextInput style={{ backgroundColor: '#0A0A0E', color: '#FFF', borderWidth: 1, borderColor: BORDE, borderRadius: 12, padding: 14, marginBottom: 18 }} placeholder="Tu contraseña" placeholderTextColor="#6B7280" secureTextEntry value={password} onChangeText={setPassword} />
            <TouchableOpacity style={{ backgroundColor: ROJO, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }} onPress={ingresar} disabled={cargando}>
              <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 15 }}>{cargando ? 'INGRESANDO...' : 'INGRESAR COMO REPARTIDOR'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }
  const FRASES_RIDER = [
    {
      texto: 'Cada entrega a tiempo suma puntos, ganancias y clientes felices.',
      destacado: '¡Conduce con precaución y rompe el día!'
    },
    {
      texto: 'Tu actitud sobre ruedas es el motor de El Sazón Oriental.',
      destacado: '¡Hoy será un gran turno, cuídate en la vía!'
    },
    {
      texto: 'Rapidez con seguridad: casco bien puesto, sonrisa lista y a sumar entregas.',
      destacado: '¡Éxitos en cada kilómetro!'
    }
  ];

  if (rider && mostrarBienvenida) {
    const primerNombre = String(rider.nombre_completo || rider.nombre || 'RIDER').trim().split(' ')[0].toUpperCase();
    return (
      <View style={{ flex: 1, backgroundColor: '#070709' }}>
        <Image
          source={{ uri: 'https://raw.githubusercontent.com/veraalfredovera2-ux/oriental-riders/main/fondo-rider.png' }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        <SafeAreaView style={{ flex: 1, justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 10 }}>
          <View style={{ marginTop: '92%', alignItems: 'flex-end', paddingRight: 6 }}>
            <Text
              style={{
                color: '#FFD700',
                fontSize: 30,
                fontWeight: '900',
                fontStyle: 'italic',
                letterSpacing: 0.5,
                textShadowColor: 'rgba(0, 0, 0, 0.95)',
                textShadowOffset: { width: 2, height: 3 },
                textShadowRadius: 8
              }}
            >
              {primerNombre}!
            </Text>
          </View>

          <TouchableOpacity
            style={{
              backgroundColor: '#DC2626',
              borderRadius: 18,
              paddingVertical: 11,
              alignItems: 'center',
              borderWidth: 1.5,
              borderColor: '#FCA5A5',
              shadowColor: '#000',
              shadowOpacity: 0.6,
              shadowRadius: 8
            }}
            onPress={() => setMostrarBienvenida(false)}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.8 }}>
              🚀 ¡LISTO PARA RODAR!  ›
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    );
}
         
  const disponibles = pedidos.filter(p => p.tipo_entrega === 'DELIVERY' && p.estado === 'Listo' && !p.rider_id && Number(p.sucursal_id || 1) === Number(rider.sucursal_id || 1));
  const enCurso = pedidos.filter(p => p.rider_id === rider.id && p.estado !== 'Completado' && p.estado !== 'Cancelado');
  const entregados = pedidos.filter(p => p.rider_id === rider.id && p.estado === 'Completado');
  const efectivoPorRendir = entregados.filter(p => p.metodo_pago === 'Efectivo' && p.estado_rider !== 'Liquidado en caja').reduce((a, p) => a + Number(p.total || 0), 0);
  const pedidosEfectivo = entregados.filter((p) => p.metodo_pago === 'Efectivo');
  const efectivoDescontado = pedidosEfectivo.filter((p) => p.estado_rider === 'Liquidado en caja').reduce((acc, p) => acc + Number(p.total || 0), 0);
  const totalCobradoEfectivo = pedidosEfectivo.reduce((acc, p) => acc + Number(p.total || 0), 0);
  const ahoraLima = new Date(Date.now() - 5 * 3600 * 1000);
  const inicioHoyUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), ahoraLima.getUTCDate()) + 5 * 3600 * 1000;
  const msDia = 24 * 3600 * 1000;
  const inicioAyerUtc = inicioHoyUtc - msDia;
  const diaSemana = ahoraLima.getUTCDay() === 0 ? 6 : ahoraLima.getUTCDay() - 1;
  const inicioSemanaUtc = inicioHoyUtc - diaSemana * msDia;
  const inicioSemanaPasadaUtc = inicioSemanaUtc - 7 * msDia;
  const inicioMesUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), 1) + 5 * 3600 * 1000;
  const inicioMesPasadoUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth() - 1, 1) + 5 * 3600 * 1000;
  const gananciaPedido = (p) => (comisionesActivas ? Number(p.costo_delivery || 0) : 0);
  const tsPedido = (p) => new Date(p.creado_en).getTime();
  const listaHoy = entregados.filter(p => tsPedido(p) >= inicioHoyUtc);
  const listaAyer = entregados.filter(p => tsPedido(p) >= inicioAyerUtc && tsPedido(p) < inicioHoyUtc);
  const listaEstaSemana = entregados.filter(p => tsPedido(p) >= inicioSemanaUtc);
  const listaSemanaPasada = entregados.filter(p => tsPedido(p) >= inicioSemanaPasadaUtc && tsPedido(p) < inicioSemanaUtc);
  const listaEsteMes = entregados.filter(p => tsPedido(p) >= inicioMesUtc);
  const listaMesPasado = entregados.filter(p => tsPedido(p) >= inicioMesPasadoUtc && tsPedido(p) < inicioMesUtc);
  const sumarGanancias = (arr) => arr.reduce((acc, p) => acc + gananciaPedido(p), 0);
  const ganHoy = sumarGanancias(listaHoy);
  const ganAyer = sumarGanancias(listaAyer);
  const ganEstaSemana = sumarGanancias(listaEstaSemana);
  const ganSemanaPasada = sumarGanancias(listaSemanaPasada);
  const ganEsteMes = sumarGanancias(listaEsteMes);
  const ganMesPasado = sumarGanancias(listaMesPasado);
  const mapaPeriodos = {
    hoy: { titulo: 'Hoy', total: ganHoy, lista: listaHoy },
    ayer: { titulo: 'Ayer', total: ganAyer, lista: listaAyer },
    esta_semana: { titulo: 'Esta semana', total: ganEstaSemana, lista: listaEstaSemana },
    semana_pasada: { titulo: 'Semana pasada', total: ganSemanaPasada, lista: listaSemanaPasada },
    este_mes: { titulo: 'Este mes', total: ganEsteMes, lista: listaEsteMes },
    mes_pasado: { titulo: 'Mes pasado', total: ganMesPasado, lista: listaMesPasado }
  };
  const infoPeriodo = mapaPeriodos[periodoGanancia] || mapaPeriodos.hoy;
    const listaActivosMapa = enCurso.length > 0 ? enCurso : disponibles;
  const puntosClientes = listaActivosMapa
    .map((ped) => {
      const m = String(ped.direccion || '').match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
      return m ? { lat: Number(m[1]), lng: Number(m[2]), num: ped.numero_pedido } : null;
    })
    .filter(Boolean);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0B0F17', paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 0 }}>
      {modalAviso}

      {/* MAPA OSCURO ESTILO GLOVO A PANTALLA COMPLETA (SIN PESTAÑEO NI REBOTE DE ZOOM) */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0B0F17' }}>
        {Platform.OS === 'web' ? (
          <MapaFondoGlovo
            lat={ubicacionRider.lat}
            lng={ubicacionRider.lng}
            clientesPts={puntosClientes}
            sLat={coordsLocal.lat}
            sLng={coordsLocal.lng}
          />
        ) : (
          
          <View style={{ flex: 1, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#64748B', fontSize: 12, fontWeight: '800' }}>🛰️ GPS ACTIVO ({ubicacionRider.lat.toFixed(4)}, {ubicacionRider.lng.toFixed(4)})</Text>
          </View>
        )}
      </View>
      {/* BARRA SUPERIOR ESTILO GLOVO: MENÚ PRIVADO + PÍLDORA DE ESTADO */}
      <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingHorizontal: 16, paddingRight: 74, zIndex: 25 }}>
        <TouchableOpacity
          onPress={() => setMenuAbierto(true)}
          style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(15, 23, 42, 0.96)', borderWidth: 1.5, borderColor: '#334155', alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900' }}>☰</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setEnLineaRider(!enLineaRider)}
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5, borderColor: enLineaRider ? '#22C55E' : '#EF4444', flexDirection: 'row', alignItems: 'center', gap: 10 }}
        >
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: enLineaRider ? '#22C55E' : '#EF4444' }} />
          <View>
            <Text style={{ color: '#94A3B8', fontSize: 10, fontWeight: '800', textAlign: 'center' }}>Estado</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>{enLineaRider ? 'En línea' : 'Fuera de línea'}</Text>
          </View>
        </TouchableOpacity>
      </View>
      {/* MENÚ LATERAL PRIVADO DEL RIDER */}
      {menuAbierto && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, flexDirection: 'row' }}>
          <View style={{ width: '82%', maxWidth: 340, backgroundColor: '#12151C', height: '100%', borderRightWidth: 1, borderRightColor: '#262C3A' }}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
              <View style={{ backgroundColor: DORADO, paddingTop: 28, paddingBottom: 24, paddingHorizontal: 20, borderBottomRightRadius: 28 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <Image source={LOGO_RIDERS} style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 2, borderColor: '#0F172A' }} />
                  <TouchableOpacity onPress={() => setMenuAbierto(false)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(15,23,42,0.18)', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#0F172A', fontSize: 16, fontWeight: '900' }}>✕</Text>
                  </TouchableOpacity>
                </View>
                <Text style={{ color: '#0F172A', fontSize: 22, fontWeight: '900' }}>Hola, {String(rider.nombre_completo || 'Rider').split(' ')[0]} 👋</Text>
                <Text style={{ color: '#1E293B', fontSize: 12, fontWeight: '800', marginTop: 4 }}>{rider.direccion_predeterminada || 'Turno activo'}</Text>
              </View>

              <View style={{ padding: 16, gap: 12 }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1, backgroundColor: '#1C212B', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: '#2D3545' }}>
                    <Text style={{ fontSize: 20, marginBottom: 6 }}>⭐</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>Puntos regalo</Text>
                    <Text style={{ color: DORADO, fontSize: 18, fontWeight: '900', marginTop: 2 }}>{puntos}</Text>
                  </View>
                  <TouchableOpacity onPress={() => { setTab('ganancias'); setSeccionPrivada('ganancias'); setMenuAbierto(false); }} style={{ flex: 1, backgroundColor: '#1C212B', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: '#2D3545' }}>
                    <Text style={{ fontSize: 20, marginBottom: 6 }}>💵</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>Ganancias hoy</Text>
                    <Text style={{ color: '#22C55E', fontSize: 18, fontWeight: '900', marginTop: 2 }}>S/ {ganHoy.toFixed(2)}</Text>
                    <Text style={{ color: '#6EE7B7', fontSize: 10, fontWeight: '700', marginTop: 2 }}>Ver historial ›</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity onPress={() => { setTab('caja'); setSeccionPrivada('caja'); setMenuAbierto(false); }} style={{ flex: 1, backgroundColor: '#1C212B', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: '#2D3545' }}>
                    <Text style={{ fontSize: 20, marginBottom: 6 }}>💰</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>Efectivo en caja</Text>
                    <Text style={{ color: efectivoPorRendir > 0 ? '#EF4444' : '#22C55E', fontSize: 18, fontWeight: '900', marginTop: 2 }}>S/ {efectivoPorRendir.toFixed(2)}</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '700', marginTop: 2 }}>Ver detalle ›</Text>
                  </TouchableOpacity>
                  <View style={{ flex: 1, backgroundColor: '#1C212B', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: '#2D3545' }}>
                    <Text style={{ fontSize: 20, marginBottom: 6 }}>🕒</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>Entregados hoy</Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900', marginTop: 2 }}>{listaHoy.length}</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '700', marginTop: 2 }}>Pedidos cerrados</Text>
                  </View>
                </View>

                <View style={{ marginTop: 8, backgroundColor: '#181C24', borderRadius: 16, borderWidth: 1, borderColor: '#262C3A', overflow: 'hidden' }}>
                  <TouchableOpacity onPress={() => { setTab('disponibles'); setSeccionPrivada(null); setPanelMinimizado(false); setMenuAbierto(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#262C3A', gap: 12 }}>
                    <Text style={{ fontSize: 18 }}>📦</Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>Pedidos disponibles ({disponibles.length})</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setTab('en_ruta'); setSeccionPrivada(null); setPanelMinimizado(false); setMenuAbierto(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#262C3A', gap: 12 }}>
                    <Text style={{ fontSize: 18 }}>🛵</Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>Entregas en ruta ({enCurso.length})</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setTab('historial'); setSeccionPrivada('historial'); setMenuAbierto(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#262C3A', gap: 12 }}>
                    <Text style={{ fontSize: 18 }}>📋</Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>Historial de entregas ({entregados.length})</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { const n = !sonidoOn; setSonidoOn(n); if (n) sonarAlertaRider(); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Text style={{ fontSize: 18 }}>{sonidoOn ? '🔔' : '🔕'}</Text>
                      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>Sonido de alertas</Text>
                    </View>
                    <Text style={{ color: sonidoOn ? '#22C55E' : '#EF4444', fontSize: 12, fontWeight: '900' }}>{sonidoOn ? 'ACTIVADO' : 'MUDO'}</Text>
                  </TouchableOpacity>
                </View>

                                <TouchableOpacity
                  onPress={async () => {
                    setMenuAbierto(false);
                    setSeccionPrivada(null);
                    setRider(null);
                    try {
                      if (typeof localStorage !== 'undefined') localStorage.clear();
                      if (typeof AsyncStorage !== 'undefined') await AsyncStorage.clear();
                    } catch (e) {}
                  }}
                  style={{ marginTop: 10, backgroundColor: '#2A1619', borderWidth: 1, borderColor: '#EF4444', paddingVertical: 14, borderRadius: 14, alignItems: 'center' }}
                >
                  <Text style={{ color: '#FCA5A5', fontWeight: '900', fontSize: 14 }}>🚪 Cerrar sesión</Text>
                </TouchableOpacity>

              </View>
            </ScrollView>
          </View>
          <TouchableOpacity activeOpacity={1} onPress={() => setMenuAbierto(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' }} />
        </View>
      )}
      {/* PANEL DESLIZABLE INFERIOR: SOLO APARECE SI HAY PEDIDOS O SI EL RIDER ABRIÓ UNA SECCIÓN PRIVADA DEL MENÚ */}
      {(seccionPrivada !== null || disponibles.length > 0 || enCurso.length > 0) && (
        panelMinimizado && seccionPrivada === null ? (
          <View
            onTouchStart={(e) => { touchStartYRef.current = e.nativeEvent.pageY; }}
            onTouchEnd={(e) => {
              if (touchStartYRef.current - e.nativeEvent.pageY > 25) setPanelMinimizado(false);
            }}
            style={{ position: 'absolute', bottom: 16, left: 16, right: 16, zIndex: 30 }}
          >
            <TouchableOpacity
              onPress={() => setPanelMinimizado(false)}
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.96)',
                borderRadius: 20,
                borderWidth: 1.5,
                borderColor: DORADO,
                paddingVertical: 14,
                paddingHorizontal: 18,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <View>
                <Text style={{ color: DORADO, fontWeight: '900', fontSize: 13 }}>
                  {enCurso.length > 0 ? `🛵 PEDIDO EN RUTA (${enCurso.length})` : `🔔 NUEVO PEDIDO DISPONIBLE (${disponibles.length})`}
                </Text>
                <Text style={{ color: '#9CA3AF', fontSize: 11 }}>
                  Desliza hacia arriba o toca para ver detalles
                </Text>
              </View>
              <View style={{ backgroundColor: ROJO, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}>
                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>VER</Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1, marginTop: seccionPrivada !== null ? 24 : 155 }}
            contentContainerStyle={{
              backgroundColor: FONDO,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              borderTopWidth: 1.5,
              borderColor: DORADO,
              padding: 16,
              paddingBottom: 40,
              minHeight: seccionPrivada !== null ? '92%' : '75%'
            }}
          >
            {seccionPrivada !== null ? (
              /* CABECERA EXCLUSIVA DE LA SECCIÓN PRIVADA ABIERTA DESDE EL MENÚ */
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#262C3A' }}>
                <Text style={{ color: DORADO, fontSize: 17, fontWeight: '900' }}>
                  {seccionPrivada === 'ganancias' ? '💵 Ganancias y Boleta' : seccionPrivada === 'caja' ? '💰 Efectivo en Caja' : '📋 Historial de Entregas'}
                </Text>
                <TouchableOpacity
                  onPress={() => { setSeccionPrivada(null); setPanelMinimizado(false); }}
                  style={{ backgroundColor: '#1E293B', borderWidth: 1, borderColor: DORADO, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>✕ Volver al mapa</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* CABECERA EXCLUSIVA DE PEDIDOS (SIN DATOS DE DINERO NI PUNTOS EXPUESTOS) */
              <>
                <View
                  onTouchStart={(e) => { touchStartYRef.current = e.nativeEvent.pageY; }}
                  onTouchEnd={(e) => {
                    if (e.nativeEvent.pageY - touchStartYRef.current > 25) setPanelMinimizado(true);
                  }}
                >
                  <TouchableOpacity
                    onPress={() => setPanelMinimizado(true)}
                    style={{ alignItems: 'center', paddingVertical: 8, marginBottom: 8 }}
                  >
                    <View style={{ width: 48, height: 5, borderRadius: 3, backgroundColor: DORADO, marginBottom: 4 }} />
                    <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800' }}>▼ DESLIZA HACIA ABAJO PARA VER EL MAPA COMPLETO</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 14 }}>
                                    <View style={{ flexDirection: 'row', gap: 8 }}>
                    {[
                      { id: 'disponibles', label: `🔔 Nuevos (${disponibles.length})`, badge: 0 },
                      { id: 'en_curso', label: `🛵 En ruta (${enCurso.length})`, badge: 0 },
                      { id: 'chats', label: `💬 Chat (${enCurso.length})`, badge: noLeidosRider }
                    ].map((t) => (
                      <TouchableOpacity
                        key={t.id}
                        onPress={() => {
                          setTab(t.id);
                          setChatPedidoActivo(null);
                          if (t.id === 'chats') {
                            setLeidoChatRiderTs(Date.now());
                            setNoLeidosRider(0);
                          }
                        }}
                        style={{
                          paddingVertical: 10,
                          paddingHorizontal: 14,
                          borderRadius: 12,
                          backgroundColor: tab === t.id ? ROJO : '#1E2129',
                          borderWidth: 1,
                          borderColor: t.badge > 0 ? '#EF4444' : tab === t.id ? DORADO : BORDE,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 11 }}>{t.label}</Text>
                        {t.badge > 0 && (
                          <View style={{ backgroundColor: '#EF4444', minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>{t.badge}</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </>
            )}


                {tab === 'chats' && (() => {
          const sucPedido = chatPedidoActivo ? (sucursalesLista.find(s => Number(s.id) === Number(chatPedidoActivo.sucursal_id || 1)) || sucursalesLista[0]) : null;
          const telLocal = String(sucPedido?.telefono_whatsapp || '').replace(/\D/g, '');
          const enviarMsg = async (txtEnviar) => {
            const limpio = String(txtEnviar || '').trim();
            if (!limpio || !chatPedidoActivo || enviandoChat) return;
            setEnviandoChat(true);
            try {
              await api('mensajes_pedido', 'POST', { pedido_id: String(chatPedidoActivo.id), emisor: 'rider', texto: limpio });
              setTextoChat('');
              const resM = await api(`mensajes_pedido?pedido_id=eq.${chatPedidoActivo.id}&select=*&order=creado_en.asc`);
              if (Array.isArray(resM)) setMensajesChat(resM);
            } catch (e) {}
            setEnviandoChat(false);
          };
          return (
            <View>
              {!chatPedidoActivo ? (
                <View>
                  <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900', marginBottom: 12 }}>💬 Chats del cliente</Text>
                  {enCurso.length === 0 ? (
                    <View style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, padding: 18, alignItems: 'center' }}>
                      <Text style={{ color: '#9CA3AF', fontSize: 13 }}>No tienes pedidos en curso con chat activo.</Text>
                    </View>
                  ) : (
                    enCurso.map(p => {
                      const cli = (p.perfiles?.nombre_completo || 'Cliente').trim();
                      return (
                        <TouchableOpacity
                          key={p.id}
                          onPress={async () => {
                            setChatPedidoActivo(p);
                            setMensajesChat([]);
                            const resM = await api(`mensajes_pedido?pedido_id=eq.${p.id}&select=*&order=creado_en.asc`);
                            if (Array.isArray(resM)) setMensajesChat(resM);
                          }}
                          style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                        >
                          <View style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: '#22C55E', alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontSize: 18 }}>💬</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>🧾 {p.numero_pedido}</Text>
                            <Text style={{ color: '#E5E7EB', fontSize: 13, fontWeight: '700', marginTop: 2 }}>👤 {cli}</Text>
                            <Text style={{ color: '#22C55E', fontSize: 11, fontWeight: '900', marginTop: 3 }}>✓ PARA ENTREGAR · {p.estado}</Text>
                          </View>
                          <Text style={{ color: DORADO, fontSize: 18, fontWeight: '900' }}>›</Text>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </View>
              ) : (
                                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <TouchableOpacity onPress={() => setChatPedidoActivo(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '900' }}>←</Text>
                      <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900' }}>{chatPedidoActivo.perfiles?.nombre_completo || 'Cliente'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        if (!telLocal) return setAviso({ t: 'Sin teléfono', m: 'El local no tiene teléfono configurado.' });
                        Linking.openURL(`tel:${telLocal}`);
                      }}
                      style={{ backgroundColor: '#1F2937', borderWidth: 1, borderColor: '#22C55E', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5 }}
                    >
                      <Text style={{ fontSize: 14 }}>📞</Text>
                      <Text style={{ color: '#22C55E', fontSize: 11, fontWeight: '900' }}>Llamar al local</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, padding: 12, marginBottom: 10 }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>📍 {chatPedidoActivo.direccion || 'Sin dirección'}</Text>
                    {!!chatPedidoActivo.referencia && <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 2 }}>{chatPedidoActivo.referencia}</Text>}
                    <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900', marginTop: 4 }}>🧾 {chatPedidoActivo.numero_pedido}</Text>
                  </View>

                  <View style={{ backgroundColor: '#0E0F13', borderWidth: 1, borderColor: BORDE, borderRadius: 14, padding: 12, minHeight: 210, marginBottom: 10 }}>
                    {mensajesChat.length === 0 ? (
                      <Text style={{ color: '#6B7280', fontSize: 12, textAlign: 'center', marginTop: 70 }}>Envía un mensaje rápido al cliente sin exponer datos personales.</Text>
                    ) : (
                      mensajesChat.map(m => {
                        const esRider = m.emisor === 'rider';
                        return (
                          <View key={m.id} style={{ alignSelf: esRider ? 'flex-end' : 'flex-start', backgroundColor: esRider ? '#166534' : '#1F2937', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8, maxWidth: '82%' }}>
                            <Text style={{ color: '#FFFFFF', fontSize: 13 }}>{m.texto}</Text>
                            <Text style={{ color: '#D1D5DB', fontSize: 9, marginTop: 3, textAlign: 'right' }}>
                              {m.creado_en ? new Date(m.creado_en).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) : ''}
                            </Text>
                          </View>
                        );
                      })
                    )}
                  </View>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {['En camino', 'OK', 'Estoy aquí', 'Llegué'].map(rap => (
                        <TouchableOpacity key={rap} onPress={() => enviarMsg(rap)} style={{ backgroundColor: '#1F2937', borderWidth: 1, borderColor: '#22C55E', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 }}>
                          <Text style={{ color: '#22C55E', fontSize: 12, fontWeight: '900' }}>{rap}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <TextInput
                      value={textoChat}
                      onChangeText={setTextoChat}
                      placeholder="Escribe un mensaje..."
                      placeholderTextColor="#6B7280"
                      style={{ flex: 1, backgroundColor: TARJETA, borderWidth: 1, borderColor: '#22C55E', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, color: '#FFFFFF', fontSize: 13 }}
                    />
                    <TouchableOpacity onPress={() => enviarMsg(textoChat)} style={{ backgroundColor: '#22C55E', width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#000000', fontSize: 16, fontWeight: '900' }}>➤</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
                </View>
          );
        })()}
                {tab === 'ganancias' ? (
          <View>
                    {(() => {
                      const movsActivos = movsBoleta.filter(m => !m.liquidado);
            const sueldoBase = Number(rider?.sueldo_base || 0);
            const totalAdelantos = movsActivos.filter(m => m.tipo === 'ADELANTO').reduce((a, b) => a + Number(b.monto || 0), 0);
            const totalBonos = movsActivos.filter(m => m.tipo === 'BONO' || m.tipo === 'FERIADO').reduce((a, b) => a + Number(b.monto || 0), 0);
            const totalDesc = movsActivos.filter(m => m.tipo === 'DESCUENTO' || m.tipo === 'FALTA').reduce((a, b) => a + Number(b.monto || 0), 0);
            const diasLibres = movsActivos.filter(m => m.tipo === 'DIA_LIBRE').length;
            const feriados = movsActivos.filter(m => m.tipo === 'FERIADO').length;
            const faltas = movsActivos.filter(m => m.tipo === 'FALTA').length;
            const pedsNoLiq = pedidos.filter(p => String(p.rider_id) === String(rider?.id) && p.estado === 'Completado' && !p.comision_liquidada);
            const totalPropinas = pedsNoLiq.reduce((a, b) => a + Number(b.propina || 0), 0);
            const totalComisiones = (comisionesActivas && rider?.incluir_comisiones) ? pedsNoLiq.reduce((a, b) => a + Number(b.costo_delivery || 0), 0) : 0;
            const efectivoCaja = pedidos
              .filter(p => String(p.rider_id) === String(rider?.id) && p.estado === 'Completado' && p.metodo_pago === 'Efectivo' && p.estado_rider !== 'Liquidado en caja')
              .reduce((a, b) => a + Number(b.total || 0), 0);
            const netoCobrar = Math.max(0, sueldoBase + totalBonos + totalPropinas + totalComisiones - totalAdelantos - totalDesc - efectivoCaja);

            return (
              <View style={{ backgroundColor: TARJETA, borderWidth: 1.5, borderColor: DORADO, borderRadius: 14, padding: 14, marginBottom: 12 }}>
                <Text style={{ color: DORADO, fontSize: 13, fontWeight: '900', marginBottom: 2 }}>MI BOLETA Y ADELANTOS</Text>
                <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 10 }}>Pago {rider?.frecuencia_pago || 'Semanal'} • Descanso: {rider?.dia_descanso || 'Lunes'}</Text>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  <View style={{ flex: 1, minWidth: '45%', backgroundColor: '#0B0B10', padding: 8, borderRadius: 10, borderWidth: 1, borderColor: BORDE }}>
                    <Text style={{ color: '#9CA3AF', fontSize: 9, fontWeight: '800' }}>SUELDO BASE</Text>
                    <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '900' }}>{MONEDA_SIMBOLO} {sueldoBase.toFixed(2)}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: '45%', backgroundColor: '#052E16', padding: 8, borderRadius: 10, borderWidth: 1, borderColor: '#16A34A' }}>
                    <Text style={{ color: '#86EFAC', fontSize: 9, fontWeight: '800' }}>NETO A COBRAR</Text>
                    <Text style={{ color: '#22C55E', fontSize: 15, fontWeight: '900' }}>{MONEDA_SIMBOLO} {netoCobrar.toFixed(2)}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#0B0B10', padding: 7, borderRadius: 8 }}>
                    <Text style={{ color: '#FCA5A5', fontSize: 9, fontWeight: '800' }}>ADELANTOS</Text>
                    <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '900' }}>- {MONEDA_SIMBOLO} {totalAdelantos.toFixed(2)}</Text>
                  </View>
                  
                            {efectivoCaja > 0 && (
                    <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#450A0A', padding: 7, borderRadius: 8, borderWidth: 1, borderColor: '#EF4444' }}>
                      <Text style={{ color: '#FCA5A5', fontSize: 9, fontWeight: '800' }}>EN CAJA (SIN ENTREGAR)</Text>
                      <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '900' }}>- {MONEDA_SIMBOLO} {efectivoCaja.toFixed(2)}</Text>
                    </View>
                  )}
                    <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#0B0B10', padding: 7, borderRadius: 8 }}>
                    <Text style={{ color: '#FDE047', fontSize: 9, fontWeight: '800' }}>FERIADOS / BONOS</Text>
                    <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900' }}>+ {MONEDA_SIMBOLO} {totalBonos.toFixed(2)}</Text>
                  </View>
                                        {(totalPropinas + totalComisiones) > 0 && (
                    <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#422006', padding: 7, borderRadius: 8, borderWidth: 1, borderColor: DORADO }}>
                      <Text style={{ color: '#FDE047', fontSize: 9, fontWeight: '800' }}>PROPINAS / COMIS.</Text>
                      <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900' }}>+ {MONEDA_SIMBOLO} {(totalPropinas + totalComisiones).toFixed(2)}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#0B0B10', padding: 7, borderRadius: 8 }}>
                    <Text style={{ color: '#93C5FD', fontSize: 9, fontWeight: '800' }}>DÍAS PERIODO</Text>
                    <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>Lib: {diasLibres} | Fer: {feriados} | Fal: {faltas}</Text>
                  </View>
                </View>

                                {movsActivos.length > 0 && (
                  <View style={{ backgroundColor: '#0B0B10', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: BORDE, marginBottom: 6 }}>
                    <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '900', marginBottom: 4 }}>MOVIMIENTOS DEL PERIODO ACTUAL:</Text>
                    {movsActivos.map(m => (
                      <View key={m.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3, borderBottomWidth: 0.5, borderBottomColor: '#1F2937' }}>
                        <Text style={{ color: '#E5E7EB', fontSize: 11, flex: 1 }}>
                          {m.fecha} • {m.tipo.replace('_', ' ')} {m.nota ? `(${m.nota})` : ''}
                        </Text>
                        {Number(m.monto || 0) > 0 && (
                          <Text style={{ color: ['ADELANTO', 'DESCUENTO', 'FALTA'].includes(m.tipo) ? '#EF4444' : '#22C55E', fontSize: 11, fontWeight: '900' }}>
                            {['ADELANTO', 'DESCUENTO', 'FALTA'].includes(m.tipo) ? '-' : '+'} {MONEDA_SIMBOLO} {Number(m.monto).toFixed(2)}
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {(() => {
                  const pagosCerrados = movsBoleta.filter(m => m.tipo === 'PAGO_SUELDO');
                  if (pagosCerrados.length === 0) return null;
                  const abiertoLista = Boolean(historialAbiertoRider.lista);
                  return (
                    <View style={{ backgroundColor: '#0B0B10', borderRadius: 8, borderWidth: 1, borderColor: BORDE, overflow: 'hidden' }}>
                      <TouchableOpacity
                        onPress={() => setHistorialAbiertoRider(prev => ({ ...prev, lista: !prev.lista }))}
                        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 9, backgroundColor: '#111827' }}
                      >
                        <Text style={{ color: DORADO, fontSize: 11, fontWeight: '900' }}>📂 HISTORIAL DE PAGOS POR FECHA ({pagosCerrados.length})</Text>
                        <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{abiertoLista ? '▲' : '▼'}</Text>
                      </TouchableOpacity>
                      {abiertoLista && (
                        <View style={{ padding: 8 }}>
                          {pagosCerrados.map(pago => {
                            const verDetalle = Boolean(historialAbiertoRider[pago.id]);
                            return (
                              <View key={pago.id} style={{ borderBottomWidth: 0.5, borderBottomColor: '#1F2937', paddingVertical: 5 }}>
                                <TouchableOpacity
                                  onPress={() => setHistorialAbiertoRider(prev => ({ ...prev, [pago.id]: !prev[pago.id] }))}
                                  style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                                >
                                  <Text style={{ color: '#E5E7EB', fontSize: 11, fontWeight: '800' }}>📅 {pago.fecha} {verDetalle ? '▾' : '▸'}</Text>
                                  <Text style={{ color: '#22C55E', fontSize: 12, fontWeight: '900' }}>{MONEDA_SIMBOLO} {Number(pago.monto || 0).toFixed(2)}</Text>
                                </TouchableOpacity>
                                {verDetalle && (
                                  <Text style={{ color: '#9CA3AF', fontSize: 10, marginTop: 4, paddingLeft: 6 }}>
                                    Detalle: {pago.nota || 'Liquidación de periodo'}
                                  </Text>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })()}

              </View>
            );
          })()}

            <View style={{ backgroundColor: TARJETA, borderWidth: 1.5, borderColor: '#22C55E', borderRadius: 14, padding: 14, marginBottom: 12 }}>
              <Text style={{ color: DORADO, fontSize: 15, fontWeight: '900', marginBottom: 10 }}>📊 RESUMEN DE MIS GANANCIAS</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[
                  { id: 'hoy', titulo: 'Hoy (se renueva c/día)', monto: ganHoy, cant: listaHoy.length },
                  { id: 'ayer', titulo: 'Ayer', monto: ganAyer, cant: listaAyer.length },
                  { id: 'esta_semana', titulo: 'Esta semana', monto: ganEstaSemana, cant: listaEstaSemana.length },
                  { id: 'semana_pasada', titulo: 'Semana pasada', monto: ganSemanaPasada, cant: listaSemanaPasada.length },
                  { id: 'este_mes', titulo: 'Este mes', monto: ganEsteMes, cant: listaEsteMes.length },
                  { id: 'mes_pasado', titulo: 'Mes pasado', monto: ganMesPasado, cant: listaMesPasado.length }
                ].map(item => (
                  <TouchableOpacity key={item.id} onPress={() => setPeriodoGanancia(item.id)} style={{ width: '48%', backgroundColor: periodoGanancia === item.id ? '#0E2417' : '#0B0C10', borderWidth: 1.5, borderColor: periodoGanancia === item.id ? '#22C55E' : BORDE, borderRadius: 12, padding: 10 }}>
                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>{item.titulo}</Text>
                    <Text style={{ color: '#22C55E', fontSize: 18, fontWeight: '900', marginTop: 2 }}>S/ {item.monto.toFixed(2)}</Text>
                    <Text style={{ color: DORADO, fontSize: 10, fontWeight: '700', marginTop: 2 }}>{item.cant} pedidos</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Text style={{ color: DORADO, fontSize: 14, fontWeight: '900', marginBottom: 8 }}>
              DETALLE: {infoPeriodo.titulo.toUpperCase()} (S/ {infoPeriodo.total.toFixed(2)})
            </Text>
            {infoPeriodo.lista.length === 0 ? (
              <View style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, padding: 20, alignItems: 'center' }}>
                <Text style={{ color: '#9CA3AF', fontSize: 13 }}>No tienes ganancias registradas en este periodo.</Text>
              </View>
            ) : (
              infoPeriodo.lista.map(p => (
                <View key={p.id} style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: '#16A34A', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: DORADO, fontWeight: '900', fontSize: 14 }}>{p.numero_pedido}</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2 }}>{new Date(p.creado_en).toLocaleString()}</Text>
                    <Text style={{ color: '#E5E7EB', fontSize: 11, marginTop: 2 }}>{p.perfiles?.nombre_completo || 'Cliente'} • {p.metodo_pago}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: '#22C55E', fontWeight: '900', fontSize: 16 }}>+S/ {gananciaPedido(p).toFixed(2)}</Text>
                    <Text style={{ color: '#86EFAC', fontSize: 10, fontWeight: '700' }}>Ganancia delivery</Text>
                  </View>
                </View>
              ))
            )}
          </View>
                  ) : tab === 'caja' ? (() => {
          const gruposCaja = pedidosEfectivo.reduce((acc, p) => {
            const f = p.creado_en ? new Date(p.creado_en).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'long' }) : 'Sin fecha';
            if (!acc[f]) acc[f] = [];
            acc[f].push(p);
            return acc;
          }, {});
          return (
            <View>
              <View style={{ backgroundColor: TARJETA, borderWidth: 1.5, borderColor: DORADO, borderRadius: 16, padding: 16, marginBottom: 12 }}>
                <Text style={{ color: '#9CA3AF', fontSize: 12, fontWeight: '800' }}>Saldo actual por entregar a caja</Text>
                <Text style={{ color: efectivoPorRendir > 0 ? '#F87171' : '#22C55E', fontSize: 34, fontWeight: '900', marginVertical: 4 }}>
                  S/ {efectivoPorRendir.toFixed(2)}
                </Text>
                <Text style={{ color: '#9CA3AF', fontSize: 11 }}>
                  Cobrado total: S/ {totalCobradoEfectivo.toFixed(2)} · Ya liquidado: S/ {efectivoDescontado.toFixed(2)}
                </Text>
              </View>

              <Text style={{ color: DORADO, fontSize: 14, fontWeight: '900', marginBottom: 8 }}>TRANSACCIONES EN EFECTIVO ({pedidosEfectivo.length})</Text>

              {Object.keys(gruposCaja).length === 0 ? (
                <View style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, padding: 16 }}>
                  <Text style={{ color: '#9CA3AF', fontSize: 14 }}>No tienes cobros en efectivo registrados.</Text>
                </View>
              ) : (
                Object.entries(gruposCaja).map(([fecha, listaDia]) => {
                  const pendienteDia = listaDia.filter(p => p.estado_rider !== 'Liquidado en caja').reduce((acc, p) => acc + Number(p.total || 0), 0);
                  return (
                    <View key={fecha} style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, padding: 14, marginBottom: 10 }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', marginBottom: 6, textTransform: 'capitalize' }}>{fecha}</Text>
                      <View style={{ backgroundColor: '#1F2937', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                        <Text style={{ color: '#D1D5DB', fontSize: 12, fontWeight: '700' }}>Total de efectivo pendiente</Text>
                        <Text style={{ color: pendienteDia > 0 ? '#F87171' : '#22C55E', fontSize: 12, fontWeight: '900' }}>S/ {pendienteDia.toFixed(2)}</Text>
                      </View>
                      {listaDia.map((p, idx) => {
                        const liquidado = p.estado_rider === 'Liquidado en caja';
                        return (
                          <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: idx === 0 ? 0 : 1, borderTopColor: '#1F2937' }}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>{liquidado ? '✅ Liquidado en caja' : '⏳ Por entregar a caja'}</Text>
                              <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2 }}>
                                {p.creado_en ? new Date(p.creado_en).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) : ''} · {p.numero_pedido}
                              </Text>
                            </View>
                            <Text style={{ color: liquidado ? '#22C55E' : DORADO, fontSize: 15, fontWeight: '900' }}>
                              {liquidado ? '✓ ' : ''}S/ {Number(p.total || 0).toFixed(2)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  );
                })
              )}
            </View>
          );
            }) : null}
  {(tab === 'disponibles' || tab === 'en_curso' || tab === 'historial') && (
    (tab === 'disponibles' ? disponibles : tab === 'en_curso' ? enCurso : entregados).length === 0 ? (
    tab === 'en_curso' && disponibles.length > 0 ? (
      <TouchableOpacity
        onPress={() => setTab('disponibles')}
        style={{
          backgroundColor: '#181C24',
          borderWidth: 1.5,
          borderColor: DORADO,
          borderRadius: 18,
          padding: 22,
          alignItems: 'center',
          gap: 10
        }}
      >
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(245, 184, 65, 0.15)', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 22 }}>🛵</Text>
        </View>
        <Text style={{ color: DORADO, fontSize: 15, fontWeight: '900', textAlign: 'center' }}>
          Nuevo pedido disponible para entregar
        </Text>
        <Text style={{ color: '#9CA3AF', fontSize: 12, textAlign: 'center' }}>
          Tienes {disponibles.length} entrega(s) lista(s) para aceptar ahora
        </Text>
        <View style={{ backgroundColor: DORADO, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, marginTop: 4 }}>
          <Text style={{ color: '#000000', fontWeight: '900', fontSize: 12 }}>🔔 VER PEDIDO DISPONIBLE</Text>
        </View>
      </TouchableOpacity>
    ) : (
      <View style={{ backgroundColor: '#181C24', borderWidth: 1, borderColor: '#262C3A', borderRadius: 18, padding: 24, alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 22 }}>✨</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800', textAlign: 'center' }}>
          {tab === 'disponibles'
            ? 'Sin nuevos pedidos por ahora'
            : tab === 'en_curso'
            ? 'Sin entregas activas en ruta'
            : 'Aún no tienes entregas registradas'}
        </Text>
        <Text style={{ color: '#9CA3AF', fontSize: 11, textAlign: 'center' }}>
          Te avisaremos al instante en cuanto entre una nueva entrega
        </Text>
      </View>
    )
  ) : (

                    (tab === 'disponibles' ? disponibles : tab === 'en_curso' ? enCurso : entregados).map(p => {
            const partesDir = String(p.direccion || '').split('|');
            const dirTexto = (partesDir[0] || 'Dirección GPS').trim();
            const notaDir = partesDir.slice(1).join(' · ').trim();
            const matchCoords = dirTexto.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
            const destinoRuta = matchCoords ? `${matchCoords[1]},${matchCoords[2]}` : encodeURIComponent(dirTexto);
            const gBase = ['https:', '', 'www.goo' + 'gle.com', 'maps', 'dir', '?api=1&destination='].join('/');
                        const wBase = ['https:', '', 'wa' + 'ze.com', 'ul'].join('/');
                        const wScheme = 'wa' + 'ze://';
            const linkMaps = gBase + destinoRuta + '&travelmode=driving';
            const linkWaze = matchCoords
              ? wScheme + '?ll=' + matchCoords[1] + ',' + matchCoords[2] + '&navigate=yes'
              : wScheme + '?q=' + destinoRuta + '&navigate=yes';

            const telCli = String(p.perfiles?.telefono || '').replace(/\D/g, '');
            const waUrl = telCli ? 'https://wa.me' + '/' + (telCli.length === 9 ? '51' + telCli : telCli) : '';
            const primerNombreCli = String(p.perfiles?.nombre_completo || 'Cliente').trim().split(/\s+/)[0];
            const itemsPed = Array.isArray(p.pedido_detalles) ? p.pedido_detalles : [];
            const abierto = Boolean(detallesAbiertos[p.id]);
            const esEfectivo = String(p.metodo_pago || '').toLowerCase().includes('efectivo');
            return (
              <View key={p.id} style={{ backgroundColor: TARJETA, borderWidth: 1.5, borderColor: tab === 'en_curso' ? DORADO : BORDE, borderRadius: 20, padding: 16, marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '900', flex: 1, paddingRight: 10 }} numberOfLines={1}>{primerNombreCli}</Text>
                  {tab !== 'historial' && telCli ? (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#0F2417', borderWidth: 1.5, borderColor: '#22C55E', alignItems: 'center', justifyContent: 'center' }} onPress={() => Linking.openURL(`tel:${telCli}`)}>
                        <Text style={{ fontSize: 17 }}>📞</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#0F2417', borderWidth: 1.5, borderColor: '#22C55E', alignItems: 'center', justifyContent: 'center' }} onPress={() => Linking.openURL(waUrl)}>
                        <Text style={{ fontSize: 17 }}>💬</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={{ backgroundColor: '#1E293B', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <Text style={{ color: '#93C5FD', fontSize: 11, fontWeight: '900' }}>{p.estado_rider || p.estado}</Text>
                    </View>
                  )}
                </View>

                <Text style={{ color: '#E5E7EB', fontSize: 13, fontWeight: '600' }}>{p.distrito ? `${p.distrito} · ` : ''}{dirTexto}</Text>
                {!!notaDir && <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 4 }}>{notaDir}</Text>}

                <View style={{ borderTopWidth: 1, borderTopColor: BORDE, marginTop: 12, paddingTop: 12 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 21, fontWeight: '900', letterSpacing: 0.5 }}>{p.numero_pedido}</Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 3 }}>{primerNombreCli}</Text>
                </View>

                <TouchableOpacity
                  style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 8, paddingVertical: 4 }}
                  onPress={() => setDetallesAbiertos(prev => ({ ...prev, [p.id]: !prev[p.id] }))}
                >
                  <Text style={{ color: '#22C55E', fontSize: 13, fontWeight: '900' }}>
                    {itemsPed.length} {itemsPed.length === 1 ? 'producto' : 'productos'} {abierto ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>
                {abierto && (
                  <View style={{ backgroundColor: '#0B0C10', borderRadius: 12, padding: 10, marginTop: 4, borderWidth: 1, borderColor: BORDE }}>
                    {itemsPed.length === 0 ? (
                      <Text style={{ color: '#9CA3AF', fontSize: 12 }}>Sin detalle de ítems registrado.</Text>
                    ) : itemsPed.map((it, idx) => (
                      <Text key={it.id || idx} style={{ color: '#E5E7EB', fontSize: 12, marginBottom: idx === itemsPed.length - 1 ? 0 : 4 }}>
                        • {it.cantidad || 1}x {it.nombre_producto || it.producto_nombre || it.nombre || 'Producto'}
                      </Text>
                    ))}
                  </View>
                )}
                <View style={{ borderTopWidth: 1, borderTopColor: BORDE, marginTop: 10, paddingTop: 12 }}>
                  <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>Pago</Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <Text style={{ color: '#E5E7EB', fontSize: 13 }}>{esEfectivo ? 'Cobro en efectivo' : `Pagado (${p.metodo_pago || 'En línea'})`}</Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>S/ {Number(p.total || 0).toFixed(2)}</Text>
                  </View>
                  {Number(p.propina || 0) > 0 && (
                    <View style={{ marginTop: 8, backgroundColor: '#422006', borderWidth: 1, borderColor: DORADO, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: '#FDE047', fontSize: 11, fontWeight: '900' }}>🎁 PROPINA DEL CLIENTE (100% TUYA)</Text>
                      <Text style={{ color: DORADO, fontSize: 13, fontWeight: '900' }}>+ {MONEDA_SIMBOLO} {Number(p.propina).toFixed(2)}</Text>
                    </View>
                  )}

                  {esEfectivo && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, backgroundColor: '#14241B', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#22C55E' }}>
                      <Text style={{ fontSize: 18 }}>✅</Text>
                      <View>
                        <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>Pago total · Cobra en efectivo</Text>
                        <Text style={{ color: DORADO, fontSize: 20, fontWeight: '900', marginTop: 1 }}>S/ {Number(p.total || 0).toFixed(2)}</Text>
                      </View>
                    </View>
                  )}
                </View>

                {tab !== 'historial' && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                    <TouchableOpacity style={{ flex: 1, backgroundColor: '#1F2937', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }} onPress={() => Linking.openURL(linkMaps)}>
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>🗺️ GOOGLE MAPS</Text>
                    </TouchableOpacity>
        <TouchableOpacity
  style={{ flex: 1, backgroundColor: '#1F2937', borderRadius: 12, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => {
                  const m = String(p.direccion || '').match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
                  const dir = encodeURIComponent(String(p.direccion || '').split('|')[0].trim());
                  const dom = ['w','a','z','e','.','c','o','m'].join('');
                  const u = m
                    ? 'https://' + dom + '/ul?ll=' + m[1] + '%2C' + m[2] + '&navigate=yes'
                    : 'https://' + dom + '/ul?q=' + dir + '&navigate=yes';
                  Linking.openURL(u);
                }}
>
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
    <View style={{ width: 20, height: 20, borderRadius: 5, backgroundColor: '#33CCFF', alignItems: 'center', justifyContent: 'center' }}>
  <View style={{ width: 12, height: 10, borderRadius: 6, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#000000', alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ flexDirection: 'row', gap: 3 }}>
      <View style={{ width: 2, height: 2, borderRadius: 1, backgroundColor: '#000000' }} />
      <View style={{ width: 2, height: 2, borderRadius: 1, backgroundColor: '#000000' }} />
    </View>
  </View>
  <View style={{ flexDirection: 'row', gap: 3, marginTop: -2 }}>
    <View style={{ width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: '#000000' }} />
    <View style={{ width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: '#000000' }} />
  </View>
</View>

    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>WAZE</Text>
  </View>
</TouchableOpacity>
</View>
)}
                            {tab === 'disponibles' && (
              <TouchableOpacity
                style={{ backgroundColor: DORADO, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 12 }}
                onPress={() => aceptarPedido(p)}
              >
                <Text style={{ color: '#000000', fontSize: 15, fontWeight: '900' }}>✅ ACEPTAR PEDIDO</Text>
              </TouchableOpacity>
            )}
            {tab === 'en_curso' && (
              <View style={{ gap: 8, marginTop: 12 }}>
                {p.estado !== 'En camino' ? (
                  <TouchableOpacity
                    style={{ backgroundColor: '#FFFFFF', borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}
                    onPress={() => recogerPedido(p)}
                  >
                    <Text style={{ color: '#000000', fontSize: 15, fontWeight: '900' }}>🛵 PEDIDO RECOGIDO (En camino)</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <TouchableOpacity
                      style={{ backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#38BDF8', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                      onPress={() => avisarEnPuerta(p)}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>📍 Avisar en puerta (Timbrar)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{ backgroundColor: p.recibido_cliente ? '#16A34A' : '#334155', borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}
                      onPress={() => finalizarEntrega(p)}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
                        {p.recibido_cliente ? '✅ Confirmar entrega finalizada' : '⏳ Esperando confirmación del cliente'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}

              </View>
                                    );
          })
        )
      )}
        
      </ScrollView>
          )
        )}
    </SafeAreaView>
  );
}
