import React from 'react';
import { View, Text, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';

// Round pet picture: shows the photo if there is one, otherwise the pet's emoji.
export default function PetAvatar({ emo, photo, size = 48, ring = true }: { emo: string; photo?: string; size?: number; ring?: boolean }) {
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: '#fff', overflow: 'hidden',
        borderWidth: ring ? Math.max(2, size / 20) : 0, borderColor: '#34d399', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: size * 0.52 }}>{emo}</Text>}
    </View>
  );
}

// Opens the photo library, crops to a square and copies the file into the app's own storage
// (picker cache files can be deleted by the OS). Returns the saved file path, or null if cancelled.
export async function pickPetPhoto(petId: string): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
  if (res.canceled || !res.assets?.[0]) return null;
  const src = res.assets[0].uri;
  const base = FileSystem.documentDirectory;
  if (!base) return src; // web: no document directory
  const dir = base + 'pets/';
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const dest = `${dir}${petId}-${Date.now()}.jpg`;
  await FileSystem.copyAsync({ from: src, to: dest });
  return dest;
}
