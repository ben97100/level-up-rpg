/** Bouton carré d'un coin de l'écran principal (réglages, cosmétiques, plein écran, menu, bug). D-05 étape 11. */
const CornerButton = ({ onClick, style, children, ...rest }) => (
    <button
        onClick={onClick}
        className="absolute z-40 bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
        style={style}
        {...rest}
    >
        {children}
    </button>
);

export default CornerButton;
