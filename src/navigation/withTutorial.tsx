import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import GameTutorial from '../components/tutorial/GameTutorial';
import { hasSeenTutorial, markTutorialSeen, TutorialId } from '../data/tutorial';
import { colors } from '../theme';

type GameProps = { route: { params?: { tutorial?: boolean } | undefined }; navigation: { goBack: () => void } };

/**
 * Shows the game's tutorial the first time it is played (or when opened with
 * `{ tutorial: true }`), then mounts the real game so its timers start fresh.
 */
export function withTutorial<P extends GameProps>(id: TutorialId, Game: React.ComponentType<P>) {
  function Gated(props: P) {
    const force = !!props.route.params?.tutorial;
    const [state, setState] = useState<'checking' | 'tutorial' | 'play'>(force ? 'tutorial' : 'checking');
    useEffect(() => {
      if (force) return;
      let alive = true;
      hasSeenTutorial(id).then((seen) => { if (alive) setState(seen ? 'play' : 'tutorial'); });
      return () => { alive = false; };
    }, [force]);

    if (state === 'checking') return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
    if (state === 'tutorial') {
      return (
        <GameTutorial
          id={id}
          onExit={() => props.navigation.goBack()}
          onDone={() => { markTutorialSeen(id); setState('play'); }}
        />
      );
    }
    return <Game {...props} />;
  }
  Gated.displayName = `withTutorial(${id})`;
  return Gated;
}
