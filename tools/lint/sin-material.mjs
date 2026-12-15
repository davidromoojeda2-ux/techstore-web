// Angular Material no se usa y CDK va solo dentro de libs/ui (ADR-020).
import stylelint from 'stylelint';

const ruleName = 'techstore/sin-material';
const messages = stylelint.utils.ruleMessages(ruleName, {
  rejected: 'Angular Material no se usa y CDK va solo dentro de libs/ui.',
});

const rule = (activa) => (root, result) => {
  if (!activa) return;
  const prohibido = activa === 'con-cdk' ? /@angular\/material/ : /@angular\/(material|cdk)/;
  root.walkAtRules(/^(use|forward|import)$/, (node) => {
    if (prohibido.test(node.params)) {
      stylelint.utils.report({ ruleName, result, node, message: messages.rejected });
    }
  });
};
rule.ruleName = ruleName;
rule.messages = messages;

export default stylelint.createPlugin(ruleName, rule);
