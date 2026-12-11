import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Linking, Platform, Share } from 'react-native';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useApp, Pet, OwnerProfile } from '../context/AppContext';
import { cloud, publicPetByChip } from '../lib/cloud';
import { Btn, Chip } from '../components/UI';
import { C } from '../constants/theme';
import PetAvatar from '../components/PetAvatar';

export default function FinderViewScreen() {
  const ins = useSafeAreaInsets();
  const router = useRouter();
  const { chip } = useLocalSearchParams<{ chip?: string }>();
  const { activePet: mine, owner: myOwner, findPetByChip } = useApp();
  // Show the scanned pet; with no chip (preview from the app) fall back to your active pet.
  const local = chip ? findPetByChip(String(chip)) : null;
  // Not on this phone? Ask the cloud, which only returns what a finder is allowed to see.
  const [remote, setRemote] = useState<{ pet: Pet; owner: OwnerProfile } | null>(null);
  const [looking, setLooking] = useState(false);
  useEffect(() => {
    if (!chip || local || !cloud) return;
    setLooking(true);
    publicPetByChip(String(chip)).then(setRemote).finally(() => setLooking(false));
  }, [chip]);
  const found = local || remote;
  const activePet = found ? found.pet : mine;
  const owner = found ? found.owner : myOwner;
  const lost = !!activePet?.lost;

  const phone = owner?.sharePhone && owner?.phone ? owner.phone.trim() : '';

  const callOwner = () => Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Could not start the call'));

  // Gets the finder's GPS position, then texts it to the owner (or opens the share sheet if the owner keeps their number private).
  const sendLocation = async () => {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert('Location needed', 'Allow location access so the owner can see where their pet is.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const link = `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`;
      const message = `Hi, I found ${activePet?.name ?? 'your pet'}! I'm here: ${link}`;
      if (phone) await Linking.openURL(`sms:${phone}${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(message)}`);
      else await Share.share({ message });
    } catch {
      Alert.alert('Could not get your location', 'Check that location services are on and try again.');
    }
  };

  if (!activePet) {
    return (
      <ScrollView contentContainerStyle={[s.body, { paddingTop: ins.top + 16 }]}>
        <Text style={s.h1}>{looking ? 'Looking up this tag…' : 'Tag not recognised'}</Text>
        <Text style={s.sub}>{looking ? 'One moment.' : "We couldn't find a pet for this QR tag."}</Text>
        <Btn kind="out" t="← Back" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={[s.body, { paddingTop: ins.top + 16 }]}>
      <Chip t="👀 Public Finder View Simulator" />
      <Text style={s.h1}>Found this pet?</Text>
      <Text style={s.sub}>You scanned a secure Scanimals QR tag. Here is how you can help get {activePet.name} home.</Text>

      <View style={[s.card, lost && { borderColor: C.red, backgroundColor: C.redBg }]}>
        <View style={s.rowCenter}>
          <PetAvatar emo={activePet.emo} photo={activePet.photo} size={76} />
          <View style={{ gap: 2 }}>
            <Text style={s.name}>{activePet.name}</Text>
            <Text style={s.sub}>{activePet.breed} • {activePet.species}</Text>
          </View>
        </View>

        <View style={s.divider} />

        <View style={{ gap: 6 }}>
          <Text style={s.label}>OWNER CONTACT</Text>
          <Text style={s.val}>{owner?.name || 'Owner'}</Text>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={s.label}>MICROCHIP ID</Text>
          <Text style={s.val}>{activePet.chip}</Text>
        </View>

        {activePet.allergy ? (
          <View style={{ gap: 6 }}>
            <Text style={s.label}>MEDICAL NOTE</Text>
            <Text style={[s.val, { color: C.redInk }]}>{activePet.allergy}</Text>
          </View>
        ) : null}

        {phone ? <Btn kind="tint" t="📞 Call owner" onPress={callOwner} /> : <Text style={s.sub}>The owner keeps their number private. Share your location instead.</Text>}
        <Btn kind={phone ? 'out' : 'tint'} t="📍 Send my location" onPress={sendLocation} />
      </View>

      <Btn kind="out" t="← Back to Dashboard" onPress={() => router.back()} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 16, gap: 14, backgroundColor: C.bg, flexGrow: 1 },
  h1: { fontSize: 26, lineHeight: 32, fontWeight: '800', color: C.ink },
  sub: { fontSize: 14, lineHeight: 20, color: C.ink2 },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 24, padding: 18, gap: 14 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontSize: 22, fontWeight: '800', color: C.ink },
  divider: { height: 1, backgroundColor: C.line },
  label: { fontSize: 10, fontWeight: '700', color: C.ink2, letterSpacing: 0.5 },
  val: { fontSize: 15, fontWeight: '700', color: C.ink },
});