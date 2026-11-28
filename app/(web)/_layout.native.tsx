import React from 'react';
import { Redirect } from 'expo-router';

// Platform Isolation: Web routes must never mount on Native
export default function WebNativeShield() {
  return <Redirect href="/(android)/voice" />;
}
