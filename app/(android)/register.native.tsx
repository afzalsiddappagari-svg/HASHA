import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { EditableExcelGrid } from '../../src/components/EditableExcelGrid';

export default function AndroidRegisterScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <EditableExcelGrid />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 14,
    paddingBottom: 40,
  },
});
