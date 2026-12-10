import { ChangeEvent, DragEvent, useId, useState } from 'react';

// Configuration
import { backgroundImageConfiguration, imageFits } from '../../../../configuration/customization.configuration';
import { themeOrder, themes } from '../../../../configuration/themes.configuration';
// Database
import { customizations as repository } from '../../../../database/customizations.repository';
// Models
import { BackgroundScene, ResolvedTheme, ThemeBackground } from '../../../../models/customization.model';
// Store
import { useThemeStore } from '../../../../store/theme.store';
// Hooks
import { useAnimationPauseReason } from '../../../../hooks/useAnimationsPaused';
import { useImage } from '../../../../hooks/useImage';
// Utils
import { defaultBackgroundColor } from '../../../../utils/customization.utils';
import { formatBytes, prepareImage } from '../../../../utils/image.utils';
// Components
import { HexColorInput } from '../../../ui/HexColorInput/HexColorInput';
// Styles
import '../../ThemedBackground/customBackground.css';

const PAUSE_HINTS = {
  'player': '',
  'reduced-motion': 'Paused because your system asks for reduced motion.',
  'low-end-device': 'Paused to keep the game smooth on this device.',
};

const cardClassName = 'flex h-full flex-col items-center gap-1 rounded-2xl border-2 border-quaternary/40 bg-white p-4 text-center transition-colors '
  + 'hover:bg-quaternary/15 peer-checked:border-quaternary peer-checked:bg-quaternary peer-checked:hover:bg-quaternary peer-checked:text-white '
  + 'peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary';

