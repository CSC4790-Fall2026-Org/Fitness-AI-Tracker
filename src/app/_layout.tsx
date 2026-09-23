import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#0f172a',
        },
        headerTintColor: 'white',
        contentStyle: {
          backgroundColor: '#0f172a',
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Fitness AI',
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="scanner"
        options={{
          title: 'Scan Food',
        }}
      />
      <Stack.Screen
        name="profile"
        options={{
          title: 'My Health Profile',
        }}
      />

    </Stack>
    
  );
}