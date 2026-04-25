// VRM 0.x BlendShape preset names → VRM 1.0 expression names
// 0.x: 'fun', 'angry', 'sorrow', 'joy', 'a', 'i', 'u', 'e', 'o', 'blink_l', 'blink_r'
// 1.0: 'happy', 'angry', 'sad', 'relaxed', 'aa', 'ih', 'ou', 'ee', 'oh', 'blinkLeft', 'blinkRight'
export const EXPRESSION_V0_TO_V1: Record<string, string> = {
  joy: 'happy',
  fun: 'happy',
  angry: 'angry',
  sorrow: 'sad',
  a: 'aa',
  i: 'ih',
  u: 'ou',
  e: 'ee',
  o: 'oh',
  blink_l: 'blinkLeft',
  blink_r: 'blinkRight',
  neutral: 'neutral',
  blink: 'blink',
};

// Explicit reverse map (preferred 0.x preset names when 1.0 → 0.x has alternates).
export const EXPRESSION_V1_TO_V0: Record<string, string> = {
  happy: 'joy',
  angry: 'angry',
  sad: 'sorrow',
  aa: 'a',
  ih: 'i',
  ou: 'u',
  ee: 'e',
  oh: 'o',
  blinkLeft: 'blink_l',
  blinkRight: 'blink_r',
  blink: 'blink',
  neutral: 'neutral',
};

export function mapExpressionName(name: string, mode: 'v0->v1' | 'v1->v0'): string {
  const map = mode === 'v0->v1' ? EXPRESSION_V0_TO_V1 : EXPRESSION_V1_TO_V0;
  return map[name] ?? name;
}
