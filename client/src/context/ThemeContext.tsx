import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

type Theme = 'dark' | 'light';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (e?: React.MouseEvent<HTMLElement>) => void;
  isTransitioning: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => {},
  isTransitioning: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('ironpulse_theme') as Theme) || 'dark';
  });
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('ironpulse_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(
    (e?: React.MouseEvent<HTMLElement>) => {
      const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
      const root = document.documentElement;

      // Determine origin for circular reveal animation
      const rect = e?.currentTarget?.getBoundingClientRect();
      const x = e?.clientX || (rect ? rect.left + rect.width / 2 : window.innerWidth - 40);
      const y = e?.clientY || (rect ? rect.top + rect.height / 2 : 32);

      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      root.style.setProperty('--theme-x', `${x}px`);
      root.style.setProperty('--theme-y', `${y}px`);
      root.style.setProperty('--theme-r', `${maxRadius}px`);

      setIsTransitioning(true);
      root.classList.add('theme-transition');

      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (docWithTransition.startViewTransition && !prefersReducedMotion) {
        const transition = docWithTransition.startViewTransition(() => {
          if (nextTheme === 'dark') {
            root.classList.add('dark');
          } else {
            root.classList.remove('dark');
          }
          setTheme(nextTheme);
        });

        transition.finished.finally(() => {
          root.classList.remove('theme-transition');
          setIsTransitioning(false);
        });
      } else {
        setTheme(nextTheme);
        window.setTimeout(() => {
          root.classList.remove('theme-transition');
          setIsTransitioning(false);
        }, 420);
      }
    },
    [theme]
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isTransitioning }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
