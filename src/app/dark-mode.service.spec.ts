import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';

import { DARK_MODE_KEY, DarkModeService } from './dark-mode.service';

describe('DarkModeService', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    localStorage.removeItem(DARK_MODE_KEY);
    document.body.classList.remove(DarkModeService.darkModeClass);
    originalMatchMedia = window.matchMedia;
  });

  afterEach(() => {
    localStorage.removeItem(DARK_MODE_KEY);
    document.body.classList.remove(DarkModeService.darkModeClass);
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  function mockPrefersDark(matches: boolean) {
    window.matchMedia = vi.fn().mockReturnValue({ matches } as MediaQueryList);
  }

  function createService(): DarkModeService {
    TestBed.configureTestingModule({});
    return TestBed.inject(DarkModeService);
  }

  it('should be created', () => {
    mockPrefersDark(false);
    const service = createService();

    expect(service).toBeTruthy();
  });

  it('should use the saved dark mode value', async () => {
    mockPrefersDark(false);
    localStorage.setItem(DARK_MODE_KEY, 'true');

    const service = createService();

    expect(await firstValueFrom(service.darkMode)).toBe(true);
    expect(document.body.classList.contains(DarkModeService.darkModeClass)).toBe(true);
  });

  it('should use the saved light mode value', async () => {
    mockPrefersDark(true);
    localStorage.setItem(DARK_MODE_KEY, 'false');

    const service = createService();

    expect(await firstValueFrom(service.darkMode)).toBe(false);
    expect(document.body.classList.contains(DarkModeService.darkModeClass)).toBe(false);
  });

  it('should fall back to the system preference when nothing is saved', async () => {
    mockPrefersDark(true);

    const service = createService();

    expect(await firstValueFrom(service.darkMode)).toBe(true);
    expect(localStorage.getItem(DARK_MODE_KEY)).toBe('true');
  });

  it('should enable dark mode', async () => {
    mockPrefersDark(false);
    const service = createService();

    service.setDarkMode(true);

    expect(await firstValueFrom(service.darkMode)).toBe(true);
    expect(localStorage.getItem(DARK_MODE_KEY)).toBe('true');
    expect(document.body.classList.contains(DarkModeService.darkModeClass)).toBe(true);
  });

  it('should disable dark mode', async () => {
    mockPrefersDark(true);
    const service = createService();

    service.setDarkMode(false);

    expect(await firstValueFrom(service.darkMode)).toBe(false);
    expect(localStorage.getItem(DARK_MODE_KEY)).toBe('false');
    expect(document.body.classList.contains(DarkModeService.darkModeClass)).toBe(false);
  });
});
