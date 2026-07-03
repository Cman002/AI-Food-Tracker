import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';

interface Props {
  children: string;
  size?: number;
  width?: number;
}

/** Flowing script accent — cyan → blue gradient, iPad-air energy on a dark canvas. */
export function ScriptWord({ children, size = 44, width }: Props) {
  const w = width ?? Math.max(80, children.length * size * 0.52);
  const h = size * 1.35;

  return (
    <View style={styles.wrap}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <LinearGradient id="scriptGrad" x1="0%" y1="0%" x2="100%" y2="20%">
            <Stop offset="0%" stopColor="#5CE1FF" />
            <Stop offset="55%" stopColor="#00B0FF" />
            <Stop offset="100%" stopColor="#3D5AFE" />
          </LinearGradient>
        </Defs>
        <SvgText
          fill="url(#scriptGrad)"
          fontSize={size}
          fontFamily="Caveat_700Bold"
          x={w * 0.02}
          y={size * 0.92}
          rotation={-3}
          origin={`${w * 0.02}, ${size * 0.92}`}>
          {children}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: -4, marginBottom: -8 },
});
