<script lang="ts" module>
  // Icone a linea Tabler (MIT), incluse nel bundle: funzionano offline.
  import handStop from '@tabler/icons/outline/hand-stop.svg?raw';
  import pencil from '@tabler/icons/outline/pencil.svg?raw';
  import messageOff from '@tabler/icons/outline/message-off.svg?raw';
  import users from '@tabler/icons/outline/users.svg?raw';
  import cards from '@tabler/icons/outline/cards.svg?raw';
  import questionMark from '@tabler/icons/outline/question-mark.svg?raw';
  import letterCase from '@tabler/icons/outline/letter-case.svg?raw';
  import arrowLeft from '@tabler/icons/outline/arrow-left.svg?raw';
  import arrowRight from '@tabler/icons/outline/arrow-right.svg?raw';
  import settings from '@tabler/icons/outline/settings.svg?raw';
  import pkg from '@tabler/icons/outline/package.svg?raw';
  import play from '@tabler/icons/outline/player-play.svg?raw';
  import trophy from '@tabler/icons/outline/trophy.svg?raw';
  import dice from '@tabler/icons/outline/dice-5.svg?raw';
  import grid from '@tabler/icons/outline/grid-4x4.svg?raw';
  import pause from '@tabler/icons/outline/player-pause.svg?raw';
  import abc from '@tabler/icons/outline/abc.svg?raw';
  import refresh from '@tabler/icons/outline/refresh.svg?raw';
  import phoneShare from '@tabler/icons/outline/device-mobile-share.svg?raw';
  import crown from '@tabler/icons/outline/crown.svg?raw';

  const ICONS = {
    'hand-stop': handStop, pencil, 'message-off': messageOff, users,
    cards, 'question-mark': questionMark, 'letter-case': letterCase,
    'arrow-left': arrowLeft, 'arrow-right': arrowRight, settings, package: pkg, play, trophy, dice,
    'grid-4x4': grid, pause, refresh, abc, 'device-mobile-share': phoneShare, crown,
  } as const;
  export type IconName = keyof typeof ICONS;

  const clean = (svg: string) => svg.replace(/\s(width|height|class)="[^"]*"/g, '');
  const CLEAN = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, clean(v)])) as Record<IconName, string>;
</script>

<script lang="ts">
  let { name, size = '1.2em' }: { name: IconName; size?: string } = $props();
</script>

<span class="icon" aria-hidden="true" style:width={size} style:height={size}>{@html CLEAN[name]}</span>

<style>
  .icon { display: inline-flex; flex: none; vertical-align: -0.2em; }
  .icon :global(svg) { width: 100%; height: 100%; }
</style>
