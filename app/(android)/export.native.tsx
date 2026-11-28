// Mobile Export Screen for HASHA
// Renders clean records view with SheetJS Excel export

import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { RecordsTableView } from '../../src/components/RecordsTableView';

export default function AndroidExportScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <RecordsTableView />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
});
