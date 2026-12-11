import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { Pet, OwnerProfile } from '../context/AppContext';

// Cloud sync is OFF unless both variables are set (see .env.example). The app works fully offline without them.
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const cloud = URL && KEY
  ? createClient(URL, KEY, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } })
  : null;

async function ensureSession(email: string, password: string) {
  if (!cloud) return null;
  const a = await cloud.auth.signInWithPassword({ email, password });
  if (a.data.session) return a.data.session;
  const b = await cloud.auth.signUp({ email, password });
  return b.data.session ?? null; // null when "Confirm email" is on in Supabase: turn it off for this demo
}

const uploaded = new Map<string, string>(); // chip -> local photo already uploaded this session

// Uploads a pet's photo to the public "pet-photos" bucket (one file per pet, replaced when changed).
async function uploadPhoto(uid: string, chip: string, uri: string): Promise<string | null> {
  if (!cloud || !uri.startsWith('file:')) return null;
  const path = `${uid}/${chip}.jpg`;
  const buf = await (await fetch(uri)).arrayBuffer();
  const { error } = await cloud.storage.from('pet-photos').upload(path, buf, { contentType: 'image/jpeg', upsert: true, cacheControl: '60' });
  return error ? null : path;
}

const isoDate = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);

// Copies this account (owner, pets, vaccine records, weights) to Supabase. Safe to call repeatedly.
export async function syncAccount(email: string, password: string, owner: OwnerProfile, pets: Pet[]) {
  if (!cloud) return;
  try {
    const session = await ensureSession(email, password);
    if (!session) return;
    const uid = session.user.id;

    await cloud.from('owners').upsert({
      id: uid, name: owner.name, age: parseInt(owner.age, 10) || null, birthday: isoDate(owner.birthday),
      sex: owner.sex, phone: owner.phone || null, share_phone: owner.sharePhone ?? true,
    });

    if (pets.length) {
      await cloud.from('pets').upsert(
        pets.map((p) => ({ owner_id: uid, name: p.name, species: p.species, breed: p.breed, allergy: p.allergy, chip: p.chip, lost: !!p.lost })),
        { onConflict: 'chip' }
      );
      const chips = pets.map((p) => `"${p.chip}"`).join(',');
      await cloud.from('pets').delete().eq('owner_id', uid).not('chip', 'in', `(${chips})`);
    }

    const { data: rows } = await cloud.from('pets').select('id,chip').eq('owner_id', uid);
    for (const row of rows || []) {
      const p = pets.find((x) => x.chip === row.chip);
      if (!p) continue;
      if (p.photo && uploaded.get(p.chip) !== p.photo) {
        const path = await uploadPhoto(uid, p.chip, p.photo);
        if (path) {
          await cloud.from('pets').update({ photo_path: path }).eq('id', row.id);
          uploaded.set(p.chip, p.photo);
        }
      }
      await cloud.from('health_records').delete().eq('pet_id', row.id);
      await cloud.from('weights').delete().eq('pet_id', row.id);
      if (p.records?.length) await cloud.from('health_records').insert(p.records.map((r) => ({ pet_id: row.id, name: r.name, given: r.given, due: r.due })));
      if (p.weights?.length) await cloud.from('weights').insert(p.weights.map((w) => ({ pet_id: row.id, on_date: w.date, kg: w.kg })));
    }
  } catch {
    // Offline or a server problem: the local copy stays the source of truth and the next change retries.
  }
}

// What a stranger may see for a scanned tag (the get_public_pet function in supabase/schema.sql).
export async function publicPetByChip(chip: string): Promise<{ pet: Pet; owner: OwnerProfile } | null> {
  if (!cloud) return null;
  const { data, error } = await cloud.rpc('get_public_pet', { p_chip: chip });
  const r = Array.isArray(data) ? data[0] : null;
  if (error || !r) return null;
  const emo = r.species === 'Dog' ? '🐕' : r.species === 'Cat' ? '🐈' : '🐾';
  return {
    pet: { id: r.pet_id, name: r.name, emo, species: r.species, breed: r.breed || '', allergy: r.allergy || 'None', chip, vax: !!r.vaccinated, lost: !!r.lost,
      photo: r.photo_path ? cloud.storage.from('pet-photos').getPublicUrl(r.photo_path).data.publicUrl : undefined },
    owner: { name: r.owner_first_name || 'the owner', age: '', birthday: '', sex: '', phone: r.phone || '', sharePhone: !!r.phone },
  };
}
