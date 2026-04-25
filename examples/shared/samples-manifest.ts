export interface SampleEntry {
  id: string;
  category: 'basic' | 'interaction' | 'animation' | 'stage';
  name: string;
  file: string;
  api: string[];
  about: string;
}

export const SAMPLES: SampleEntry[] = [
  {
    id: '01',
    category: 'basic',
    name: 'Basic Load',
    file: '01-basic-load',
    api: ['<TresVrm src>'],
    about: 'URL から VRM を読み込み、SpringBone を自動更新する最小例。',
  },
  {
    id: '02',
    category: 'basic',
    name: 'Dropzone',
    file: '02-dropzone',
    api: ['<TresVrmDropzone>', '<TresVrm>'],
    about: 'ローカル VRM ファイルをドロップしてアバターを差し替え。',
  },
  {
    id: '03',
    category: 'basic',
    name: 'Inspector',
    file: '03-inspector',
    api: ['<TresVrmInspector>'],
    about: '表情・ボーン・メタを GUI で確認する dev パネル。',
  },
  {
    id: '04',
    category: 'interaction',
    name: 'Expression Slider',
    file: '04-expression',
    api: ['useExpression', 'v-model:expression'],
    about: '表情値をスライダで操作。リアクティブ反映を確認。',
  },
  {
    id: '05',
    category: 'interaction',
    name: 'Auto Blink',
    file: '05-blink',
    api: ['useBlink'],
    about: '自動まばたき。reduced-motion 設定の効果を切替。',
  },
  {
    id: '06',
    category: 'interaction',
    name: 'Lip Sync',
    file: '06-lipsync',
    api: ['useLipSync'],
    about: '<audio> / MediaStream / AudioBuffer のリップシンクを比較。',
  },
  {
    id: '07',
    category: 'interaction',
    name: 'Look At Pointer',
    file: '07-lookat',
    api: ['<TresVrmLookAt target="pointer">'],
    about: 'カメラ・ポインタ・任意 Object3D の追従を切替。',
  },
  {
    id: '08',
    category: 'animation',
    name: 'VRMA Player',
    file: '08-vrma',
    api: ['<TresVrmAnimation>'],
    about: 'VRMA の再生・クロスフェード。',
  },
  {
    id: '09',
    category: 'animation',
    name: 'Mixamo Retarget',
    file: '09-mixamo',
    api: ['useMixamoAnimation'],
    about: 'Mixamo FBX を Humanoid にリターゲットして再生。',
  },
  {
    id: '10',
    category: 'animation',
    name: 'Idle Preset',
    file: '10-idle',
    api: ['useIdle'],
    about: 'breath / sway / natural の idle モーションを比較。',
  },
  {
    id: '11',
    category: 'animation',
    name: 'Animation Switcher',
    file: '11-mixer',
    api: ['useVrmAnimation', 'useMixamoAnimation', 'useIdle'],
    about: 'VRMA + Mixamo + Idle をボタンで切替。クロスフェード優先度。',
  },
  {
    id: '12',
    category: 'stage',
    name: 'Camera Rig Preset',
    file: '12-camera-rig',
    api: ['<TresVrmCameraRig>'],
    about: 'fullBody / bustUp / face のプリセット遷移補間。',
  },
  {
    id: '13',
    category: 'stage',
    name: 'SpringBone Tuning',
    file: '13-springbone',
    api: ['useSpringBone'],
    about: '重力・剛性・減衰のグローバル係数を手動調整。',
  },
];
