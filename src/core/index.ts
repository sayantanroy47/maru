export { AvatarEngine, createAvatarEngine, describeSnapshot, guessToolKind } from './engine';
export { EMOTIONS, EMOTION_LIFTS, EMOTION_MS, MAX_ANSWER_CHARS, MAX_SPEECH_CHARS, PASTIMES, PASTIME_MOODS } from './events';
export type { EngineDiagnosis, EngineOptions } from './engine';
export { createConversation } from './talk';
export type { AnswerIO, AnswerResult, Conversation, ConversationOptions, ConversationPhase, ListenIO, TalkTurn } from './talk';
export {
  Animator,
  BODY_RADIUS,
  MAX_EMOTES,
  MAX_RIPPLES,
  MAX_SUBAGENT_ELECTRONS,
  MAX_TOOL_ELECTRONS,
  SUBAGENT_RING,
  TOOL_RING,
  TRAIL_GHOSTS,
} from './animator';
export type {
  AnimatorInputs,
  AnimatorOptions,
  ElectronFrame,
  EmoteFrame,
  EmoteKind,
  EyeFrame,
  Frame,
  RippleFrame,
  Tone,
} from './animator';
export { MAX_ARCS, MAX_BACKDROP, MAX_BEHIND, MAX_CLOTHES, MAX_HELD, MAX_WORN } from './animator';
export { MAX_TRAILS } from './trails';
export type { TrailFrame } from './trails';
export type { FlairFrame, ParticleSpec, SpriteFrame, WorldInput } from './flair';
export { FACE_WEARABLES, MAX_SPRITE_SHAPES, SPRITES, TOOL_PROPS, TOP_WEARABLES, WEARABLES, WEARABLE_CHOICES, registerSprites, wearableNames } from './shapes';
export { FX_NAMES } from './shapes';
export type { FxName, Paint, Shape, SpriteKind, WearableId, WearableName } from './shapes';
export { registerFeelings, registerOutfits, registerPack, registerPalettes, registerPastimes, registerPersonalities, registerWearables, registeredPacks } from './packs';
export type { MaruPack } from './packs';
export { MAX_PACK_NAME, PACK_NAME_PATTERN, feelingNames, isPackName, pastimeNames } from './registry';
export { WEARABLE_PLACES } from './registry';
export type { FeelingDef, FeelingKit, FeelingMarks, FeelingMoment, FeelingTraits, LetterOptions, OutfitDef, PaletteDef, PersonalityDef, WearableDef, WearablePlace } from './registry';
export { NOTHING_WORN, OUTFITS, OUTFIT_NAMES, WARDROBE, WEAR_SLOTS, outfitNamed, outfitNames, outfitOf, slotOf, wearChoices, wearInfo, wearing, wornIn } from './wardrobe';
export {
  SETTLES,
  SIGNATURE_SETTLES,
  SIGNATURE_SLEEPS,
  SLEEP_STYLES,
  settleFor,
  settleOf,
  signatureSleep,
  type Settle,
  type SignatureSleep,
  type SleepStyle,
} from './sleepwear';
export type { Outfit, OutfitId, OutfitName, WearId, WearInfo, WearName, WearSlot, Wearing } from './wardrobe';
export { arcAt, jitter, springAt, tossAt } from './physics';
export type { Flight, Toss } from './physics';
export { PASTIME_LEANINGS, PASTIME_MS, PASTIME_VERSIONS, pastimeFeelings } from './pastimes';
export { bell } from './pastime-kit';
export {
  SUPERPOWERS,
  SUPERPOWER_NAMES,
  loadSuperpowers,
  registerSuperpowers,
  stageZoom,
  superpowerTitle,
  superpowersLoaded,
} from './superpowers';
export type { SuperpowerLibrary } from './superpowers';
export type { Costume, SuperKit, SuperpowerDef } from './superpower-kit';
export type { PackPastimeDef, PackPastimeVersion, PackStageKit, PastimeDef, PastimeStage, PoseMoment, StageKit } from './pastime-kit';
export { NEUTRAL_LIFE, PASTIME_RESTS, ageStoredLife, dayPart, lifeMood, sanitizeLife } from './life';
export { defineTools } from './tools';
export {
  DEFAULT_SETTINGS,
  FINE_CONTROLS,
  FINE_SECTIONS,
  SETTINGS_VERSION,
  effectiveConfig,
  fineChanges,
  fineValue,
  isFineSet,
  resetFine,
  sanitizeSettings,
  setFine,
  settingsToEngineOptions,
  settingsToProps,
  withPalette,
  withOutfit,
  withPersonality,
  withWear,
} from './settings';
export type {
  AvatarFineTuning,
  AvatarSettings,
  FineBehavior,
  FineControl,
  FineEmotes,
  FineGroup,
  FineLook,
  FineSectionName,
  SettingsProps,
} from './settings';
export type { ToolLook, ToolTable, ToolTableOptions } from './tools';
export type { AvatarLife, DayPart, LifeMood, PastimeRest } from './life';
export type { PastimeVersion } from './pastimes';
export { BUILT_IN_PROPS, DEFAULT_PROP_SIZE, MAX_PROP_SHAPES, checkProp, defineProps, fitProp, isBuiltInProp } from './props';
export type {
  BuiltInProp,
  PropDef,
  PropEmit,
  PropFit,
  PropHold,
  PropMotion,
  PropPaint,
  PropPoint,
  PropRegistry,
  PropShape,
} from './props';
export { World } from './world';
export type { Ledge, WorldFrame, WorldMode, WorldOptions } from './world';
export {
  COLOR_VARIABLES,
  DEFAULT_CONFIG,
  PALETTES,
  PERSONALITIES,
  TRAILING,
  SUPERPOWER_WEAR,
  type SuperpowerWear,
  paletteNamed,
  paletteNames,
  personalityNamed,
  personalityNames,
  resolveConfig,
} from './config';
export type {
  AvatarBehavior,
  AvatarColors,
  AvatarConfig,
  AvatarEmotes,
  AvatarLook,
  LookOverrides,
  ConfigOverrides,
  DeepPartial,
  PaletteId,
  PaletteName,
  PersonalityId,
  PersonalityName,
  TrailingName,
} from './config';
export type {
  AvatarEvent,
  AvatarSnapshot,
  AvatarView,
  BaseState,
  Emotion,
  EmotionId,
  NeedsReason,
  Tracked,
  PastimeMood,
  PastimeId,
  PastimeName,
  ReactionType,
  TalkPhase,
  ToolKind,
} from './events';
