import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable, Modal, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';
import { Btn, Field } from '../../components/UI';
import DateField from '../../components/DateField';
import { scheduleRecordReminders, cancelReminders } from '../../utils/reminders';
import PetAvatar from '../../components/PetAvatar';
import { C, R, shadow, AMBER } from '../../constants/theme';
import { HealthRecord, Status, parseDate, fmt, addMonths, daysUntil, statusOf, dueLabel, healthSummary } from '../../utils/health';

const QUICK = ['Rabies', 'DHPP', 'Bordetella', 'FVRCP', 'Deworming', 'Flea & tick'];
const TONE: Record<Status, { bg: string; ink: string; bar: string }> = {
  overdue: { bg: C.redBg, ink: C.redInk, bar: C.red },
  soon: { bg: AMBER.bg, ink: AMBER.ink, bar: AMBER.line },
  ok: { bg: C.mint, ink: C.pri, bar: C.accent },
};

export default function HealthScreen() {
  const ins = useSafeAreaInsets();
  const { pets, activePet, setActivePet, updatePet } = useApp();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [given, setGiven] = useState(fmt(new Date()));
  const [due, setDue] = useState('');

  if (!activePet) return <View style={s.empty}><Text style={s.sub}>Register a pet to start a health passport.</Text></View>;

  const records = [...(activePet.records || [])].sort((a, b) => daysUntil(a.due) - daysUntil(b.due));
  const sum = healthSummary(records);
  const headline: Status = sum.overdue ? 'overdue' : sum.soon ? 'soon' : 'ok';
  const headTxt = !records.length ? 'No records yet' : sum.overdue ? `${sum.overdue} overdue` : sum.soon ? `${sum.soon} due soon` : 'All up to date';

  // The pet's "vaccinated" badge follows its records automatically.
  const save = (next: HealthRecord[]) =>
    updatePet({ ...activePet, records: next, vax: next.length ? !next.some((r) => statusOf(r.due) === 'overdue') : activePet.vax });

  const setDueIn = (months: number) => {
    const g = parseDate(given);
    if (g) setDue(fmt(addMonths(g, months)));
  };

  const submit = async () => {
    const g = parseDate(given), d = parseDate(due);
    if (!name.trim()) return Alert.alert('Missing name', 'Pick a vaccine or type its name.');
    if (!g) return Alert.alert('Check the date given', 'Use the format YYYY-MM-DD.');
    if (!d) return Alert.alert('Check the due date', 'Use YYYY-MM-DD, or tap a quick option.');
    if (d < g) return Alert.alert('Due date is before the date given', 'The next due date must be after the vaccination.');
    const notifIds = await scheduleRecordReminders(activePet.name, name.trim(), due);
    await save([...(activePet.records || []), { id: Date.now().toString(), name: name.trim(), given, due, notifIds }]);
    setName(''); setDue(''); setGiven(fmt(new Date())); setAdding(false);
  };

  const remove = (r: HealthRecord) =>
    Alert.alert(`Delete ${r.name}?`, 'This record will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await cancelReminders(r.notifIds); save((activePet.records || []).filter((x) => x.id !== r.id)); } },
    ]);

  return (
    <ScrollView contentContainerStyle={[s.body, { paddingTop: ins.top + 16 }]}>
      <Text style={s.sub}>Health passport</Text>
      <Text style={s.h1}>{activePet.name}'s records</Text>

      {pets.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {pets.map((p) => (
            <Pressable key={p.id} onPress={() => setActivePet(p.id)} style={[s.petPill, p.id === activePet.id && { borderColor: C.pri, borderWidth: 2 }]}>
              <PetAvatar emo={p.emo} photo={p.photo} size={30} ring={false} />
              <Text style={s.petPillTxt}>{p.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <View style={[s.summary, shadow, { backgroundColor: TONE[headline].bg }]}>
        <Text style={[s.headline, { color: TONE[headline].ink }]}>{headline === 'ok' && records.length ? '✓ ' : ''}{headTxt}</Text>
        <View style={s.counts}>
          {([['overdue', 'Overdue'], ['soon', 'Due soon'], ['ok', 'Up to date']] as [Status, string][]).map(([k, label]) => (
            <View key={k} style={s.count}><Text style={[s.countN, { color: TONE[k].ink }]}>{sum[k]}</Text><Text style={s.countL}>{label}</Text></View>
          ))}
        </View>
      </View>

      <Btn kind="tint" t="＋ Add vaccine or treatment" onPress={() => setAdding(true)} />

      {records.map((r) => {
        const st = statusOf(r.due);
        return (
          <View key={r.id} style={[s.rec, shadow, { borderLeftColor: TONE[st].bar }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.recName}>{r.name}</Text>
              <Text style={s.recSub}>Given {r.given} · Next {r.due}</Text>
              <View style={[s.pill, { backgroundColor: TONE[st].bg }]}><Text style={[s.pillTxt, { color: TONE[st].ink }]}>{dueLabel(r.due)}</Text></View>
            </View>
            <Pressable onPress={() => remove(r)} hitSlop={12} style={s.del}><Text style={{ fontSize: 16, color: C.ink2 }}>✕</Text></Pressable>
          </View>
        );
      })}
      {!records.length && <Text style={[s.sub, { textAlign: 'center', marginTop: 8 }]}>Add {activePet.name}'s vaccines to get due-date reminders and keep the ID card's vaccination badge accurate.</Text>}

      <Modal visible={adding} animationType="slide" transparent onRequestClose={() => setAdding(false)}>
        <View style={s.overlay}>
          <ScrollView contentContainerStyle={s.sheet} keyboardShouldPersistTaps="handled">
            <Text style={s.h2}>Add record</Text>
            <View style={s.wrap}>
              {QUICK.map((q) => (
                <Pressable key={q} onPress={() => setName(q)} style={[s.q, name === q && { backgroundColor: C.pri, borderColor: C.pri }]}>
                  <Text style={[s.qTxt, name === q && { color: '#fff' }]}>{q}</Text>
                </Pressable>
              ))}
            </View>
            <Field label="Name" placeholder="Or type a name" value={name} onChangeText={setName} />
            <DateField label="Date given" value={given} onChange={setGiven} maximumDate={new Date()} />
            <DateField label="Next due" placeholder="Pick or use a quick option" value={due} onChange={setDue} minimumDate={parseDate(given) || undefined} />
            <View style={s.wrap}>
              {[[6, '+6 months'], [12, '+1 year'], [36, '+3 years']].map(([m, l]) => (
                <Pressable key={l as string} onPress={() => setDueIn(m as number)} style={s.q}><Text style={s.qTxt}>{l}</Text></Pressable>
              ))}
            </View>
            <Btn kind="tint" t="Save record" onPress={submit} />
            <Btn kind="out" t="Cancel" onPress={() => setAdding(false)} />
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 16, gap: 14, backgroundColor: C.bg, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, padding: 24 },
  h1: { fontSize: 28, fontWeight: '900', color: C.ink, letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '800', color: C.ink },
  sub: { fontSize: 14, lineHeight: 20, color: C.ink2 },
  petPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 8, borderRadius: R.pill },
  petPillTxt: { fontWeight: '800', color: C.ink },
  summary: { borderRadius: R.card, padding: 18, gap: 14 },
  headline: { fontSize: 22, fontWeight: '900' },
  counts: { flexDirection: 'row', justifyContent: 'space-between' },
  count: { alignItems: 'center', flex: 1 },
  countN: { fontSize: 26, fontWeight: '900' },
  countL: { fontSize: 11, fontWeight: '700', color: C.ink2 },
  rec: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 20, borderLeftWidth: 6, padding: 16, gap: 8 },
  recName: { fontSize: 16, fontWeight: '800', color: C.ink },
  recSub: { fontSize: 12, color: C.ink2 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.pill },
  pillTxt: { fontSize: 11, fontWeight: '800' },
  del: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  q: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card },
  qTxt: { fontSize: 13, fontWeight: '800', color: C.ink },
});
