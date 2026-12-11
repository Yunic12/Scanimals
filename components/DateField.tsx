import React, { useState } from 'react';
import { View, Text, Pressable, Platform, StyleSheet } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { C, R } from '../constants/theme';
import { parseDate, fmt } from '../utils/health';

// Tap-to-pick date field. Value is a YYYY-MM-DD string.
export default function DateField({ label, value, onChange, minimumDate, maximumDate, placeholder = 'Select a date' }: {
  label: string; value: string; onChange: (v: string) => void; minimumDate?: Date; maximumDate?: Date; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const handle = (e: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false); // Android shows a dialog and closes itself
    if (e.type === 'set' && picked) onChange(fmt(picked));
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <Pressable style={[s.field, open && { borderColor: C.pri, borderWidth: 2 }]} onPress={() => setOpen(!open)}>
        <Text style={[s.val, !value && { color: '#7b8a82' }]}>{value || placeholder}</Text>
        <Text style={{ fontSize: 18 }}>📅</Text>
      </Pressable>
      {open && (
        <DateTimePicker value={parseDate(value) || new Date()} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handle} minimumDate={minimumDate} maximumDate={maximumDate} />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', color: C.ink, letterSpacing: 0.3 },
  field: { height: 50, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.field, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  val: { fontSize: 15, color: C.ink },
});
