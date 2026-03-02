import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle,
  withRepeat, withSequence, withTiming, cancelAnimation,
} from 'react-native-reanimated';
import { Colors, Fonts } from '@/constants/theme';
import { formatTime } from '@/lib/stats';

interface Props {
  timeMs: number;
  running: boolean;  // pulsing animation when true
  isPB?: boolean;
}

export function TimerDisplay({ timeMs, running, isPB = false }: Props) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (running) {
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.3, { duration: 500 }),
          withTiming(1, { duration: 500 }),
        ),
        -1,
        false,
      );
    } else {
      cancelAnimation(opacity);
      opacity.value = withTiming(1, { duration: 150 });
    }
  }, [running, opacity]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.Text style={[styles.timer, isPB && styles.timerPB, animStyle]}>
      {formatTime(timeMs)}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  timer: {
    color: Colors.dark.text,
    fontSize: 72,
    fontFamily: Fonts?.mono,
    fontWeight: '300',
    letterSpacing: -2,
    textAlign: 'center',
  },
  timerPB: {
    color: Colors.dark.success,
  },
});
