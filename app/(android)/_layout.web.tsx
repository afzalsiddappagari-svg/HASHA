import React from 'react';
import { Redirect } from 'expo-router';

// Platform Isolation: Android routes must never mount on Web
export default function AndroidWebShield() {
  return <Redirect href="/web-workspace" />;
}
