import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HealthRecord, WeightEntry } from '../utils/health';
import { cloud, syncAccount } from '../lib/cloud';

export interface OwnerProfile {
  name: string;
  age: string;
  birthday: string;
  sex: string;
  phone?: string;
  sharePhone?: boolean; // owner opts in to let finders call or text them
}

export interface Pet {
  id: string;
  name: string;
  emo: string;
  species: string;
  breed: string;
  allergy: string;
  chip: string;
  vax: boolean;
  lost?: boolean;
  photo?: string; // saved file path of the pet's picture
  records?: HealthRecord[]; // vaccines and treatments with due dates
  weights?: WeightEntry[]; // weight log in kg
}

export interface UserAccount {
  email: string;
  password?: string;
  owner: OwnerProfile;
  pets: Pet[];
}

interface AppContextType {
  isAuthenticated: boolean;
  currentUserEmail: string | null;
  owner: OwnerProfile | null;
  pets: Pet[];
  activePet: Pet | null;
  lost: boolean; // true when the ACTIVE pet is lost
  setActivePet: (id: string) => Promise<void>;
  setPetLost: (id: string, status: boolean) => Promise<void>;
  removePet: (id: string) => Promise<boolean>;
  accountExists: (email: string) => boolean;
  resetPassword: (email: string, newPass: string) => Promise<boolean>;
  findPetByChip: (chip: string) => { pet: Pet; owner: OwnerProfile } | null;
  loading: boolean;
  showWelcomeSplash: boolean;
  login: (email: string, pass: string) => Promise<boolean>;
  signup: (email: string, pass: string, ownerProfile: OwnerProfile, initialPet: Omit<Pet, 'id'>) => Promise<boolean>;
  logout: () => Promise<void>;
  updateOwnerProfile: (profile: OwnerProfile) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<boolean>;
  deleteAccount: () => Promise<void>;
  addPet: (newPet: Omit<Pet, 'id'>) => Promise<boolean>; // false if the microchip is already registered
  updatePet: (updatedPet: Pet) => Promise<void>;
  setLost: (status: boolean) => Promise<void>;
  dismissSplash: () => void;
}

