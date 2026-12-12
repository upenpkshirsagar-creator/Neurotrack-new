import React from 'react';
import { Image, Text, View } from 'react-native';
import { Button, Screen } from '../../components/ui';
import { img } from '../../components/illustrations';
import { type } from '../../theme';
import type { RootProps } from '../../navigation/types';

export default function AllSetScreen({ navigation }: RootProps<'AllSet'>) {
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 120 }}>
        <View style={{ alignItems: 'center' }}>
          <Image source={img.grandmaAllSet} style={{ width: 200, height: 210 }} resizeMode="contain" />
          <Text style={[type.h1, { marginTop: 20 }]}>You&apos;re All Set!</Text>
          <Text style={[type.body, { textAlign: 'center', marginTop: 8 }]}>Your progress is saved and can be{'\n'}viewed anytime</Text>
        </View>
        <Button title="Go to home" arrow style={{ marginTop: 24 }} onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })} />
      </View>
    </Screen>
  );
}
