/** Fond assombri derrière un tiroir ouvert : un clic ferme le tiroir. D-05 étape 11. */
const DrawerBackdrop = ({ isOpen, onClose }) =>
    isOpen && <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />;

export default DrawerBackdrop;