const DEFAULT_USERS: UserAccount[] = [
  {
    email: 'sarah@scanimals.com',
    password: 'password123',
    owner: {
      name: 'Sarah Jenkins',
      age: '26',
      birthday: '1998-05-14',
      sex: 'Female',
    },
    pets: [
      {
        id: '1',
        name: 'Biscuit',
        emo: '🐕',
        species: 'Dog',
        breed: 'Golden Retriever',
        allergy: 'None',
        chip: '985112004481',
        vax: true,
      },
    ],
  },
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [usersDb, setUsersDb] = useState<UserAccount[]>(DEFAULT_USERS);
  
  const [owner, setOwner] = useState<OwnerProfile | null>(null);
  const [pets, setPets] = useState<Pet[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showWelcomeSplash, setShowWelcomeSplash] = useState<boolean>(false);

  const activePet = pets.find((p) => p.id === activeId) || pets[0] || null;
  const lost = !!activePet?.lost;

  // Optional cloud backup: a moment after any change, copy the account to Supabase (no-op when not configured).
  useEffect(() => {
    if (!cloud || !currentUserEmail || !owner) return;
    const me = usersDb.find((u) => u.email.toLowerCase() === currentUserEmail.toLowerCase());
    if (!me || !me.password) return;
    const { email, password } = me;
    const timer = setTimeout(() => { syncAccount(email, password, owner, pets); }, 1500);
    return () => clearTimeout(timer);
  }, [owner, pets, currentUserEmail]);

  useEffect(() => {
    loadStorageData();
  }, []);

  const loadStorageData = async () => {
    try {
      const storedDb = await AsyncStorage.getItem('scanimals_users_db');
      const storedSession = await AsyncStorage.getItem('scanimals_active_session');

      let db = DEFAULT_USERS;
      if (storedDb) {
        db = JSON.parse(storedDb);
        setUsersDb(db);
      } else {
        await AsyncStorage.setItem('scanimals_users_db', JSON.stringify(DEFAULT_USERS));
      }

      if (storedSession) {
        const sessionData = JSON.parse(storedSession);
        const activeUser = db.find((u: UserAccount) => u.email === sessionData.email);
        if (activeUser) {
          setIsAuthenticated(true);
          setCurrentUserEmail(activeUser.email);
          setOwner(activeUser.owner);
          setPets(activeUser.pets || []);
          setActiveId(sessionData.activeId || null);
        }
      }
    } catch (e) {
      console.error('Failed to load storage', e);
    } finally {
      setLoading(false);
    }
  };

  const persistSession = async (email: string, db: UserAccount[], _unused?: boolean, aid: string | null = activeId) => {
    await AsyncStorage.setItem('scanimals_users_db', JSON.stringify(db));
    await AsyncStorage.setItem('scanimals_active_session', JSON.stringify({ email, activeId: aid }));
  };

  const login = async (email: string, pass: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    const found = usersDb.find((u) => u.email.toLowerCase() === cleanEmail && u.password === pass);

    if (found) {
      setIsAuthenticated(true);
      setCurrentUserEmail(found.email);
      setOwner(found.owner);
      setPets(found.pets);
      setShowWelcomeSplash(true); // Trigger welcome splash upon successful login
      await persistSession(found.email, usersDb, lost);
      return true;
    }
    return false;
  };

  const signup = async (
    email: string, 
    pass: string, 
    ownerProfile: OwnerProfile, 
    initialPet: Omit<Pet, 'id'>
  ): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    const exists = usersDb.some((u) => u.email.toLowerCase() === cleanEmail);
    if (exists) return false; // Account already exists

    const newPet: Pet = { ...initialPet, id: Date.now().toString() };
    const newUser: UserAccount = {
      email: cleanEmail,
      password: pass,
      owner: ownerProfile,
      pets: [newPet],
    };

    const updatedDb = [...usersDb, newUser];
    setUsersDb(updatedDb);
    setIsAuthenticated(true);
    setCurrentUserEmail(cleanEmail);
    setOwner(ownerProfile);
    setPets([newPet]);
    setShowWelcomeSplash(true); // Trigger welcome splash upon registration

    await persistSession(cleanEmail, updatedDb, lost);
    return true;
  };

  const logout = async () => {
    setIsAuthenticated(false);
    setCurrentUserEmail(null);
    setOwner(null);
    setPets([]);
    setActiveId(null);
    await AsyncStorage.removeItem('scanimals_active_session');
  };

  const changePassword = async (current: string, next: string): Promise<boolean> => {
    if (!currentUserEmail) return false;
    const me = usersDb.find((u) => u.email.toLowerCase() === currentUserEmail.toLowerCase());
    if (!me || me.password !== current) return false;
    const db = usersDb.map((u) => (u === me ? { ...u, password: next } : u));
    setUsersDb(db);
    await AsyncStorage.setItem('scanimals_users_db', JSON.stringify(db));
    return true;
  };

  // Removes this account and all its pets from the device, then signs out.
  const deleteAccount = async () => {
    if (!currentUserEmail) return;
    const db = usersDb.filter((u) => u.email.toLowerCase() !== currentUserEmail.toLowerCase());
    setUsersDb(db);
    await AsyncStorage.setItem('scanimals_users_db', JSON.stringify(db));
    await logout();
  };

  const updateOwnerProfile = async (profile: OwnerProfile) => {
    if (!currentUserEmail) return;
    setOwner(profile);

    const updatedDb = usersDb.map((u) => 
      u.email.toLowerCase() === currentUserEmail.toLowerCase() ? { ...u, owner: profile } : u
    );
    setUsersDb(updatedDb);
    await persistSession(currentUserEmail, updatedDb, lost);
  };

  const addPet = async (newPetData: Omit<Pet, 'id'>): Promise<boolean> => {
    if (!currentUserEmail) return false;
    // A microchip number must be unique, otherwise a QR scan could open the wrong pet.
    if (findPetByChip(newPetData.chip)) return false;
    const created: Pet = { ...newPetData, id: Date.now().toString() };
    await savePets([...pets, created]);
    return true;
  };

  const removePet = async (id: string): Promise<boolean> => {
    if (pets.length <= 1) return false; // keep at least one pet on the account
    const next = pets.filter((p) => p.id !== id);
    const aid = activeId === id ? null : activeId;
    setActiveId(aid);
    await savePets(next, aid);
    return true;
  };

  const accountExists = (email: string) =>
    usersDb.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());

  const resetPassword = async (email: string, newPass: string): Promise<boolean> => {
    const clean = email.trim().toLowerCase();
    if (!accountExists(clean)) return false;
    const db = usersDb.map((u) => (u.email.toLowerCase() === clean ? { ...u, password: newPass } : u));
    setUsersDb(db);
    await AsyncStorage.setItem('scanimals_users_db', JSON.stringify(db));
    return true;
  };

  const updatePet = async (updatedPet: Pet) => {
    await savePets(pets.map((p) => (p.id === updatedPet.id ? updatedPet : p)));
  };

  const savePets = async (updatedPets: Pet[], aid: string | null = activeId) => {
    if (!currentUserEmail) return;
    setPets(updatedPets);
    const updatedDb = usersDb.map((u) =>
      u.email.toLowerCase() === currentUserEmail.toLowerCase() ? { ...u, pets: updatedPets } : u
    );
    setUsersDb(updatedDb);
    await persistSession(currentUserEmail, updatedDb, undefined, aid);
  };

  // Lost status is stored on each pet, so reporting one pet no longer marks the others.
  const setPetLost = async (id: string, status: boolean) => {
    await savePets(pets.map((p) => (p.id === id ? { ...p, lost: status } : p)));
  };

  const setLost = async (status: boolean) => {
    if (activePet) await setPetLost(activePet.id, status);
  };

  const setActivePet = async (id: string) => {
    setActiveId(id);
    if (currentUserEmail) await persistSession(currentUserEmail, usersDb, undefined, id);
  };

  // Used by the finder screen: look a pet up by the microchip id encoded in its QR.
  const findPetByChip = (chip: string) => {
    for (const u of usersDb) {
      const pet = u.pets.find((p) => p.chip === chip);
      if (pet) return { pet, owner: u.owner };
    }
    return null;
  };

  const dismissSplash = () => {
    setShowWelcomeSplash(false);
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        currentUserEmail,
        owner,
        pets,
        activePet,
        lost,
        setActivePet,
        setPetLost,
        changePassword,
        deleteAccount,
        removePet,
        accountExists,
        resetPassword,
        findPetByChip,
        loading,
        showWelcomeSplash,
        login,
        signup,
        logout,
        updateOwnerProfile,
        addPet,
        updatePet,
        setLost,
        dismissSplash,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}