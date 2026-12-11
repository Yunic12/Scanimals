import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable, Modal, Alert, Share } from 'react-native';
import { tagUrl } from '../../utils/tagUrl';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useApp, Pet } from '../../context/AppContext';
import Pass from '../../components/Pass';
import { Btn, Chip, Field } from '../../components/UI';
import OnboardingModal from '../../components/OnboardingModal';
import PetAvatar, { pickPetPhoto } from '../../components/PetAvatar';
import { C, R, shadow, AMBER } from '../../constants/theme';
import { statusOf, daysUntil, dueLabel } from '../../utils/health';
import { completeness, StepKey } from '../../utils/completeness';

export default function HomeScreen() {
  const ins = useSafeAreaInsets();
  const router = useRouter();
  const { owner, pets, activePet, lost, setLost, setActivePet, addPet, updatePet, removePet, logout } = useApp();
  const [draft, setDraft] = useState<Pet | null>(null);
  const [showEditOwner, setShowEditOwner] = useState(false);
  const [showAddPet, setShowAddPet] = useState(false);

  // New Pet Form State
  const [petName, setPetName] = useState('');
  const [species, setSpecies] = useState('Dog');
  const [breed, setBreed] = useState('');
  const [chip, setChip] = useState('');
  const [emoji, setEmoji] = useState('🐕');

  const handleAddPetSubmit = async () => {
    if (!petName.trim()) return;
    const ok = await addPet({
      name: petName,
      emo: emoji,
      species,
      breed: breed || 'Mixed Breed',
      allergy: 'None',
      chip: chip || Math.floor(100000000000 + Math.random() * 900000000000).toString(),
      vax: true,
    });
    if (!ok) {
      Alert.alert('Microchip already registered', 'That microchip number belongs to another pet. Check the number and try again.');
      return;
    }
    setPetName('');
    setBreed('');
    setChip('');
    setShowAddPet(false);
  };

  const saveDraft = async () => {
    if (!draft || !draft.name.trim()) return;
    await updatePet({ ...draft, name: draft.name.trim() });
    setDraft(null);
  };

  const confirmDelete = () => {
    if (!draft) return;
    Alert.alert(`Remove ${draft.name}?`, 'This deletes the pet and its QR tag from your account.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const ok = await removePet(draft.id);
          if (!ok) Alert.alert('Keep at least one pet', 'Your account needs one registered pet.');
          else setDraft(null);
        },
      },
    ]);
  };

  const comp = activePet ? completeness(activePet, owner) : null;
  const goStep = (k: StepKey) => {
    if (k === 'photo' || k === 'notes') setDraft(activePet);
    else if (k === 'vax') router.push('/(tabs)/health');
    else if (k === 'phone') router.push('/(tabs)/profile');
    else router.push('/pet-profile');
  };

  const reminders = pets
    .flatMap((p) => (p.records || []).filter((r) => statusOf(r.due) !== 'ok').map((r) => ({ pet: p, r })))
    .sort((a, b) => daysUntil(a.r.due) - daysUntil(b.r.due))
    .slice(0, 3);

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)');
  };

  return (
    <ScrollView contentContainerStyle={[s.body, { paddingTop: ins.top + 16 }]}>
      {/* Header */}
      <View style={s.rowBetween}>
        <View>
          <Text style={s.sub}>Scanimals Home</Text>
          <Text style={s.h1}>{owner?.name || 'Pet Owner'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Pressable onPress={() => setShowEditOwner(true)}>
            <Chip t={lost ? '🚨 LOST MODE' : '🟢 SAFE'} red={lost} />
          </Pressable>
        </View>
      </View>

      {/* Owner Detail Banner */}
      <View style={s.ownerCard}>
        <View style={s.rowBetween}>
          <Text style={s.ownerTitle}>Owner Identity</Text>
          <Pressable onPress={() => setShowEditOwner(true)}>
            <Text style={s.editLink}>Edit Info ✏️</Text>
          </Pressable>
        </View>
        <View style={s.ownerGrid}>
          <Text style={s.ownerDetail}>Age: <Text style={s.bold}>{owner?.age || '26'}</Text></Text>
          <Text style={s.ownerDetail}>Sex: <Text style={s.bold}>{owner?.sex || 'Female'}</Text></Text>
          <Text style={s.ownerDetail}>DOB: <Text style={s.bold}>{owner?.birthday || '1998-05-14'}</Text></Text>
          <Text style={s.ownerDetail}>My Posts: <Text style={s.bold}>3 Clips</Text></Text>
        </View>
      </View>

      {reminders.length > 0 && (
        <Pressable style={[s.reminder, shadow]} onPress={() => router.push('/(tabs)/health')}>
          <Text style={s.reminderTitle}>💉 Health reminders</Text>
          {reminders.map(({ pet, r }) => (
            <Text key={pet.id + r.id} style={[s.reminderRow, statusOf(r.due) === 'overdue' && { color: C.redInk }]}>
              {pet.name} · {r.name} — {dueLabel(r.due)}
            </Text>
          ))}
          <Text style={s.editLink}>Open health passport →</Text>
        </Pressable>
      )}

      {/* Active Digital Pet Pass */}
      {activePet ? <Pass p={{ ...activePet, owner: owner?.name || 'Owner' }} /> : null}
      {activePet ? <Btn kind="out" t={`✏️ Edit ${activePet.name}'s details`} onPress={() => setDraft(activePet)} /> : null}
      {activePet ? <Btn kind="out" t="🔗 Share tag link" onPress={() => Share.share({ message: `Scan to help if you find ${activePet.name}: ${tagUrl(activePet.chip)}` })} /> : null}
      {activePet ? <Btn kind="out" t="👀 Preview finder view" onPress={() => router.push({ pathname: '/finder-view', params: { chip: activePet.chip } })} /> : null}

      {comp && comp.pct < 100 && activePet && (
        <View style={[s.card, shadow]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={s.h2}>Complete {activePet.name}'s ID</Text>
            <Text style={s.pctTxt}>{comp.pct}%</Text>
          </View>
          <View style={s.track}><View style={[s.fill, { width: `${comp.pct}%` }]} /></View>
          {comp.todo.slice(0, 3).map((st) => (
            <Pressable key={st.key} style={s.stepRow} onPress={() => goStep(st.key)}>
              <Text style={s.stepTxt}>○ {st.label}</Text>
              <Text style={s.editLink}>Do it →</Text>
            </Pressable>
          ))}
        </View>
      )}

      {activePet ? <Btn kind="out" t={`🐾 ${activePet.name}'s profile & weight`} onPress={() => router.push('/pet-profile')} /> : null}

      {/* Registered Pets Row */}
      <View style={s.rowBetween}>
        <Text style={s.h2}>Registered Pets ({pets.length})</Text>
        <Pressable style={s.addPetBtn} onPress={() => setShowAddPet(true)}>
          <Text style={s.addPetTxt}>+ Add Pet</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {pets.map((p) => (
          <Pressable key={p.id} onPress={() => setActivePet(p.id)} style={[s.petChipCard, p.id === activePet?.id && { borderColor: C.pri, borderWidth: 2 }]}>
            <PetAvatar emo={p.emo} photo={p.photo} size={40} />
            <View>
              <Text style={s.petChipName}>{p.name}</Text>
              <Text style={s.petChipSub}>{p.breed}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {/* Lost / Safety Status Toggle */}
      {lost ? (
        <View style={s.lostCard}>
          <Text style={s.lostTitle}>● LOST ALERT BROADCAST ACTIVE</Text>
          <Text style={s.lostSub}>Community radar active. Scans of your QR tag will transmit pings.</Text>
          <Btn kind="tint" t="Mark Pet as Found" onPress={() => setLost(false)} />
        </View>
      ) : (
        <View style={s.card}>
          <Text style={s.h2}>Safety Relay</Text>
          <Text style={s.sub}>All protection protocols active. Digital QR ID linked to SafeNet relay.</Text>
          <Btn kind="red" t={`🚨 Report ${activePet?.name || 'Pet'} Lost`} onPress={() => setLost(true)} />
        </View>
      )}

      {/* Logout Action Button */}
      <Pressable style={s.logoutBtn} onPress={handleLogout}>
        <Text style={s.logoutTxt}>🚪 Log Out of Account</Text>
      </Pressable>

      <Modal visible={!!draft} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <ScrollView contentContainerStyle={s.modalCard} keyboardShouldPersistTaps="handled">
            <Text style={s.h2}>Edit {draft?.name}</Text>
            {draft && (
              <View style={{ alignItems: 'center', gap: 10 }}>
                <PetAvatar emo={draft.emo} photo={draft.photo} size={96} />
                <Pressable
                  hitSlop={10}
                  onPress={async () => {
                    try {
                      const uri = await pickPetPhoto(draft.id);
                      if (uri) setDraft({ ...draft, photo: uri });
                    } catch {
                      Alert.alert('Could not open photos', 'Allow photo access in your phone settings and try again.');
                    }
                  }}
                >
                  <Text style={s.editLink}>📷 {draft.photo ? 'Change photo' : 'Add a photo'}</Text>
                </Pressable>
              </View>
            )}
            <Field label="Pet Name" value={draft?.name ?? ''} onChangeText={(v: string) => draft && setDraft({ ...draft, name: v })} />
            <Field label="Breed" value={draft?.breed ?? ''} onChangeText={(v: string) => draft && setDraft({ ...draft, breed: v })} />
            <Field label="Allergies / medical notes (shown to finders)" placeholder="e.g. Allergic to chicken" value={draft?.allergy === 'None' ? '' : draft?.allergy ?? ''} onChangeText={(v: string) => draft && setDraft({ ...draft, allergy: v })} />
            <Pressable onPress={() => draft && setDraft({ ...draft, vax: !draft.vax })} style={[s.vaxRow, draft?.vax && { backgroundColor: C.mint, borderColor: C.pri }]}>
              <Text style={s.vaxTxt}>{draft?.vax ? '✓ Vaccinations up to date' : '○ Vaccinations pending'}</Text>
              <Text style={s.editLink}>Tap to change</Text>
            </Pressable>
            <Btn kind="tint" t="Save changes" onPress={saveDraft} />
            <Btn kind="out" t="Cancel" onPress={() => setDraft(null)} />
            <Pressable onPress={confirmDelete} style={{ alignItems: 'center', minHeight: 44, justifyContent: 'center' }}>
              <Text style={s.logoutTxt}>Remove this pet</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* Edit Owner Modal */}
      <OnboardingModal visible={showEditOwner} onClose={() => setShowEditOwner(false)} />

      {/* Add New Pet Modal */}
      <Modal visible={showAddPet} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Text style={s.h2}>Add New Pet</Text>
            <Field label="Pet Name" placeholder="e.g. Milo" value={petName} onChangeText={setPetName} />
            <Field label="Breed" placeholder="e.g. Beagle / Domestic" value={breed} onChangeText={setBreed} />
            <Field label="Microchip Number" placeholder="Auto-generated if empty" value={chip} onChangeText={setChip} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Btn kind="out" t="Cancel" onPress={() => setShowAddPet(false)} />
              <Btn kind="tint" t="Save Pet" onPress={handleAddPetSubmit} />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 16, gap: 14, backgroundColor: C.bg, flexGrow: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { fontSize: 28, fontWeight: '900', color: C.ink, letterSpacing: -0.3 },
  h2: { fontSize: 18, fontWeight: '700', color: C.ink },
  sub: { fontSize: 14, color: C.ink2 },
  ownerCard: { backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 10, ...shadow },
  ownerTitle: { fontWeight: '700', fontSize: 14, color: C.ink },
  editLink: { fontSize: 12, color: C.pri, fontWeight: '700' },
  ownerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  ownerDetail: { fontSize: 12, color: C.ink2 },
  bold: { fontWeight: '700', color: C.ink },
  addPetBtn: { backgroundColor: C.mint, paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.pill },
  addPetTxt: { fontSize: 12, fontWeight: '700', color: C.ink },
  petChipCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, padding: 12, borderRadius: 20, minWidth: 140 },
  petChipName: { fontSize: 13, fontWeight: '700', color: C.ink },
  petChipSub: { fontSize: 10, color: C.ink2 },
  card: { backgroundColor: C.card, borderRadius: R.card, padding: 18, gap: 10, ...shadow },
  lostCard: { backgroundColor: C.redBg, borderWidth: 2, borderColor: C.red, borderRadius: R.card, padding: 18, gap: 10 },
  lostTitle: { color: C.redInk, fontWeight: '800', fontSize: 13 },
  lostSub: { color: C.redInk, fontSize: 12 },
  logoutBtn: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: R.pill, minHeight: 52, justifyContent: 'center', padding: 14, alignItems: 'center', marginTop: 4, marginBottom: 20 },
  reminder: { backgroundColor: AMBER.bg, borderRadius: 20, padding: 16, gap: 6, borderWidth: 1, borderColor: AMBER.line },
  reminderTitle: { fontSize: 15, fontWeight: '900', color: AMBER.ink },
  reminderRow: { fontSize: 13, fontWeight: '700', color: AMBER.ink },
  pctTxt: { fontSize: 18, fontWeight: '900', color: C.pri },
  track: { height: 10, borderRadius: 5, backgroundColor: C.mint, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: C.pri },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 },
  stepTxt: { fontSize: 14, fontWeight: '700', color: C.ink },
  vaxRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 52, paddingHorizontal: 16, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.field },
  vaxTxt: { fontSize: 14, fontWeight: '800', color: C.ink },
  logoutTxt: { color: C.red, fontWeight: '800', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: C.card, borderRadius: 20, padding: 20, gap: 10 },
});