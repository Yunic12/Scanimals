import type { Pet, OwnerProfile } from '../context/AppContext';

export type StepKey = 'photo' | 'notes' | 'vax' | 'phone' | 'weight';
export interface Step { key: StepKey; label: string; done: boolean }

// How complete a pet's ID is. The more a finder can see, the faster a lost pet gets home.
export function completeness(pet: Pet, owner: OwnerProfile | null) {
  const steps: Step[] = [
    { key: 'photo', label: 'Add a clear photo', done: !!pet.photo },
    { key: 'notes', label: 'Add allergies or medical notes', done: !!pet.allergy && pet.allergy !== 'None' },
    { key: 'vax', label: 'Log a vaccine record', done: !!pet.records?.length },
    { key: 'phone', label: 'Add your phone number', done: !!owner?.phone },
    { key: 'weight', label: 'Log a weight', done: !!pet.weights?.length },
  ];
  const done = steps.filter((s) => s.done).length;
  return { steps, pct: Math.round((done / steps.length) * 100), todo: steps.filter((s) => !s.done) };
}
