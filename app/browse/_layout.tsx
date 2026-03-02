import { Stack } from 'expo-router';
import { Colors } from '@/constants/theme';

export default function BrowseLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.dark.background },
        headerTintColor: Colors.dark.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Colors.dark.background },
      }}
    />
  );
}