/** Built-in themes: one of the animated scenes, or the plain gradient. */
const ScenePicker = ({ theme }: { theme: ResolvedTheme }) => {
  const name = useId();
  const current = theme.background.kind === 'scene' ? theme.background.scene : 'plain';
  const options: { value: BackgroundScene; icon: string; label: string; hint: string }[] = [
    ...themeOrder.map((id) => ({ value: id, icon: themes[id].icon, label: `${themes[id].name} scene`, hint: id === theme.basedOn ? 'Default' : '' })),
    { value: 'plain', icon: '🎨', label: 'Plain', hint: 'Gradient of the theme colours, no animation' },
  ];

  return (
    <fieldset>
      <legend className="text-xl lg:text-2xl text-primary mb-3">Scene</legend>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input type="radio" name={name} value={option.value} checked={current === option.value}
              onChange={() => repository.setBackground(theme.id, option.value)} className="peer sr-only" />
            <span className={cardClassName}>
              <span className="text-4xl" aria-hidden="true">{option.icon}</span>
              <span className="text-lg font-bold">{option.label}</span>
              {option.hint && <span className="text-sm opacity-80">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

type CustomProps = { theme: ResolvedTheme; background: Extract<ThemeBackground, { kind: 'custom' }> };

/** Themes of the player: a colour, and an image (or GIF) on top if they like. No animated scene. */
const ColorAndImage = ({ theme, background }: CustomProps) => {
  const fitName = useId();
  const image = useImage(background.image?.id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const defaultColor = defaultBackgroundColor(theme.colors);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setLoading(true);
    setError(null);
    const prepared = await prepareImage(file);
    const result = prepared.ok ? repository.setBackgroundImage(theme.id, prepared.image) : prepared;
    setLoading(false);
    if (!result.ok) setError(result.error);
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void upload(event.target.files?.[0]);
    event.target.value = ''; // the same file can be chosen again
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void upload(event.dataTransfer.files[0]);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start">
      <div className="flex flex-col gap-6">
        <p className="text-gray-800">Your themes have a still background: a colour, and an image or an animated GIF on top if you like.</p>

        <section aria-labelledby="background-colour">
          <h3 id="background-colour" className="text-xl lg:text-2xl text-primary mb-3">Colour</h3>
          <div className="flex flex-wrap items-center gap-3">
            <input type="color" aria-label="Background colour" value={background.color.toLowerCase()}
              onChange={(event) => repository.setBackgroundColor(theme.id, event.target.value)}
              className="h-11 w-14 cursor-pointer rounded-lg border-2 border-gray-300 bg-white p-0.5" />
            <HexColorInput value={background.color} label="Background colour code" onCommit={(hex) => repository.setBackgroundColor(theme.id, hex)} />
            {background.color !== defaultColor && (
              <button onClick={() => repository.setBackgroundColor(theme.id, defaultColor)} title={`Default: ${defaultColor}`}
                className="rounded-lg px-2 py-1 text-quaternary hover:bg-quaternary/15">↺ Default (light quinary)</button>
            )}
          </div>
          {background.image && <p className="mt-1 text-sm text-gray-600">Shown around the image when it does not fill the screen.</p>}
        </section>

        <section aria-labelledby="background-image">
          <h3 id="background-image" className="text-xl lg:text-2xl text-primary mb-3">Image</h3>
          <label
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={'flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed p-6 text-center transition-colors '
              + (dragging ? 'border-quaternary bg-quaternary/15' : 'border-quaternary/50 bg-white hover:bg-quaternary/10')}
          >
            <span className="text-4xl" aria-hidden="true">🖼️</span>
            <span className="text-lg font-bold text-quaternary">{image ? 'Choose another image' : 'Choose an image'}</span>
            <span className="text-sm text-gray-600">
              or drop it here. PNG, JPEG, WebP or GIF (animated or not), {formatBytes(backgroundImageConfiguration.maxBytes)} at most.
            </span>
            <input type="file" accept={backgroundImageConfiguration.types.join(',')} onChange={onFileChange} className="sr-only"
              aria-label={image ? 'Choose another background image' : 'Choose a background image'} />
          </label>
          <p role="status" className="mt-2 min-h-6">
            {loading && <span className="text-gray-700">Loading the image…</span>}
            {error && <span className="text-outcome-lost">⚠️ {error}</span>}
          </p>

          {image && background.image && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <img src={image.stillDataUrl ?? image.dataUrl} alt="" className="h-16 w-24 rounded-lg border-2 border-gray-300 object-cover" />
                <div data-testid="background-image-details" className="min-w-0 flex-1 text-gray-800">
                  <div className="truncate font-bold">{image.name}</div>
                  <div className="text-sm text-gray-600">
                    {image.width} × {image.height} px · {formatBytes(image.size)}{image.mimeType === 'image/gif' ? ' · GIF: still when the animations are paused' : ''}
                  </div>
                </div>
                <button onClick={() => repository.removeBackgroundImage(theme.id)}
                  className="rounded-xl border-2 border-secondary px-3 py-1 text-secondary hover:bg-secondary/15">🗑️ Remove the image</button>
              </div>

              <fieldset>
                <legend className="mb-2 font-bold text-primary">Display</legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {imageFits.map((fit) => (
                    <label key={fit.value} className="cursor-pointer">
                      <input type="radio" name={fitName} value={fit.value} checked={background.image?.fit === fit.value}
                        onChange={() => repository.setBackgroundFit(theme.id, fit.value)} className="peer sr-only" />
                      <span className={cardClassName + ' p-3'}>
                        <span className="font-bold">{fit.label}</span>
                        <span className="text-sm opacity-80">{fit.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}
        </section>
      </div>

      <figure className="flex flex-col gap-2">
        <figcaption className="font-bold text-primary">Preview</figcaption>
        <div data-testid="background-preview" className="relative aspect-video overflow-hidden rounded-2xl border-2 border-primary/20"
          style={{ backgroundColor: background.color }}>
          {image && background.image && (
            <div className={`custom-background-image custom-background-image--${background.image.fit}`}
              style={{ backgroundImage: `url("${image.dataUrl}")`, ...(background.image.fit === 'tile' ? { backgroundSize: `${Math.max(8, image.width / 4)}px` } : {}) }} />
          )}
          <div className="absolute inset-x-6 top-1/4 rounded-xl bg-[rgba(255,255,255,0.9)] p-3 text-center text-primary">{theme.icon} {theme.name}</div>
        </div>
        {background.image?.fit === 'tile' && <span className="text-sm text-gray-600">Tiles are shown smaller in the preview.</span>}
      </figure>
    </div>
  );
};

/** Theme editor tab: the background shown with the theme, and the animation (all themes). */
export const BackgroundTab = ({ theme }: { theme: ResolvedTheme }) => {
  const pauseReason = useAnimationPauseReason();
  const setAnimationsPaused = useThemeStore((state) => state.setAnimationsPaused);

  return (
    <div className="flex flex-col gap-6">
      {theme.background.kind === 'custom' ? <ColorAndImage theme={theme} background={theme.background} /> : <ScenePicker theme={theme} />}

      <div>
        <h3 className="text-xl lg:text-2xl text-primary mb-3">Animation</h3>
        <label className="inline-flex cursor-pointer items-center gap-3 text-lg text-gray-800">
          <input
            type="checkbox"
            checked={pauseReason === null}
            onChange={(event) => setAnimationsPaused(!event.target.checked)}
            className="h-5 w-5 accent-quaternary"
          />
          Animate the background (all themes)
        </label>
        <p className="mt-1 text-sm text-gray-600">
          {pauseReason && PAUSE_HINTS[pauseReason] ? `${PAUSE_HINTS[pauseReason]} ` : ''}
          Same setting as the ⏸️ button in the bottom-right corner. Paused, animated GIFs show their first frame.
        </p>
      </div>
    </div>
  );
};
