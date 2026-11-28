/**
 * Règle ESLint maison `local/no-hardcoded-text` (D-23) : refuse un texte affiché écrit en dur dans le JSX.
 * Tout texte visible passe par la traduction : `t('clé')` (src/i18n, docs/guides/AJOUTER_UNE_LANGUE.md).
 *
 * Signalé : le texte entre deux balises (`<p>Hello</p>`), les chaînes affichées dans `{…}` (y compris
 * `{ok ? 'Yes' : 'No'}`, `{ok && 'Done'}`, `{`Level ${n}`}`) et les attributs lisibles (`title`, `alt`, `placeholder`,
 * `aria-label`, `label`). Ignoré : ce qui ne contient aucune lettre (« ⚔ », « 100% », « - »), les autres attributs
 * (`className`, `style`, `key`…). Exception justifiée : `// eslint-disable-next-line local/no-hardcoded-text -- raison`.
 */
const DEFAULT_ATTRIBUTES = ['title', 'alt', 'placeholder', 'aria-label', 'label'];
const hasLetter = (text) => /\p{L}/u.test(text);

/** Morceaux de texte en dur affichés par une expression (chaîne, gabarit, ternaire, `&&` / `||`). */
const textNodes = (expression) => {
    if (!expression) return [];
    switch (expression.type) {
        case 'Literal':
            return typeof expression.value === 'string' && hasLetter(expression.value) ? [expression] : [];
        case 'TemplateLiteral':
            return expression.quasis.some((quasi) => hasLetter(quasi.value.cooked ?? '')) ? [expression] : [];
        case 'ConditionalExpression':
            return [...textNodes(expression.consequent), ...textNodes(expression.alternate)];
        case 'LogicalExpression':
            return [...textNodes(expression.left), ...textNodes(expression.right)];
        default:
            return [];
    }
};

const preview = (node, source) => {
    // Le texte lui-même pour une chaîne ou un texte JSX ; le gabarit tel qu'écrit (`Level ${n}`).
    const text = node.type === 'TemplateLiteral' ? source.getText(node) : String(node.value);
    return text.replace(/\s+/g, ' ').trim().slice(0, 40);
};

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Refuse un texte affiché écrit en dur dans le JSX (traduction, D-23)' },
        schema: [
            {
                type: 'object',
                properties: { attributes: { type: 'array', items: { type: 'string' } } },
                additionalProperties: false,
            },
        ],
        messages: {
            hardcoded: "Texte affiché en dur « {{text}} » : utiliser t('…') (D-23, docs/guides/AJOUTER_UNE_LANGUE.md).",
        },
    },
    create(context) {
        const attributes = new Set(context.options[0]?.attributes ?? DEFAULT_ATTRIBUTES);
        const source = context.sourceCode;
        const report = (node) =>
            context.report({ node, messageId: 'hardcoded', data: { text: preview(node, source) } });
        const isChild = (node) => ['JSXElement', 'JSXFragment'].includes(node.parent?.type);

        return {
            JSXText(node) {
                if (hasLetter(node.value)) report(node);
            },
            JSXExpressionContainer(node) {
                if (isChild(node)) textNodes(node.expression).forEach(report);
            },
            JSXAttribute(node) {
                if (node.name.type !== 'JSXIdentifier' || !attributes.has(node.name.name) || !node.value) return;
                if (node.value.type === 'Literal') textNodes(node.value).forEach(report);
                if (node.value.type === 'JSXExpressionContainer') textNodes(node.value.expression).forEach(report);
            },
        };
    },
};
