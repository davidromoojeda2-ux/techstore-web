import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import type { Preview } from '@storybook/angular-vite';
import '../libs/ui/src/styles.scss';

const preview: Preview = {
  parameters: {
    // WCAG 2.2 AA (RNF-13). `npm run test:storybook` revisa lo mismo en cada historia.
    a11y: {
      options: { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    },
  },
};

export default preview;
