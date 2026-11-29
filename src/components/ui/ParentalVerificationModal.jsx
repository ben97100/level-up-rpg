import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { Save, X } from 'lucide-react';
import { useT } from '../../i18n/useT';

// Position dans la saisie (sans espaces) d'une case de la réponse affichée (qui garde ses espaces).
const inputIndexFor = (correctAnswer, displayIndex) => {
    let inputIndex = 0;
    for (let i = 0; i < displayIndex; i++) {
        if (correctAnswer[i] !== ' ') {
            inputIndex++;
        }
    }
    return inputIndex;
};

// Couleur du bas d'une case : rouge en cas d'erreur, verte si remplie, grise sinon.
const slotBorder = (error, filled) => {
    if (error) return 'border-red-500 bg-red-900/30';
    return filled ? 'border-green-500' : 'border-gray-600';
};

// D-48 : saisie de la réponse : texte tapé (sans espaces), erreur, fermeture et validation.
const useParentalAnswer = ({ expected, onClose, onVerified }) => {
    const [answer, setAnswer] = useState('');
    const [error, setError] = useState(false);
    const inputRef = React.useRef(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        // Compare without spaces for validation
        if (answer.toUpperCase() === expected) {
            onVerified();
            setAnswer('');
            setError(false);
        } else {
            setError(true);
        }
    };

    const handleClose = () => {
        setAnswer('');
        setError(false);
        onClose();
    };

    const handleInputChange = (e) => {
        // Convert to uppercase and remove spaces from input
        const val = e.target.value.toUpperCase().replace(/\s/g, '');
        if (val.length <= expected.length) {
            setAnswer(val);
            setError(false);
        }
    };

    const handleSlotClick = () => {
        inputRef.current?.focus();
    };

    return { answer, error, inputRef, handleSubmit, handleClose, handleInputChange, handleSlotClick };
};

// D-48 : une case par lettre (une espace = un petit vide), une étoile dans les cases remplies ; le vrai champ,
// invisible, est par-dessus.
const AnswerSlots = ({ inputRef, answer, onChange, correctAnswer, maxLength, error, onSlotClick }) => (
    <div className="relative w-full flex justify-center mb-4" onClick={onSlotClick}>
        <input
            ref={inputRef}
            type="text"
            value={answer}
            onChange={onChange}
            className="absolute inset-0 opacity-0 cursor-pointer"
            autoFocus
            maxLength={maxLength}
        />
        <div className={`flex gap-1 flex-wrap justify-center cursor-pointer ${error ? 'animate-shake' : ''}`}>
            {correctAnswer.split('').map((char, i) => {
                if (char === ' ') return <div key={i} className="w-4"></div>;
                const filled = inputIndexFor(correctAnswer, i) < answer.length;
                return (
                    <div
                        key={i}
                        className={`w-7 h-9 border-b-4 flex items-center justify-center text-lg font-mono font-bold text-white bg-black/20 rounded-t ${slotBorder(error, filled)}`}
                    >
                        {filled ? '*' : ''}
                    </div>
                );
            })}
        </div>
    </div>
);

const ParentalVerificationModal = ({ isOpen, onClose, onVerified }) => {
    const t = useT();
    // Réponse attendue (l'objet dessiné), dans la langue du joueur (D-23) : affichée en cases et vérifiée.
    const correctAnswer = t('parental.answer');
    const correctAnswerNoSpaces = correctAnswer.replace(/\s/g, '');
    const { answer, error, inputRef, handleSubmit, handleClose, handleInputChange, handleSlotClick } =
        useParentalAnswer({ expected: correctAnswerNoSpaces, onClose, onVerified });

    if (!isOpen) return null;

    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleClose}></div>
            <div className="relative bg-stone-900 border-4 border-blue-600 rounded-2xl p-8 max-w-md mx-4 shadow-2xl">
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                >
                    <X size={24} />
                </button>
                <div className="flex flex-col items-center text-center">
                    <div className="bg-blue-600/20 p-6 rounded-full mb-4 border-2 border-blue-600">
                        <Save size={64} className="text-blue-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-blue-400 uppercase tracking-wider mb-4">
                        {t('parental.question')}
                    </h2>
                    <form onSubmit={handleSubmit} className="w-full">
                        <AnswerSlots
                            inputRef={inputRef}
                            answer={answer}
                            onChange={handleInputChange}
                            correctAnswer={correctAnswer}
                            maxLength={correctAnswerNoSpaces.length}
                            error={error}
                            onSlotClick={handleSlotClick}
                        />
                        {error && <p className="text-red-400 text-sm mb-4">{t('parental.error')}</p>}
                        <button
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 px-6 rounded-lg font-bold uppercase tracking-wider transition-all border-2 border-blue-400"
                        >
                            {t('common.submit')}
                        </button>
                    </form>
                </div>
            </div>
        </div>,
        document.body,
    );
};

export default ParentalVerificationModal;
