import React from "react";
import { ScrollView } from "react-native";
import PatternTag from "./PatternTag";

interface FilterChipsProps<T extends string> {
  options: T[];
  selected: T;
  onSelect: (value: T) => void;
}

export default function FilterChips<T extends string>({
  options,
  selected,
  onSelect
}: FilterChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
    >
      {options.map((option) => (
        <PatternTag
          key={option}
          label={option}
          selected={option === selected}
          onPress={() => onSelect(option)}
        />
      ))}
    </ScrollView>
  );
}
