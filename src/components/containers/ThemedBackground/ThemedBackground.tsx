import { AnimationEvent, useState } from 'react';

// Models
import { ThemeBackground } from '../../../models/customization.model';
// Hooks
import { useActiveTheme } from '../../../hooks/useActiveTheme';
import { useImage } from '../../../hooks/useImage';
import { useThemeBackground } from '../../../hooks/useThemeBackground';
import { useAnimationsPaused } from '../../../hooks/useAnimationsPaused';
import { useLowEndDevice } from '../../../hooks/useLowEndDevice';
// Components
import { backgrounds } from '../../backgrounds';
// Styles
import './ThemedBackground.css';
import './customBackground.css';

/**
 * A background displayed, and how it is told apart from the others: a new key cross-fades over the previous background.
 * Colour changes keep the key (no fade while the player drags the colour picker); a new image or scene changes it.
 */
type Layer = { key: string; background: ThemeBackground; entering: boolean };

const layerKey = (background: ThemeBackground): string => {
  if (background.kind === 'scene') return background.scene;
  if (background.kind === 'plain') return 'plain';
  return `custom-${background.image?.id ?? 'color'}`;
};

/** Soft gradient made of the theme colours (the "plain" background of the configuration). */
const PlainBackground = () => <div id="plain-background" className="plain-background" />;

/**
 * Background of a theme of the player: a colour, with an image on top or not.
 * When the animations are paused, a GIF is replaced by its first frame.
 */
const CustomBackground = ({ background, paused }: { background: Extract<ThemeBackground, { kind: 'custom' }>; paused: boolean }) => {
  const image = useImage(background.image?.id);
  const src = image && (paused && image.stillDataUrl ? image.stillDataUrl : image.dataUrl);

  return (
    <div id="custom-background" className="custom-background" style={{ backgroundColor: background.color }}>
      {src && background.image && (
        <div
          data-testid="background-image"
          data-fit={background.image.fit}
          className={`custom-background-image custom-background-image--${background.image.fit}`}
          style={{ backgroundImage: `url("${src}")` }}
        />
      )}
    </div>
  );
};

const renderBackground = (background: ThemeBackground, paused: boolean) => {
  if (background.kind === 'custom') return <CustomBackground background={background} paused={paused} />;
  if (background.kind === 'plain') return <PlainBackground />;
  const Scene = backgrounds[background.scene];
  return <Scene />;
};

/**
 * Full-screen background, fixed behind the application: the background of the displayed theme, i.e. an animated
 * scene, the plain gradient, or for a theme of the player, a colour with an image (or GIF) on top or not.
 * When the background changes, the new one cross-fades over the previous one,
 * which is removed once the fade has finished.
 *
 * On low-end devices the scene is static (its animations are paused, see useAnimationPauseReason)
 * and a new theme replaces the previous one instantly, without cross-fade.
 */
export const ThemedBackground = () => {
  const theme = useActiveTheme();
  const background = useThemeBackground();
  const key = layerKey(background);
  const paused = useAnimationsPaused();
  const { isLowEnd } = useLowEndDevice();
  const [layers, setLayers] = useState<Layer[]>([{ key, background, entering: false }]);

  // Derive the layers from the background during render (no effect needed): add the new background on top.
  if (layers[layers.length - 1].key !== key) {
    setLayers(isLowEnd
      ? [{ key, background, entering: false }]
      : [...layers.filter((layer) => layer.key !== key), { key, background, entering: true }]);
  }

  const handleFadeInEnd = (event: AnimationEvent<HTMLDivElement>, fadedIn: string) => {
    if (event.target !== event.currentTarget) return; // ignore the animations inside the SVG
    // The background is now fully visible: drop the ones below it (but keep any newer one fading in above).
    setLayers((current) => current.slice(Math.max(0, current.findIndex((layer) => layer.key === fadedIn))));
  };

  return (
    <div data-testid="themed-background" data-theme={theme.id} data-scene={key} data-static={paused} className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {layers.map((layer, i) => {
        // The top layer follows the live background (e.g. its colour); those below keep theirs while they fade out.
        const shown = i === layers.length - 1 ? background : layer.background;
        return (
          <div
            key={layer.key}
            data-testid={`background-${layer.key}`}
            className={`themed-background-layer${layer.entering ? ' is-entering' : ''}${paused ? ' is-paused' : ''}`}
            onAnimationEnd={layer.entering ? (event) => handleFadeInEnd(event, layer.key) : undefined}
          >
            {renderBackground(shown, paused)}
          </div>
        );
      })}
    </div>
  );
};
