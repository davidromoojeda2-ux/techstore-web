// Los estilos usan Angular Material y CDK solo dentro de libs/ui (ADR-008).
import stylelint from 'stylelint';

const ruleName = 'techstore/sin-material';
const messages = stylelint.utils.ruleMessages(ruleName, {
  rejected: 'Angular Material y CDK solo se usan dentro de libs/ui.',
});

const rule = (activa) => (root, result) => {
  if (!activa) return;
  root.walkAtRules(/^(use|forward|import)$/, (node) => {
    if (/@angular\/(material|cdk)/.test(node.params)) {
      stylelint.utils.report({ ruleName, result, node, message: messages.rejected });
    }
  });
};
rule.ruleName = ruleName;
rule.messages = messages;

export default stylelint.createPlugin(ruleName, rule);
