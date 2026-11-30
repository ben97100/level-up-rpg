import React, { useState, useRef } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { useT } from '../../i18n/useT';

// D-48 : en-tête de la fenêtre : icône, titre, avertissement et mot à taper.
const ResetIntro = ({ t, correctWord }) => (
    <>
        <div className="bg-red-600/20 p-4 rounded-full mb-4 border-2 border-red-600">
            <AlertTriangle size={48} className="text-red-500" />
        </div>
        <h2 className="text-3xl font-bold text-red-400 uppercase tracking-wider mb-4">{t('reset.title')}</h2>
        <p className="text-stone-300 mb-4">
            {t('reset.question')} <span className="text-red-400 font-bold">{t('reset.irreversible')}</span>
        </p>
        <p className="text-stone-400 mb-4">
            {t('reset.typeBefore')} <span className="text-red-400 font-bold">{correctWord}</span> {t('reset.typeAfter')}
        </p>
    </>
);

// Couleur du bas d'une case : rouge en cas d'erreur, verte si remplie, grise sinon.
const slotBorder = (error, filled) => {
    if (error) return 'border-red-500 bg-red-900/30';
    return filled ? 'border-green-500' : 'border-gray-600';
};

// D-48 : une case par lettre du mot ; le vrai champ, invisible, est par-dessus.
const ConfirmSlots = ({ inputRef, value, onChange, word, error, onSlotClick }) => (
    <div className="relative w-full flex justify-center mb-4" onClick={onSlotClick}>
        <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={onChange}
            className="absolute inset-0 opacity-0 cursor-pointer"
            autoFocus
            maxLength={word.length}
        />
        <div className={`flex gap-1 justify-center cursor-pointer ${error ? 'animate-shake' : ''}`}>
            {word.split('').map((char, i) => (
                <div
                    key={i}
                    className={`w-10 h-12 border-b-4 flex items-center justify-center text-2xl font-mono font-bold text-white bg-black/20 rounded-t ${slotBorder(error, i < value.length)}`}
                >
                    {value[i] || ''}
                </div>
            ))}
        </div>
    </div>
);

// D-48 : boutons « Annuler » et « Confirmer » (actif seulement quand le mot est juste).
const ResetActions = ({ t, onCancel, isConfirmValid }) => (
    <div className="flex gap-4 w-full">
        <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-stone-700 hover:bg-stone-600 text-white py-3 px-6 rounded-lg font-bold uppercase tracking-wider transition-all border-2 border-stone-500"
        >
            {t('common.cancel')}
        </button>
        <button
            type="submit"
            disabled={!isConfirmValid}
            className={`flex-1 py-3 px-6 rounded-lg font-bold uppercase tracking-wider transition-all border-2 ${
                isConfirmValid
                    ? 'bg-red-600 hover:bg-red-500 text-white border-red-400 cursor-pointer'
                    : 'bg-stone-800 text-stone-500 border-stone-600 cursor-not-allowed'
            }`}
        >
            {t('reset.confirm')}
        </button>
    </div>
);

// D-48 : saisie du mot de confirmation : texte tapé, erreur, fermeture et validation.
const useConfirmWord = ({ correctWord, onClose, onConfirm }) => {
    const [confirmText, setConfirmText] = useState('');
    const [error, setError] = useState(false);
    const inputRef = useRef(null);
    const isConfirmValid = confirmText.toUpperCase() === correctWord;

    const handleClose = () => {
        setConfirmText('');
        setError(false);
        onClose();
    };

    const handleInputChange = (e) => {
        const val = e.target.value.toUpperCase();
        if (val.length <= correctWord.length) {
            setConfirmText(val);
            setError(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isConfirmValid) {
            setConfirmText('');
            setError(false);
            onConfirm();
        } else {
            setError(true);
        }
    };

    const handleSlotClick = () => {
        inputRef.current?.focus();
    };

    return {
        confirmText,
        error,
        inputRef,
        isConfirmValid,
        handleClose,
        handleInputChange,
        handleSubmit,
        handleSlotClick,
    };
};

const ResetModal = ({ isOpen, onClose, onConfirm }) => {
    const t = useT();
    // Mot à taper pour confirmer, dans la langue du joueur (D-23) : affiché et vérifié avec la même clé.
    const correctWord = t('reset.confirmWord');
    const {
        confirmText,
        error,
        inputRef,
        isConfirmValid,
        handleClose,
        handleInputChange,
        handleSubmit,
        handleSlotClick,
    } = useConfirmWord({ correctWord, onClose, onConfirm });

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleClose}></div>
            <div className="relative bg-stone-900 border-4 border-red-600 rounded-2xl p-8 max-w-md mx-4 shadow-2xl">
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                >
                    <X size={24} />
                </button>
                <div className="flex flex-col items-center text-center">
                    <ResetIntro t={t} correctWord={correctWord} />
                    <form onSubmit={handleSubmit} className="w-full">
                        <ConfirmSlots
                            inputRef={inputRef}
                            value={confirmText}
                            onChange={handleInputChange}
                            word={correctWord}
                            error={error}
                            onSlotClick={handleSlotClick}
                        />
                        {error && (
                            <p className="text-red-400 text-sm mb-4">{t('reset.error', { word: correctWord })}</p>
                        )}
                        <ResetActions t={t} onCancel={handleClose} isConfirmValid={isConfirmValid} />
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ResetModal;
