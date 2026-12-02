import React, { useState, useEffect, useRef } from 'react';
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
  }, [rider?.id]);

  async function cargarTodo() {
    try {
      const [peds, perfs, cfg] = await Promise.all([
        api('pedidos?select=*,perfiles(nombre_completo,telefono),pedido_detalles(*)&order=creado_en.desc&limit=120'),
        api(`perfiles?select=puntos&id=eq.${rider.id}&limit=1`),
        api('configuracion_pagos?select=titular&limit=1')
      ]);
      const lista = Array.isArray(peds) ? peds : [];
      const disp = lista.filter(p => p.tipo_entrega === 'DELIVERY' && p.estado === 'Listo' && !p.rider_id);
      if (idsDisponiblesRef.current === null) {
        idsDisponiblesRef.current = new Set(disp.map(d => d.id));
      } else {
        const nuevos = disp.filter(d => !idsDisponiblesRef.current.has(d.id));
        idsDisponiblesRef.current = new Set(disp.map(d => d.id));
        if (nuevos.length > 0 && sonidoOn) sonarAlertaRider();
      }
      setPedidos(lista);
      if (Array.isArray(perfs) && perfs.length > 0) setPuntos(Number(perfs.at(0).puntos || 0));
      if (Array.isArray(cfg) && cfg.length > 0) {
        const partes = String(cfg.at(0).titular || '').split('||DEL:');
        if (partes.length > 1) {
          const ptsCfg = partes.at(1).split('|').at(5);
          if (ptsCfg !== undefined) setPuntosPorEntrega(Number(ptsCfg));
        }
      }
    } catch (e) {}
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
            setIdxFrase(Math.floor(Math.random() * 3));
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
        estado: 'En camino',
        estado_rider: 'En camino'
      });
      await cargarTodo();
      setTab('en_curso');
      setAviso({ t: 'Pedido aceptado', m: `Ahora estás llevando el pedido ${ped.numero_pedido}.` });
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
    const fraseActual = FRASES_RIDER[idxFrase % FRASES_RIDER.length];
    const primerNombre = String(rider.nombre_completo || rider.nombre || 'RIDER').trim().split(' ')[0].toUpperCase();
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#09090B', paddingTop: Platform.OS === 'android' ? 28 : 0 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', padding: 20, paddingTop: 22, paddingBottom: 24 }}>
          <View style={{ alignItems: 'center' }}>
            <Image source={LOGO_RIDERS} style={{ width: 120, height: 120, borderRadius: 28, borderWidth: 2, borderColor: DORADO }} />
            <Text style={{ color: DORADO, fontSize: 13, fontWeight: '900', letterSpacing: 1.5, marginTop: 10 }}>EL SAZÓN ORIENTAL</Text>
            <View style={{ height: 3, width: 90, backgroundColor: ROJO, borderRadius: 2, marginTop: 4 }} />
          </View>

          <View style={{ alignItems: 'center', marginVertical: 12 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '900', textAlign: 'center', letterSpacing: 0.5 }}>¡BUENA RUTA,</Text>
            <Text style={{ color: DORADO, fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 2 }}>{primerNombre}!</Text>
            <View style={{ height: 4, width: 130, backgroundColor: ROJO, borderRadius: 2, marginTop: 6 }} />
          </View>

          <View style={{ backgroundColor: '#141417', borderWidth: 1.5, borderColor: ROJO, borderRadius: 20, padding: 18 }}>
            <Text style={{ color: '#F3F4F6', fontSize: 15, fontWeight: '700', textAlign: 'center', lineHeight: 22 }}>
              📣 {fraseActual.texto}
            </Text>
            <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900', textAlign: 'center', marginTop: 10 }}>
              {fraseActual.destacado}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 }}>
              {[0, 1, 2].map((i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => setIdxFrase(i)}
                  style={{ width: i === idxFrase ? 18 : 8, height: 8, borderRadius: 4, backgroundColor: i === idxFrase ? '#EF4444' : '#4B5563' }}
                />
              ))}
            </View>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 16, paddingHorizontal: 4 }}>
            <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#1F1215', borderWidth: 1.5, borderColor: '#EF4444', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                <Text style={{ fontSize: 20 }}>🪖</Text>
              </View>
              <Text style={{ color: '#E5E7EB', fontSize: 11, fontWeight: '800', textAlign: 'center' }}>Usa siempre{'\n'}tu casco</Text>
            </View>
            <View style={{ width: 1, backgroundColor: '#27272A' }} />
            <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#1F1215', borderWidth: 1.5, borderColor: '#EF4444', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                <Text style={{ fontSize: 20 }}>⏱️</Text>
              </View>
              <Text style={{ color: '#E5E7EB', fontSize: 11, fontWeight: '800', textAlign: 'center' }}>Respeta los{'\n'}límites</Text>
            </View>
            <View style={{ width: 1, backgroundColor: '#27272A' }} />
            <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4 }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#1F1215', borderWidth: 1.5, borderColor: '#EF4444', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                <Text style={{ fontSize: 20 }}>🛡️</Text>
              </View>
              <Text style={{ color: '#E5E7EB', fontSize: 11, fontWeight: '800', textAlign: 'center' }}>Tu seguridad{'\n'}es primero</Text>
            </View>
          </View>

          <TouchableOpacity
            style={{ backgroundColor: ROJO, borderRadius: 16, paddingVertical: 16, alignItems: 'center', borderWidth: 1.5, borderColor: '#F87171' }}
            onPress={() => setMostrarBienvenida(false)}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.8 }}>🚀 ¡LISTO PARA RODAR!  ›</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
                    }
            
  const disponibles = pedidos.filter(p => p.tipo_entrega === 'DELIVERY' && p.estado === 'Listo' && !p.rider_id);
  const enCurso = pedidos.filter(p => p.rider_id === rider.id && p.estado !== 'Completado' && p.estado !== 'Cancelado');
  const entregados = pedidos.filter(p => p.rider_id === rider.id && p.estado === 'Completado');
  const efectivoPorRendir = entregados.filter(p => p.metodo_pago === 'Efectivo' && p.estado_rider !== 'Liquidado en caja').reduce((a, p) => a + Number(p.total || 0), 0);

  const ahoraLima = new Date(Date.now() - 5 * 3600 * 1000);
  const inicioHoyUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), ahoraLima.getUTCDate()) + 5 * 3600 * 1000;
  const msDia = 24 * 3600 * 1000;
  const inicioAyerUtc = inicioHoyUtc - msDia;
  const diaSemana = ahoraLima.getUTCDay() === 0 ? 6 : ahoraLima.getUTCDay() - 1;
  const inicioSemanaUtc = inicioHoyUtc - diaSemana * msDia;
  const inicioSemanaPasadaUtc = inicioSemanaUtc - 7 * msDia;
  const inicioMesUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), 1) + 5 * 3600 * 1000;
  const inicioMesPasadoUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth() - 1, 1) + 5 * 3600 * 1000;

  const gananciaPedido = (p) => Number(p.costo_delivery || 0);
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

  return (
    <Safe
