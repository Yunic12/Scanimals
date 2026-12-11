import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';
import { Btn, Field, Chip } from '../../components/UI';
import { C, R, shadow } from '../../constants/theme';

export default function ProfileScreen() {
  const ins = useSafeAreaInsets();
  const { owner, currentUserEmail, pets, updateOwnerProfile, changePassword, deleteAccount, logout } = useApp();
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  if (!owner) return null;

  const initials = owner.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const share = !!owner.sharePhone;

  const savePassword = async () => {
    if (pw.length < 8) return Alert.alert('Password too short', 'Use at least 8 characters.');
    if (pw !== pw2) return Alert.alert("Passwords don't match", 'Retype both new password fields.');
    const ok = await changePassword(cur, pw);
    if (!ok) return Alert.alert('Wrong current password', 'Check your current password and try again.');
    setCur(''); setPw(''); setPw2('');
    Alert.alert('Password updated', 'Use your new password next time you log in.');
  };

  const confirmDelete = () =>
    Alert.alert('Delete your account?', `This permanently removes your profile and ${pets.length} pet${pets.length === 1 ? '' : 's'} from this phone. Their QR tags will stop working.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: () => deleteAccount() },
    ]);

  return (
    <ScrollView contentContainerStyle={[s.body, { paddingTop: ins.top + 16 }]} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Profile</Text>

      <View style={[s.card, shadow, { alignItems: 'center' }]}>
        <View style={s.avatar}><Text style={s.avatarTxt}>{initials}</Text></View>
        <Text style={s.name}>{owner.name}</Text>
        <Text style={s.sub}>{currentUserEmail}</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Chip t={`${pets.length} pet${pets.length === 1 ? '' : 's'}`} />
          {owner.age ? <Chip t={`Age ${owner.age}`} /> : null}
        </View>
      </View>

      <View style={[s.card, shadow]}>
        <Text style={s.h2}>Privacy</Text>
        <Text style={s.sub}>{owner.phone ? `Phone on file: ${owner.phone}` : 'No phone number saved. Add one from Home → Edit owner.'}</Text>
        <Pressable
          disabled={!owner.phone}
          style={[s.toggle, share && owner.phone ? { backgroundColor: C.mint, borderColor: C.pri } : null, !owner.phone && { opacity: 0.5 }]}
          onPress={() => updateOwnerProfile({ ...owner, sharePhone: !share })}
        >
          <Text style={s.toggleTxt}>{share && owner.phone ? '✓ Finders can call or text me' : '○ Keep my number private'}</Text>
          <Text style={s.link}>Tap to change</Text>
        </Pressable>
      </View>

      <View style={[s.card, shadow]}>
        <Text style={s.h2}>Change password</Text>
        <Field label="Current password" value={cur} onChangeText={setCur} secureTextEntry />
        <Field label="New password" placeholder="At least 8 characters" value={pw} onChangeText={setPw} secureTextEntry />
        <Field label="Confirm new password" value={pw2} onChangeText={setPw2} secureTextEntry />
        <Btn kind="tint" t="Update password" onPress={savePassword} />
      </View>

      <Btn kind="out" t="Log out" onPress={logout} />
      <Pressable onPress={confirmDelete} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={s.danger}>Delete my account</Text>
      </Pressable>
      <Text style={[s.sub, { textAlign: 'center' }]}>Scanimals · data is stored on this phone</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 16, gap: 14, backgroundColor: C.bg, flexGrow: 1, paddingBottom: 40 },
  h1: { fontSize: 28, fontWeight: '900', color: C.ink, letterSpacing: -0.3 },
  h2: { fontSize: 18, fontWeight: '800', color: C.ink },
  sub: { fontSize: 13, lineHeight: 19, color: C.ink2 },
  card: { backgroundColor: C.card, borderRadius: R.card, padding: 18, gap: 12 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.pri, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#34d399' },
  avatarTxt: { color: '#fff', fontSize: 30, fontWeight: '900' },
  name: { fontSize: 22, fontWeight: '900', color: C.ink },
  toggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 52, paddingHorizontal: 16, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.field },
  toggleTxt: { fontSize: 14, fontWeight: '800', color: C.ink },
  link: { fontSize: 12, fontWeight: '800', color: C.pri },
  danger: { color: C.redInk, fontWeight: '800', fontSize: 14 },
});
