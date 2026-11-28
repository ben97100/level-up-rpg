/**
 * Caractérisation D-23 (avant la traduction, PR 1) : textes anglais du panneau Réglages et de l'écran de chargement,
 * tels qu'affichés aujourd'hui. Sans langue sauvegardée, le jeu doit rester exactement en anglais.
 * Le panneau Réglages n'était figé par aucun test (App.layout le remplace par une maquette).
 * Ces tests ne doivent pas être modifiés pendant D-23.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import SettingsDrawer from '../../../components/drawers/SettingsDrawer';
import { LoadingScreen } from '../../../components/app/LoadingScreen';

const PROFILE_STATS = { totalLevel: 1, theme: 'minecraft' };

const renderSettings = () =>
    render(
        <SettingsDrawer
            isOpen
            onReset={vi.fn()}
            bgmVol={0.3}
            setBgmVol={vi.fn()}
            sfxVol={0.55}
            setSfxVol={vi.fn()}
            currentProfile={1}
            onSwitchProfile={vi.fn()}
            profileNames={{ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' }}
            onRenameProfile={vi.fn()}
            getProfileStats={() => PROFILE_STATS}
            parentStatus={{ 1: false, 2: false, 3: false }}
            onParentVerified={vi.fn()}
            currentSkills={{}}
        />,
    );

beforeEach(() => {
    localStorage.clear();
});

afterEach(() => {
    cleanup();
});

describe('Réglages en anglais (caractérisation D-23)', () => {
    it('titres, libellés et bouton du panneau', () => {
        renderSettings();
        for (const text of [
            'Settings',
            'Select File',
            'Audio Configuration',
            'Music Volume',
            'SFX Volume',
            'Danger Zone',
            'DELETE PROFILE PROGRESS',
        ]) {
            expect(screen.getByText(text)).toBeTruthy();
        }
    });

    it('volumes affichés en pourcentage', () => {
        renderSettings();
        expect(screen.getByText('30%')).toBeTruthy();
        expect(screen.getByText('55%')).toBeTruthy();
    });

    it('les trois profils sont affichés', () => {
        renderSettings();
        // D-40 (modifié avec accord) : plus de virgule après le nom dans la carte du profil (avant : « Player 1, »).
        for (const name of ['Player 1', 'Player 2', 'Player 3']) expect(screen.getByText(name)).toBeTruthy();
    });
});

describe('Écran de chargement en anglais (caractérisation D-23)', () => {
    it('écran React : « Loading... », pourcentage, barre nommée « Loading progress »', () => {
        render(<LoadingScreen percent={42} />);
        expect(screen.getByText('Loading...')).toBeTruthy();
        expect(screen.getByText('42%')).toBeTruthy();
        expect(screen.getByRole('progressbar', { name: 'Loading progress' })).toBeTruthy();
    });

    it('écran HTML (index.html, avant le JavaScript) : « Loading... »', () => {
        const html = readFileSync(resolve('index.html'), 'utf8');
        document.documentElement.innerHTML = html.replace(/^<!doctype html>/i, '');
        expect(document.querySelector('.boot-loading p').textContent).toBe('Loading...');
    });
});
