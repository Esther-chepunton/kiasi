'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Droplets, ShoppingBasket, Smartphone } from 'lucide-react';
import { colors, typography } from '@/lib/theme';
import { apiClient } from '@/lib/api';

interface IconData {
  id: string;
  type: 'coin' | 'mpesa' | 'airtime' | 'food' | 'water';
  startX: number;
  startY: number;
  size: number;
  duration: number;
  delay: number;
  floatX: number;
  floatY: number;
}

type AnimationPhase = 'cloud' | 'collapse' | 'form';

interface OnboardingProps {
  onComplete: () => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [phase, setPhase] = useState<AnimationPhase>('cloud');
  const [formMode, setFormMode] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState('');
  const [buttonState, setButtonState] = useState<'default' | 'loading' | 'success' | 'error'>('default');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showIdentityLabel, setShowIdentityLabel] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  const pointerRef = useRef({ x: 0, y: 0 });
  const iconsRef = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const timerRef = useRef<number | null>(null);
  const [icons, setIcons] = useState<IconData[]>([]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    // Fix issue 2: onboarding runs as a 3 second entry animation on every app open, then routing continues.
    timerRef.current = window.setTimeout(() => onCompleteRef.current(), 3000);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Generate icon data on mount
  useEffect(() => {
    const generateIcons = (): IconData[] => {
      const containerWidth = typeof window !== 'undefined' ? window.innerWidth : 360;
      const containerHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
      const centerX = containerWidth / 2;
      const centerY = containerHeight / 2;
      const minDistance = 120;
      const maxDistance = Math.min(containerWidth, containerHeight) / 2.5;

      const newIcons: IconData[] = [];
      const iconConfigs = [
        { type: 'coin' as const, count: 6, size: 28 },
        { type: 'mpesa' as const, count: 4, size: 32 },
        { type: 'airtime' as const, count: 4, size: 30 },
        { type: 'food' as const, count: 4, size: 30 },
        { type: 'water' as const, count: 4, size: 30 },
      ];

      let iconCount = 0;
      iconConfigs.forEach(config => {
        for (let i = 0; i < config.count; i++) {
          let x, y, dist;
          do {
            x = Math.random() * containerWidth;
            y = Math.random() * containerHeight;
            dist = Math.hypot(x - centerX, y - centerY);
          } while (dist < minDistance || dist > maxDistance);

          newIcons.push({
            id: `${config.type}-${i}`,
            type: config.type,
            startX: x,
            startY: y,
            size: config.size,
            duration: 3 + Math.random() * 3,
            delay: Math.random() * 2,
            floatX: (Math.random() - 0.5) * 36,
            floatY: (Math.random() - 0.5) * 36,
          });
          iconCount++;
        }
      });

      return newIcons;
    };

    setIcons(generateIcons());
  }, []);

  // Handle pointer move for attract behavior
  const handleGetStarted = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setPhase('collapse');
    setTimeout(() => {
      setPhase('form');
    }, 500);
  };

  const handleLogin = async () => {
    setButtonState('loading');
    setError('');
    try {
      await apiClient.login(username, password);
      setButtonState('success');
      setTimeout(() => {
        onCompleteRef.current();
      }, 600);
    } catch (err) {
      setButtonState('error');
      const message = err instanceof Error ? err.message : 'Login failed. Please try again.';
      setError(message);
      setTimeout(() => {
        setButtonState('default');
      }, 1500);
    }
  };

  const handleSignup = async () => {
    setButtonState('loading');
    setError('');
    try {
      await apiClient.register(username, password);
      setButtonState('success');
      setTimeout(() => {
        onCompleteRef.current();
      }, 600);
    } catch (err) {
      setButtonState('error');
      const message = err instanceof Error ? err.message : 'Signup failed. Please try again.';
      setError(message);
      setTimeout(() => {
        setButtonState('default');
      }, 1500);
    }
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent | TouchEvent) => {
      if (phase !== 'cloud') return;

      const touch = (e as TouchEvent).touches?.[0];
      const clientX = touch?.clientX ?? (e as PointerEvent).clientX;
      const clientY = touch?.clientY ?? (e as PointerEvent).clientY;

      pointerRef.current = { x: clientX, y: clientY };
    },
    [phase]
  );

  // Animate icons toward pointer
  useEffect(() => {
    if (phase !== 'cloud') return;

    let frame: number;
    const animate = () => {
      icons.forEach(icon => {
        const el = iconsRef.current[icon.id];
        if (!el) return;

        const distance = Math.hypot(
          pointerRef.current.x - icon.startX,
          pointerRef.current.y - icon.startY
        );

        let offsetX = 0;
        let offsetY = 0;

        if (distance < 160) {
          const angle = Math.atan2(
            pointerRef.current.y - icon.startY,
            pointerRef.current.x - icon.startX
          );
          const attract = (160 - distance) / 160;
          offsetX = Math.cos(angle) * attract * 24;
          offsetY = Math.sin(angle) * attract * 24;
        }

        const currentX = parseFloat(el.dataset.offsetX || '0');
        const currentY = parseFloat(el.dataset.offsetY || '0');
        const newX = currentX + (offsetX - currentX) * 0.1;
        const newY = currentY + (offsetY - currentY) * 0.1;

        el.dataset.offsetX = String(newX);
        el.dataset.offsetY = String(newY);

        el.style.transform = `translate(${newX}px, ${newY}px)`;
      });

      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);
  }, [phase, icons]);

  // Pointer event listeners
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('touchmove', handlePointerMove, { passive: true });

    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('touchmove', handlePointerMove);
    };
  }, [handlePointerMove]);

  // Render icon component
  const renderIcon = (icon: IconData) => {
    const iconContent = {
      coin: { bg: colors.accent, text: '5', textColor: colors.textPrimary, size: 28 },
      mpesa: { bg: colors.textPrimary, text: 'M', textColor: colors.textOnPrimary, size: 32 },
      airtime: { bg: colors.accentSurface, glyph: Smartphone },
      food: { bg: colors.surfaceInset, glyph: ShoppingBasket },
      water: { bg: colors.fillSecondary, glyph: Droplets },
    };

    const data =
      icon.type === 'coin' || icon.type === 'mpesa'
        ? iconContent[icon.type]
        : { ...iconContent[icon.type], size: 30 };

    return (
      <div
        key={icon.id}
        ref={el => {
          if (el) iconsRef.current[icon.id] = el;
        }}
        style={{
          position: 'absolute',
          left: `${icon.startX}px`,
          top: `${icon.startY}px`,
          width: `${data.size}px`,
          height: `${data.size}px`,
          backgroundColor: data.bg,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          willChange: 'transform, opacity',
          animation:
            phase === 'cloud'
              ? `float-${icon.id} ${icon.duration}s ease-in-out ${icon.delay}s infinite alternate`
              : undefined,
          fontSize: 'text' in data ? '11px' : '18px',
          fontWeight: 'text' in data ? 500 : undefined,
          color: 'textColor' in data ? data.textColor : undefined,
          fontFamily: 'text' in data ? typography.fontFamily.body : undefined,
        }}
      >
        {'text' in data ? data.text : (() => { const G = data.glyph; return <G size={16} strokeWidth={1.75} color={colors.textPrimary} aria-hidden />; })()}
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      style={{
        backgroundColor: colors.background, minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated icons */}
      {phase === 'cloud' && (
        <>
          {icons.map(icon => renderIcon(icon))}
          <style>{`
            ${icons
              .map(
                icon => `
              @keyframes float-${icon.id} {
                0% { transform: translate(0, 0); }
                100% { transform: translate(${icon.floatX}px, ${icon.floatY}px); }
              }
            `
              )
              .join('\n')}
          `}</style>
        </>
      )}

      {/* Center text */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 10,
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontFamily: typography.fontFamily.brand,
            fontSize: 48,
            fontWeight: 400,
            color: colors.textPrimary,
            marginBottom: 8,
          }}
        >
          kiasi
        </div>
        <div
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 14,
            fontWeight: 400,
            color: colors.textSecondary,
            fontStyle: 'italic',
          }}
        >
          even 5 bob counts
        </div>
      </div>

      {/* Get Started button */}
      {phase === 'cloud' && (
        <button
          onClick={handleGetStarted}
          style={{
            position: 'fixed',
            bottom: 32,
            left: 24,
            right: 24,
            height: 56,
            backgroundColor: colors.fillPrimary,
            border: 'none',
            borderRadius: 16,
            fontFamily: typography.fontFamily.body,
            fontSize: 15,
            fontWeight: 500,
            color: colors.textOnPrimary,
            cursor: 'pointer',
          }}
        >
          get started
        </button>
      )}

      {/* Flash point circle */}
      {phase === 'collapse' && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 16,
            height: 16,
            backgroundColor: colors.accent,
            borderRadius: '50%',
            animation: 'flashPulse 0.18s ease-in-out',
            zIndex: 20,
          }}
        />
      )}

      {/* Login Form */}
      {phase === 'form' && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 15,
          }}
        >
          <div
            style={{
              backgroundColor: colors.surfaceInset,
              border: `1.5px solid ${colors.border}`,
              borderRadius: 24,
              padding: 24,
              width: 'calc(100vw - 48px)',
              maxWidth: 360,
              animation: 'formSlideUp 0.3s ease-out',
            }}
          >
            {/* Mode toggle */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
              {(['login', 'signup'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => {
                    setFormMode(mode);
                    setError('');
                    setButtonState('default');
                  }}
                  style={{
                    flex: 1,
                    height: 40,
                    backgroundColor:
                      formMode === mode ? colors.textPrimary : 'transparent',
                    border: formMode === mode ? 'none' : `1.5px solid ${colors.border}`,
                    borderRadius: 20,
                    fontFamily: typography.fontFamily.body,
                    fontSize: 13,
                    fontWeight: formMode === mode ? 500 : 400,
                    color: formMode === mode ? colors.textOnPrimary : colors.textSecondary,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {mode === 'login' ? 'log in' : 'create account'}
                </button>
              ))}
            </div>

            {/* Name field (signup only) */}
            {formMode === 'signup' && (
              <div
                style={{
                  height: 52,
                  backgroundColor: colors.surfaceInset,
                  border: `1.5px solid ${colors.border}`,
                  borderRadius: 14,
                  marginBottom: 12,
                  padding: '0 16px',
                  display: 'flex',
                  alignItems: 'center',
                  animation: 'fieldDrop 0.4s ease-out 0.08s both',
                }}
              >
                <input
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={e => {
                    setName(e.target.value);
                    setShowIdentityLabel(e.target.value.length > 0);
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    background: 'transparent',
                    fontFamily: typography.fontFamily.body,
                    fontSize: 14,
                    color: colors.textPrimary,
                    outline: 'none',
                  }}
                />
              </div>
            )}

            {/* Identity label */}
            {showIdentityLabel && formMode === 'signup' && (
              <div
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 13,
                  fontStyle: 'italic',
                  color: colors.textPlaceholder,
                  marginBottom: 12,
                  animation: 'fadeIn 0.3s ease-out',
                }}
              >
                you're a noticer
              </div>
            )}

            {/* Username field */}
            <div
              style={{
                height: 52,
                backgroundColor: colors.surfaceInset,
                border: `1.5px solid ${colors.border}`,
                borderRadius: 14,
                marginBottom: 12,
                padding: '0 16px',
                display: 'flex',
                alignItems: 'center',
                animation: `fieldDrop 0.4s ease-out ${formMode === 'signup' ? '0.16s' : '0.08s'} both`,
              }}
            >
              <input
                type="text"
                placeholder="username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  background: 'transparent',
                  fontFamily: typography.fontFamily.body,
                  fontSize: 14,
                  color: colors.textPrimary,
                  outline: 'none',
                }}
              />
            </div>

            {/* Password field */}
            <div
              style={{
                height: 52,
                backgroundColor: colors.surfaceInset,
                border: `1.5px solid ${colors.border}`,
                borderRadius: 14,
                marginBottom: 12,
                padding: '0 16px',
                display: 'flex',
                alignItems: 'center',
                animation: `fieldDrop 0.4s ease-out ${formMode === 'signup' ? '0.24s' : '0.16s'} both`,
              }}
            >
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  background: 'transparent',
                  fontFamily: typography.fontFamily.body,
                  fontSize: 14,
                  color: colors.textPrimary,
                  outline: 'none',
                }}
              />
            </div>

            {/* Error message */}
            {error && (
              <div
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginBottom: 12,
                  animation: 'fadeIn 0.3s ease-out',
                }}
              >
                {error}
              </div>
            )}

            {/* Submit button */}
            <button
              onClick={formMode === 'login' ? handleLogin : handleSignup}
              disabled={buttonState === 'loading'}
              style={{
                width: '100%',
                height: 52,
                backgroundColor: colors.fillPrimary,
                border: 'none',
                borderRadius: 14,
                fontFamily: typography.fontFamily.body,
                fontSize: 14,
                fontWeight: 500,
                color: colors.textOnPrimary,
                cursor: buttonState === 'loading' ? 'wait' : 'pointer',
                animation: `fieldDrop 0.4s ease-out ${formMode === 'signup' ? '0.32s' : '0.24s'} both${
                  buttonState === 'error' ? ', shake 0.3s ease-out' : ''
                }`,
              }}
            >
              {buttonState === 'default' &&
                (formMode === 'login' ? 'log in' : 'create account')}
              {buttonState === 'loading' && '●○○'}
              {buttonState === 'success' && 'Welcome'}
              {buttonState === 'error' && 'try again'}
            </button>
          </div>
        </div>
      )}

      {/* Global animations */}
      <style>{`
        @keyframes float {
          0% { transform: translate(0, 0); }
          100% { transform: translate(18px, -18px); }
        }

        @keyframes fieldDrop {
          from {
            transform: translateY(-16px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        @keyframes formSlideUp {
          from {
            transform: translate(-50%, calc(-50% + 40px));
            opacity: 0;
          }
          to {
            transform: translate(-50%, -50%);
            opacity: 1;
          }
        }

        @keyframes flashPulse {
          0% {
            width: 0;
            height: 0;
            opacity: 1;
          }
          50% {
            width: 16px;
            height: 16px;
            opacity: 1;
          }
          100% {
            width: 0;
            height: 0;
            opacity: 0;
          }
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          75% { transform: translateX(6px); }
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        input::placeholder {
          color: ${colors.textSecondary};
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
}
