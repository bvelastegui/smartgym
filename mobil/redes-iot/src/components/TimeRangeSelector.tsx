import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TIME_RANGES, type HistoryRange } from '@/hooks/useHistory';

interface TimeRangeSelectorProps {
  selected: HistoryRange;
  onSelect: (range: HistoryRange) => void;
}

export function TimeRangeSelector({ selected, onSelect }: TimeRangeSelectorProps) {
  return (
    <View style={styles.container}>
      {TIME_RANGES.map((range) => {
        const isSelected = range.minutes === selected.minutes;
        return (
          <Pressable
            key={range.minutes}
            style={({ pressed }) => [
              styles.button,
              isSelected && styles.selected,
              pressed && styles.pressed,
            ]}
            onPress={() => onSelect(range)}
            accessibilityRole="button"
            accessibilityLabel={`Mostrar datos de ${range.label}`}
            accessibilityState={{ selected: isSelected }}
          >
            <Text style={[styles.label, isSelected && styles.selectedLabel]}>
              {range.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
  },
  button: {
    backgroundColor: '#1e1e1e',
    minHeight: 44,
    minWidth: 64,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: '#208AEF',
    borderColor: '#208AEF',
  },
  label: {
    color: '#aaaaaa',
    fontSize: 13,
    fontWeight: '600',
  },
  selectedLabel: {
    color: '#ffffff',
  },
  pressed: {
    opacity: 0.75,
  },
});
