/**
 * Préchargement des images du démarrage (D-24), pour l'écran de chargement.
 * Le chargeur d'image est injecté (ADR 0003) : les tests n'ont pas besoin d'un navigateur.
 * Jamais bloquant : une image en erreur compte comme terminée (avec un avertissement),
 * et le jeu est déclaré prêt au plus tard après `timeoutMs`, même si des images ne répondent pas.
 */
import { useEffect, useState } from 'react';
import { progressPercent } from '../../domain/preload';
import { logger } from '../../services/logger';

export const PRELOAD_TIMEOUT_MS = 10_000;

/** Chargeur du navigateur : se résout quand l'image est chargée, échoue si elle ne peut pas l'être. */
export const browserImageLoader = (url) =>
    new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(url);
        image.onerror = () => reject(new Error(`image introuvable : ${url}`));
        image.src = url;
    });

/**
 * @param {string[]} urls images à charger
 * @param {{ loadImage?: (url: string) => Promise<unknown>, timeoutMs?: number }} [options]
 * @returns {{ done: number, total: number, percent: number, ready: boolean }}
 */
export const useAssetPreload = (urls, { loadImage = browserImageLoader, timeoutMs = PRELOAD_TIMEOUT_MS } = {}) => {
    const [done, setDone] = useState(0);
    const [timedOut, setTimedOut] = useState(false);
    const total = urls.length;

    useEffect(() => {
        let active = true;
        const finish = () => {
            if (active) setDone((count) => count + 1);
        };
        urls.forEach((url) => {
            loadImage(url).then(finish, (error) => {
                if (active) logger.warn(`[preload] ${url} non chargée : le jeu démarre quand même`, error);
                finish();
            });
        });
        // Annulé au démontage (clearTimeout) : il ne peut pas se déclencher après.
        const timer = setTimeout(() => setTimedOut(true), timeoutMs);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [urls, loadImage, timeoutMs]);

    return { done, total, percent: progressPercent(done, total), ready: timedOut || done >= total };
};
