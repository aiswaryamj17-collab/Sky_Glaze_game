import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BakerPortrait,
  GuideIcon,
  MiniCrownIcon,
  MiniDonutIcon,
  PausePlayIcon,
  SkyGlazeLogo,
  SoundIcon,
  StarMedal,
} from './components/GameIcons';
import { SkyGlazeEngine } from './game/engine';
import { soundEngine } from './game/sound';
import { BakerCharacter, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  stacked: 0,
  score: 0,
  bestStacked: 0,
  bestScore: 0,
  streak: 0,
  perfectCount: 0,
  altitudeMeters: 0,
  windStrength: 0,
  stabilityWarning: false,
  gameOverDetail: null,
  character: 'pip',
};

const BAKER_OPTIONS: { id: BakerCharacter; name: string; tagline: string }[] = [
  { id: 'pip', name: 'Pip', tagline: 'Cheerful pastry apprentice' },
  { id: 'sunny', name: 'Sunny', tagline: 'Glaze & sprinkle specialist' },
  { id: 'mochi', name: 'Mochi', tagline: 'Lucky calico bakery cat' },
];

type TitleModal = 'none' | 'guide' | 'bakers';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SkyGlazeEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [titleModal, setTitleModal] = useState<TitleModal>('none');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SkyGlazeEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    const onResize = () => engine.handleResize();
    window.addEventListener('resize', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      const state = engine.getState();

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        engine.setKeyState('left', true);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        engine.setKeyState('right', true);
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (state === 'PLAYING') {
          e.preventDefault();
          engine.pauseGame();
        } else if (state === 'PAUSED') {
          e.preventDefault();
          engine.resumeGame();
        } else if (state === 'TITLE_MENU') {
          setTitleModal('none');
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (state === 'GAME_OVER') {
          e.preventDefault();
          engine.startGame();
        } else if (state === 'PAUSED') {
          e.preventDefault();
          engine.resumeGame();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        engine.setKeyState('left', false);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        engine.setKeyState('right', false);
      }
    };

    const onBlur = () => {
      engine.setKeyState('left', false);
      engine.setKeyState('right', false);
      if (engine.getState() === 'PLAYING') {
        engine.pauseGame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (engineRef.current?.getState() === 'PLAYING') {
      engineRef.current.setPointerX(e.clientX);
    }
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (engineRef.current?.getState() === 'PLAYING') {
      e.currentTarget.setPointerCapture(e.pointerId);
      engineRef.current.setPointerX(e.clientX);
    }
  }, []);

  const handleStart = useCallback(() => {
    setTitleModal('none');
    engineRef.current?.startGame();
  }, []);

  const handlePauseToggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.getState() === 'PLAYING') {
      engine.pauseGame();
    } else if (engine.getState() === 'PAUSED') {
      engine.resumeGame();
    }
  }, []);

  const handleReturnTitle = useCallback(() => {
    setTitleModal('none');
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleSelectCharacter = useCallback((char: BakerCharacter) => {
    engineRef.current?.setCharacter(char);
  }, []);

  const toggleTitleModal = useCallback((modal: TitleModal) => {
    soundEngine.playClick();
    setTitleModal((prev) => (prev === modal ? 'none' : modal));
  }, []);

  const earnedStars = hud.stacked >= 20 ? 3 : hud.stacked >= 10 ? 2 : hud.stacked >= 3 ? 1 : 0;

  return (
    <div className="relative h-dvh w-screen overflow-hidden select-none bg-[#92E2F5]">
      {/* Full-viewport interactive illustrated cartoon world */}
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        aria-label="Sky Glaze doughnut stacking game stage"
        className={`block h-full w-full ${hud.state === 'PLAYING' ? 'cursor-ew-resize' : 'cursor-default'}`}
      />

      {/* FLOATING GAME HUD — Top-Left Counters & Top-Right Sticker Buttons (Zero corporate navbar!) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-3.5 sm:p-5">
        {/* Top-Left: Boba-Tale-inspired cocoa counters */}
        <div className="flex flex-col items-start gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {hud.state !== 'TITLE_MENU' && (
              <div
                aria-live="polite"
                className="game-hud-bar flex h-11 items-center gap-2 rounded-full pl-2 pr-4 text-white"
              >
                <MiniDonutIcon className="h-7 w-7 shrink-0" />
                <span className="font-game text-xl font-bold leading-none tabular-nums">
                  {hud.stacked}
                </span>
              </div>
            )}

            <div className="game-hud-bar flex h-11 items-center gap-2 rounded-full pl-2.5 pr-4 text-white">
              <MiniCrownIcon className="h-6 w-6 shrink-0" />
              <span className="text-xs font-extrabold tracking-wide text-[#FFE169]">BEST</span>
              <span className="font-game text-lg font-bold leading-none tabular-nums">
                {hud.bestStacked}
              </span>
            </div>

            {hud.state !== 'TITLE_MENU' && hud.score > 0 && (
              <div className="game-hud-bar hidden h-11 items-center gap-1.5 rounded-full px-3.5 text-white sm:flex">
                <span className="text-xs font-extrabold tracking-wide text-[#FFB2C6]">PTS</span>
                <span className="font-game text-lg font-bold leading-none tabular-nums">
                  {hud.score}
                </span>
              </div>
            )}
          </div>

          {/* Contextual compact gameplay alerts (only shown when active) */}
          {hud.state === 'PLAYING' && (
            <div className="flex flex-wrap items-center gap-2">
              {hud.streak >= 2 && (
                <div className="rounded-xl border-[2.5px] border-[#4A2C2A] bg-[#FFE169] px-3 py-1 font-game text-xs font-bold text-[#4A2C2A] shadow-[0_3px_0_#4A2C2A] tabular-nums">
                  {hud.streak}x PERFECT STREAK!
                </div>
              )}
              {hud.stabilityWarning && (
                <div className="rounded-xl border-[2.5px] border-[#4A2C2A] bg-[#FF88A4] px-3 py-1 font-game text-xs font-bold text-white shadow-[0_3px_0_#4A2C2A]">
                  HOLD STEADY!
                </div>
              )}
              {!hud.stabilityWarning && Math.abs(hud.windStrength) >= 0.14 && (
                <div className="rounded-xl border-[2.5px] border-[#4A2C2A] bg-[#FFFDF7] px-3 py-1 font-game text-xs font-bold text-[#4A2C2A] shadow-[0_3px_0_#4A2C2A]">
                  {hud.windStrength > 0 ? 'BREEZE →' : '← BREEZE'}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Cute circular cartoon sticker icon buttons */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          {hud.state === 'TITLE_MENU' && (
            <>
              <button
                type="button"
                onClick={() => toggleTitleModal('bakers')}
                aria-label="Choose your baker character"
                title="Choose Baker"
                className="game-icon-bubble flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A2C2A]"
              >
                <BakerPortrait character={hud.character} className="h-8 w-8" />
              </button>
              <button
                type="button"
                onClick={() => toggleTitleModal('guide')}
                aria-label="How to play"
                title="How to Play"
                className="game-icon-bubble flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A2C2A]"
              >
                <GuideIcon />
              </button>
            </>
          )}

          {(hud.state === 'PLAYING' || hud.state === 'PAUSED') && (
            <button
              type="button"
              onClick={handlePauseToggle}
              aria-label={hud.state === 'PAUSED' ? 'Resume game' : 'Pause game'}
              title={hud.state === 'PAUSED' ? 'Resume' : 'Pause'}
              className="game-icon-bubble flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A2C2A]"
            >
              <PausePlayIcon paused={hud.state === 'PAUSED'} />
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Sound Off' : 'Sound On'}
            className="game-icon-bubble flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A2C2A]"
          >
            <SoundIcon muted={muted} />
          </button>
        </div>
      </div>

      {/* OPEN-WORLD TITLE SCREEN — Floating right over the sunlit sky & bakery! */}
      {hud.state === 'TITLE_MENU' && titleModal === 'none' && (
        <main className="pointer-events-none fixed inset-x-0 top-12 z-10 flex flex-col items-center px-4 sm:top-14">
          <SkyGlazeLogo />

          <div className="pointer-events-auto mt-3 flex flex-col items-center gap-3 sm:mt-4">
            <button
              type="button"
              onClick={handleStart}
              className="game-btn-yellow relative flex h-15 w-56 items-center justify-center rounded-2xl px-8 font-game text-2xl font-bold tracking-wider text-[#4A2C2A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A2C2A] sm:h-16 sm:w-64 sm:text-[26px]"
            >
              {/* Glossy comic highlight pill */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-4 right-4 h-2 rounded-full bg-white/50"
              />
              <span className="relative">PLAY</span>
            </button>

            <p className="rounded-full bg-white/75 px-4 py-1 text-center text-xs font-extrabold text-[#4A2C2A] backdrop-blur-[2px] sm:text-sm">
              Slide the plate left &amp; right · Drop even one doughnut and it&apos;s game over!
            </p>
          </div>
        </main>
      )}

      {/* TITLE POPOVER: HOW TO PLAY */}
      {hud.state === 'TITLE_MENU' && titleModal === 'guide' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#4A2C2A]/30 p-5 backdrop-blur-[2px]"
          onClick={() => setTitleModal('none')}
        >
          <div
            className="game-panel relative w-full max-w-sm rounded-3xl px-6 pb-6 pt-10 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top overlapping ribbon title */}
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-2xl border-[3px] border-[#4A2C2A] bg-[#FF88A4] px-6 py-1.5 font-game text-lg font-bold tracking-wide text-white shadow-[0_4px_0_#4A2C2A] whitespace-nowrap">
              <span id="guide-title" className="cartoon-stroke-sm">
                HOW TO PLAY
              </span>
            </div>

            <ol className="mt-2 space-y-3 text-left text-sm font-bold text-[#5C3A36]">
              <li className="flex items-start gap-3 rounded-2xl border-2 border-[#E9D7BC] bg-white px-3.5 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#4A2C2A] bg-[#FFE169] font-game text-xs font-bold text-[#4A2C2A]">
                  1
                </span>
                <span>Slide your plate left and right with mouse, touch drag, or ← → / A D keys.</span>
              </li>
              <li className="flex items-start gap-3 rounded-2xl border-2 border-[#E9D7BC] bg-white px-3.5 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#4A2C2A] bg-[#FF9BB4] font-game text-xs font-bold text-white">
                  2
                </span>
                <span>Catch doughnuts centered on top of your stack for Perfect streaks &amp; steady balance.</span>
              </li>
              <li className="flex items-start gap-3 rounded-2xl border-2 border-[#E9D7BC] bg-white px-3.5 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#4A2C2A] bg-[#9CE094] font-game text-xs font-bold text-[#4A2C2A]">
                  3
                </span>
                <span>Watch out! If even a single doughnut falls down or the tower tips, the run ends.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setTitleModal('none')}
              className="game-btn-yellow mt-5 flex h-12 w-full items-center justify-center rounded-2xl font-game text-lg font-bold text-[#4A2C2A]"
            >
              GOT IT!
            </button>
          </div>
        </div>
      )}

      {/* TITLE POPOVER: PICK YOUR CHIBI BAKER */}
      {hud.state === 'TITLE_MENU' && titleModal === 'bakers' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="baker-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#4A2C2A]/30 p-5 backdrop-blur-[2px]"
          onClick={() => setTitleModal('none')}
        >
          <div
            className="game-panel relative w-full max-w-sm rounded-3xl px-6 pb-6 pt-10 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-2xl border-[3px] border-[#4A2C2A] bg-[#FFB84C] px-6 py-1.5 font-game text-lg font-bold tracking-wide text-white shadow-[0_4px_0_#4A2C2A] whitespace-nowrap">
              <span id="baker-title" className="cartoon-stroke-sm">
                CHOOSE BAKER
              </span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2.5">
              {BAKER_OPTIONS.map((opt) => {
                const selected = hud.character === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectCharacter(opt.id)}
                    className={`flex flex-col items-center rounded-2xl border-[3px] p-3 transition-transform duration-150 ${
                      selected
                        ? 'border-[#4A2C2A] bg-[#FFE9A3] shadow-[0_4px_0_#4A2C2A] -translate-y-0.5'
                        : 'border-[#E6D5BC] bg-white hover:border-[#4A2C2A]/60'
                    }`}
                  >
                    <BakerPortrait character={opt.id} className="h-14 w-14" />
                    <span className="mt-1.5 font-game text-sm font-bold text-[#4A2C2A]">
                      {opt.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-3 text-xs font-bold text-[#7A544E]">
              {BAKER_OPTIONS.find((b) => b.id === hud.character)?.tagline}
            </p>

            <button
              type="button"
              onClick={handleStart}
              className="game-btn-yellow mt-5 flex h-12 w-full items-center justify-center rounded-2xl font-game text-lg font-bold text-[#4A2C2A]"
            >
              PLAY AS {hud.character.toUpperCase()}
            </button>
          </div>
        </div>
      )}

      {/* PAUSED DIALOG — Cozy Biscuit Board */}
      {hud.state === 'PAUSED' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#4A2C2A]/35 p-5 backdrop-blur-[2px]"
        >
          <div className="game-panel relative w-full max-w-xs rounded-3xl px-6 pb-6 pt-10 text-center">
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-2xl border-[3px] border-[#4A2C2A] bg-[#7ADBF0] px-7 py-1.5 font-game text-lg font-bold tracking-wide text-white shadow-[0_4px_0_#4A2C2A] whitespace-nowrap">
              <span id="pause-title" className="cartoon-stroke-sm">
                PAUSED
              </span>
            </div>

            <p className="mt-2 font-game text-lg font-bold text-[#4A2C2A] tabular-nums">
              {hud.stacked} Doughnuts Stacked
            </p>
            <p className="text-xs font-bold text-[#7A544E] tabular-nums">
              Tower height: {hud.altitudeMeters.toFixed(1)}m
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handlePauseToggle}
                className="game-btn-yellow flex h-12 w-full items-center justify-center rounded-2xl font-game text-lg font-bold text-[#4A2C2A]"
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="game-btn-cream flex h-11 w-full items-center justify-center rounded-2xl font-game text-base font-bold text-[#4A2C2A]"
              >
                RESTART
              </button>
              <button
                type="button"
                onClick={handleReturnTitle}
                className="mt-0.5 text-xs font-extrabold text-[#7A544E] underline-offset-4 hover:text-[#4A2C2A] hover:underline"
              >
                Back to Bakery
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER DIALOG — Illustrated Bakery Scoreboard */}
      {hud.state === 'GAME_OVER' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gameover-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#4A2C2A]/35 p-5 backdrop-blur-[2px]"
        >
          <div className="game-panel relative w-full max-w-sm rounded-3xl px-6 pb-7 pt-11 text-center">
            {/* Ribbon Banner Header */}
            <div
              className={`absolute -top-5 left-1/2 -translate-x-1/2 rounded-2xl border-[3px] border-[#4A2C2A] px-6 py-1.5 font-game text-lg font-bold tracking-wide text-white shadow-[0_4px_0_#4A2C2A] whitespace-nowrap ${
                hud.gameOverDetail?.isNewBest ? 'bg-[#FFB84C]' : 'bg-[#FF7A9E]'
              }`}
            >
              <span id="gameover-title" className="cartoon-stroke-sm">
                {hud.gameOverDetail?.isNewBest ? 'NEW RECORD!' : 'OH NO, DROPPED!'}
              </span>
            </div>

            {/* 3 Cartoon Stars Medal Row */}
            <div className="flex items-center justify-center gap-2">
              <StarMedal filled={earnedStars >= 1} className="h-9 w-9 -rotate-12" />
              <StarMedal filled={earnedStars >= 2} className="h-11 w-11 -translate-y-1.5" />
              <StarMedal filled={earnedStars >= 3} className="h-9 w-9 rotate-12" />
            </div>

            <div className="mt-2 font-game text-4xl font-bold text-[#4A2C2A] tabular-nums">
              {hud.stacked}{' '}
              <span className="text-xl font-semibold text-[#7A544E]">
                {hud.stacked === 1 ? 'Doughnut' : 'Doughnuts'}
              </span>
            </div>

            <p className="mt-1.5 text-sm font-bold text-[#7A544E]">
              {hud.gameOverDetail?.message ?? 'A doughnut slipped past your plate!'}
            </p>

            {/* Cozy compact 3-column bakery stats */}
            <dl className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border-[2.5px] border-[#E7D5BC] bg-[#FFFDF8] p-3">
              <div>
                <dt className="text-[11px] font-extrabold uppercase tracking-wide text-[#9A746C]">
                  Best
                </dt>
                <dd className="mt-0.5 font-game text-xl font-bold text-[#4A2C2A] tabular-nums">
                  {hud.bestStacked}
                </dd>
              </div>
              <div className="border-x-2 border-[#F0E2CC]">
                <dt className="text-[11px] font-extrabold uppercase tracking-wide text-[#9A746C]">
                  Perfect
                </dt>
                <dd className="mt-0.5 font-game text-xl font-bold text-[#4A2C2A] tabular-nums">
                  {hud.perfectCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-extrabold uppercase tracking-wide text-[#9A746C]">
                  Height
                </dt>
                <dd className="mt-0.5 font-game text-xl font-bold text-[#4A2C2A] tabular-nums">
                  {hud.altitudeMeters.toFixed(1)}m
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleStart}
                className="game-btn-yellow relative flex h-13 w-full items-center justify-center rounded-2xl font-game text-xl font-bold tracking-wide text-[#4A2C2A]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 left-4 right-4 h-1.5 rounded-full bg-white/50"
                />
                <span className="relative">PLAY AGAIN</span>
              </button>

              <button
                type="button"
                onClick={handleReturnTitle}
                className="game-btn-cream flex h-11 w-full items-center justify-center rounded-2xl font-game text-base font-bold text-[#4A2C2A]"
              >
                HOME
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
