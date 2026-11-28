/**
 * Écran de chargement (D-24) : src/hooks/app/useAssetPreload.js et src/components/app/LoadingScreen.jsx.
 * Le chargeur d'image est remplacé par des promesses que le test résout lui-même : pas de navigateur.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { PRELOAD_TIMEOUT_MS, browserImageLoader, useAssetPreload } from '../../../hooks/app/useAssetPreload';
import LoadingGate, { LoadingScreen } from '../../../components/app/LoadingScreen';

/** Chargeur factice : chaque image attend que le test l'accepte (`load`) ou la refuse (`fail`). */
const fakeLoader = () => {
    const pending = new Map();
    const loadImage = vi.fn(
        (url) =>
            new Promise((resolve, reject) => {
                pending.set(url, { resolve, reject });
            }),
    );
    const load = (url) => act(async () => pending.get(url).resolve(url));
    const fail = (url) => act(async () => pending.get(url).reject(new Error('404')));
    return { loadImage, load, fail };
};

const URLS = ['a.png', 'b.png', 'c.png', 'd.png'];

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('useAssetPreload', () => {
    it('compte les images chargées et donne le pourcentage ; prêt quand tout est chargé', async () => {
        const { loadImage, load } = fakeLoader();
        const { result } = renderHook(() => useAssetPreload(URLS, { loadImage }));
        expect(result.current).toEqual({ done: 0, total: 4, percent: 0, ready: false });
        expect(loadImage).toHaveBeenCalledTimes(4);

        await load('a.png');
        expect(result.current).toMatchObject({ done: 1, percent: 25, ready: false });
        await load('b.png');
        await load('c.png');
        expect(result.current.percent).toBe(75);
        await load('d.png');
        expect(result.current).toEqual({ done: 4, total: 4, percent: 100, ready: true });
    });

    it('une image en erreur compte comme terminée, avec un avertissement qui la nomme', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { loadImage, load, fail } = fakeLoader();
        const { result } = renderHook(() => useAssetPreload(['a.png', 'b.png'], { loadImage }));

        await fail('a.png');
        expect(result.current).toMatchObject({ done: 1, percent: 50, ready: false });
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('[preload] a.png'), expect.any(Error));
        await load('b.png');
        expect(result.current.ready).toBe(true);
    });

    it('images qui ne répondent pas : prêt quand même après le délai maximum', () => {
        const { loadImage } = fakeLoader();
        const { result } = renderHook(() => useAssetPreload(URLS, { loadImage, timeoutMs: 1000 }));

        act(() => vi.advanceTimersByTime(999));
        expect(result.current.ready).toBe(false);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toMatchObject({ done: 0, percent: 0, ready: true });
    });

    it('délai maximum par défaut : 10 s', () => {
        expect(PRELOAD_TIMEOUT_MS).toBe(10_000);
    });

    it('rien à charger : prêt tout de suite', () => {
        const { result } = renderHook(() => useAssetPreload([], { loadImage: fakeLoader().loadImage }));
        expect(result.current).toEqual({ done: 0, total: 0, percent: 100, ready: true });
    });

    it('après démontage : les images qui arrivent ne changent plus rien, sans avertissement', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { loadImage, load, fail } = fakeLoader();
        const { result, unmount } = renderHook(() => useAssetPreload(['a.png', 'b.png'], { loadImage }));
        unmount();

        await load('a.png');
        await fail('b.png');
        act(() => vi.advanceTimersByTime(PRELOAD_TIMEOUT_MS));
        expect(result.current).toMatchObject({ done: 0, ready: false });
        expect(warn).not.toHaveBeenCalled();
    });
});

describe('browserImageLoader', () => {
    const lastImage = () => {
        const images = [];
        vi.spyOn(window, 'Image').mockImplementation(function FakeImage() {
            images.push(this);
            return this;
        });
        return images;
    };

    it("se résout quand l'image est chargée", async () => {
        const images = lastImage();
        const promise = browserImageLoader('a.png');
        expect(images[0].src).toBe('a.png');
        images[0].onload();
        await expect(promise).resolves.toBe('a.png');
    });

    it("échoue quand l'image ne peut pas être chargée", async () => {
        const images = lastImage();
        const promise = browserImageLoader('b.png');
        images[0].onerror();
        await expect(promise).rejects.toThrow('b.png');
    });
});

describe('LoadingScreen et LoadingGate', () => {
    // D-23 (modifié avec accord) : les textes viennent maintenant de src/i18n (anglais sans fournisseur de langue),
    // et non plus de src/constants/loadingScreen.js (supprimé).
    it('titre, barre accessible et pourcentage (textes anglais par défaut)', () => {
        render(<LoadingScreen percent={42} />);
        expect(screen.getByText('Loading...')).toBeTruthy();
        expect(screen.getByText('42%')).toBeTruthy();
        const bar = screen.getByRole('progressbar', { name: 'Loading progress' });
        expect(bar.getAttribute('aria-valuenow')).toBe('42');
        expect(bar.firstChild.style.width).toBe('42%');
    });

    it("affiche l'écran de chargement, puis le jeu quand les images sont prêtes", async () => {
        const { loadImage, load } = fakeLoader();
        render(
            <LoadingGate urls={['a.png', 'b.png']} loadImage={loadImage}>
                <p>JEU</p>
            </LoadingGate>,
        );
        expect(screen.getByText('0%')).toBeTruthy();
        expect(screen.queryByText('JEU')).toBeNull();

        await load('a.png');
        expect(screen.getByText('50%')).toBeTruthy();
        await load('b.png');
        expect(screen.getByText('JEU')).toBeTruthy();
        expect(screen.queryByRole('progressbar')).toBeNull();
    });
});
