// Los textos que lee la persona salen del archivo de traducción (docs/02 §11.1).
// En las plantillas revisa todo texto visible. En TypeScript es una ayuda: marca frases,
// palabras con tilde y títulos de ruta, no una palabra suelta como 'Guardar'.
const LETRA = /\p{L}/u;
const FRASE = /\p{L}[,;:.]?\s+\p{L}|[áéíóúñ¿¡]/iu;
const ATRIBUTOS = new Set([
  'alt',
  'aria-description',
  'aria-label',
  'aria-roledescription',
  'aria-valuetext',
  'heading',
  'label',
  'message',
  'placeholder',
  'text',
  'title',
]);
/** Incluye las etiquetas de los componentes, como `retryLabel`. */
const esParaLeer = (nombre) => ATRIBUTOS.has(nombre) || nombre.endsWith('Label');
const OPERADORES_CON_TEXTO = new Set(['+', '??', '||', '&&']);

/** Indica si una expresión de plantilla puede mostrar un texto escrito a mano. */
function muestraTexto(nodo) {
  switch (nodo?.type) {
    case 'ASTWithSource':
      return muestraTexto(nodo.ast);
    case 'ParenthesizedExpression':
      return muestraTexto(nodo.expression);
    case 'Interpolation':
      return nodo.strings.some((s) => LETRA.test(s)) || nodo.expressions.some(muestraTexto);
    case 'Conditional':
      return muestraTexto(nodo.trueExp) || muestraTexto(nodo.falseExp);
    case 'Binary':
      return (
        OPERADORES_CON_TEXTO.has(nodo.operation) &&
        (muestraTexto(nodo.left) || muestraTexto(nodo.right))
      );
    case 'LiteralPrimitive':
      return typeof nodo.value === 'string' && LETRA.test(nodo.value);
    default:
      return false;
  }
}

function esTecnico(nodo) {
  for (let actual = nodo.parent; actual; actual = actual.parent) {
    if (/^(Decorator|Import|Export(All|Named))/.test(actual.type) && !actual.declaration)
      return true;
    if (actual.type === 'NewExpression' && /Error$/.test(actual.callee.name ?? '')) return true;
  }
  return false;
}

function esTituloDeRuta({ parent }) {
  return parent.type === 'Property' && parent.key.name === 'title';
}

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: { texto: 'Lleva este texto al archivo de traducción (i18n/es-PE.json).' },
  },
  create(context) {
    const avisar = (node) => context.report({ node, loc: node.loc, messageId: 'texto' });

    return {
      Text(node) {
        if (LETRA.test(node.value)) avisar(node);
      },
      BoundText(node) {
        if (muestraTexto(node.value)) avisar(node);
      },
      TextAttribute(node) {
        if (esParaLeer(node.name) && LETRA.test(node.value)) avisar(node);
      },
      BoundAttribute(node) {
        if (esParaLeer(node.name) && muestraTexto(node.value)) avisar(node);
      },
      Literal(node) {
        if (typeof node.value !== 'string' || esTecnico(node)) return;
        if (FRASE.test(node.value) || (esTituloDeRuta(node) && LETRA.test(node.value)))
          avisar(node);
      },
      TemplateElement(node) {
        if (FRASE.test(node.value.raw) && !esTecnico(node)) avisar(node);
      },
    };
  },
};
