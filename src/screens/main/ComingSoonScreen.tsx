import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Header, Screen } from '../../components/ui';
import { colors, type } from '../../theme';
import type { RootProps } from '../../navigation/types';

export default function ComingSoonScreen({ navigation, route }: RootProps<'ComingSoon'>) {
  return (
    <Screen>
      <Header title={route.params.title} onBack={() => navigation.goBack()} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 }}>
        <Ionicons name="construct-outline" size={48} color={colors.primary} />
        <Text style={[type.h2, { marginTop: 16 }]}>Coming soon</Text>
        <Text style={[type.body, { textAlign: 'center', marginTop: 8 }]}>
          {route.params.title} isn&apos;t designed yet.{'\n'}Add it to Figma and it can be built next.
        </Text>
        <Button title="Go back" variant="outline" onPress={() => navigation.goBack()} style={{ marginTop: 24, alignSelf: 'stretch' }} />
      </View>
    </Screen>
  );
}
