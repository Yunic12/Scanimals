import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { tagUrl } from '../utils/tagUrl';
import { C, R, shadow } from '../constants/theme';
import PetAvatar from './PetAvatar';

type PassPet = { name: string; emo: string; breed: string; owner: string; chip: string; vax: boolean; lost?: boolean; photo?: string };

export default function Pass({ p }: { p: PassPet }) {
  // Scanning opens the finder screen for this exact pet.
  const url = tagUrl(p.chip);
  return (
    <View style={[s.card, shadow, p.lost && { borderColor: C.red }]}>
      <View style={[s.hd, p.lost && { backgroundColor: C.red }]}>
        <PetAvatar emo={p.emo} photo={p.photo} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>{p.name}</Text>
          <Text style={s.sub} numberOfLines={1}>{p.breed} · {p.owner}</Text>
        </View>
        <View style={s.badge}><Text style={s.badgeTxt}>{p.lost ? '● LOST' : '✔ VERIFIED'}</Text></View>
      </View>
      <View style={s.bd}>
        <View style={s.qrBox}><QRCode value={url} size={104} color={C.ink} backgroundColor="#fff" /></View>
        <View style={{ flex: 1, gap: 12 }}>
          <View><Text style={s.label}>MICROCHIP</Text><Text style={s.val}>{p.chip}</Text></View>
          <View><Text style={s.label}>VACCINATION</Text><Text style={[s.val, { color: p.vax ? C.pri : C.redInk }]}>{p.vax ? '✓ Up to date' : 'Pending'}</Text></View>
          <Text style={s.hint}>Scan to reach the owner</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.card, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  hd: { backgroundColor: C.pri, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#fff', borderWidth: 3, borderColor: '#34d399', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 22, fontWeight: '900', color: '#fff' },
  sub: { fontSize: 12, color: '#ffffffcc', marginTop: 2 },
  badge: { backgroundColor: '#ffffff26', paddingHorizontal: 10, paddingVertical: 5, borderRadius: R.pill },
  badgeTxt: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  bd: { padding: 16, flexDirection: 'row', gap: 16, alignItems: 'center' },
  qrBox: { padding: 8, backgroundColor: '#fff', borderRadius: 16, borderWidth: 2, borderColor: C.accent },
  label: { fontSize: 10, fontWeight: '800', color: C.ink2, letterSpacing: 0.8 },
  val: { fontSize: 14, fontWeight: '800', color: C.ink, marginTop: 2 },
  hint: { fontSize: 11, color: C.ink2 },
});
