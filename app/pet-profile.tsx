import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable, Modal, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { Btn, Field, Chip } from '../components/UI';
import DateField from '../components/DateField';
import PetAvatar from '../components/PetAvatar';
import { C, R, shadow } from '../constants/theme';
import { fmt } from '../utils/health';

export default function PetProfileScreen() {
  const ins = useSafeAreaInsets();
  const router = useRouter();
  const { activePet, updatePet } = useApp();
  const [adding, setAdding] = useState(false);
  const [kg, setKg] = useState('');
  const [date, setDate] = useState(fmt(new Date()));
  if (!activePet) return null;

  const all = [...(activePet.weights || [])].sort((a, b) => a.date.localeCompare(b.date));
  const recent = all.slice(-8);
  const latest = all[all.length - 1];
  const prev = all[all.length - 2];
  const diff = latest && prev ? latest.kg - prev.kg : 0;
  const min = Math.min(...recent.map((w) => w.kg)), max = Math.max(...recent.map((w) => w.kg));

  const save = async () => {
    const v = parseFloat(kg.replace(',', '.'));
    if (!isFinite(v) || v <= 0 || v > 120) return Alert.alert('Check the weight', 'Enter a weight in kg between 0.1 and 120.');
    await updatePet({ ...activePet, weights: [...(activePet.weights || []), { id: Date.now().toString(), date, kg: Math.round(v * 10) / 10 }] });
    setKg(''); setDate(fmt(new Date())); setAdding(false);
  };
  const del = (id: string) =>
    Alert.alert('Delete this entry?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => updatePet({ ...activePet, weights: (activePet.weights || []).filter((w) => w.id !== id) }) },
    ]);

  return (
    <ScrollView contentContainerStyle={[s.body, { paddingTop: ins.top + 12, paddingBottom: ins.bottom + 24 }]}>
      <Pressable onPress={() => router.back()} hitSlop={10} style={{ minHeight: 40, justifyContent: 'center' }}><Text style={s.back}>← Back</Text></Pressable>
      <View style={s.hero}>
        <PetAvatar emo={activePet.emo} photo={activePet.photo} size={110} />
        <Text style={s.h1}>{activePet.name}</Text>
        <Text style={s.sub}>{activePet.breed} · {activePet.species}</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Chip t={activePet.vax ? '✓ Vaccinated' : 'Vaccines pending'} red={!activePet.vax} />
          {activePet.allergy && activePet.allergy !== 'None' ? <Chip t={`⚠ ${activePet.allergy}`} red /> : null}
        </View>
      </View>

      <View style={[s.card, shadow]}>
        <View style={s.rowBetween}>
          <View>
            <Text style={s.label}>CURRENT WEIGHT</Text>
            <Text style={s.big}>{latest ? `${latest.kg} kg` : '—'}</Text>
          </View>
          {latest && prev ? (
            <Text style={[s.trend, { color: Math.abs(diff) < 0.05 ? C.ink2 : diff > 0 ? '#b45309' : C.pri }]}>
              {Math.abs(diff) < 0.05 ? '＝ no change' : `${diff > 0 ? '▲' : '▼'} ${Math.abs(diff).toFixed(1)} kg`}
            </Text>
          ) : null}
        </View>

        {recent.length > 1 && (
          <View style={s.chart}>
            {recent.map((w) => (
              <View key={w.id} style={s.barCol}>
                <Text style={s.barVal}>{w.kg}</Text>
                <View style={[s.bar, { height: 16 + (max === min ? 40 : ((w.kg - min) / (max - min)) * 80) }]} />
                <Text style={s.barDate}>{w.date.slice(5)}</Text>
              </View>
            ))}
          </View>
        )}
        <Btn kind="tint" t="＋ Log weight" onPress={() => setAdding(true)} />
      </View>

      {[...all].reverse().map((w) => (
        <View key={w.id} style={[s.entry, shadow]}>
          <Text style={s.entryKg}>{w.kg} kg</Text>
          <Text style={s.sub}>{w.date}</Text>
          <Pressable onPress={() => del(w.id)} hitSlop={12} style={{ marginLeft: 'auto' }}><Text style={{ color: C.ink2 }}>✕</Text></Pressable>
        </View>
      ))}

      <Modal visible={adding} animationType="slide" transparent onRequestClose={() => setAdding(false)}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.h2}>Log weight</Text>
            <Field label="Weight (kg)" placeholder="e.g. 12.4" value={kg} onChangeText={setKg} keyboardType="decimal-pad" />
            <DateField label="Date" value={date} onChange={setDate} maximumDate={new Date()} />
            <Btn kind="tint" t="Save" onPress={save} />
            <Btn kind="out" t="Cancel" onPress={() => setAdding(false)} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 16, gap: 14, backgroundColor: C.bg, flexGrow: 1 },
  back: { color: C.pri, fontWeight: '800', fontSize: 14 },
  hero: { alignItems: 'center', gap: 8 },
  h1: { fontSize: 28, fontWeight: '900', color: C.ink, letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '800', color: C.ink },
  sub: { fontSize: 13, color: C.ink2 },
  card: { backgroundColor: C.card, borderRadius: R.card, padding: 18, gap: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 10, fontWeight: '800', color: C.ink2, letterSpacing: 0.8 },
  big: { fontSize: 32, fontWeight: '900', color: C.ink },
  trend: { fontSize: 14, fontWeight: '800' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', minHeight: 140, paddingTop: 8 },
  barCol: { alignItems: 'center', gap: 4, flex: 1 },
  bar: { width: 18, borderRadius: 9, backgroundColor: C.accent },
  barVal: { fontSize: 10, fontWeight: '800', color: C.ink },
  barDate: { fontSize: 9, color: C.ink2 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 16, padding: 14 },
  entryKg: { fontSize: 16, fontWeight: '800', color: C.ink },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 14 },
});
