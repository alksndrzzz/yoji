// PROTOTYPE (throwaway) entry. Run: pnpm exec vite --config prototype-agents/vite.config.ts
import { createRoot } from 'react-dom/client';
import Prototype from './Prototype';
createRoot(document.getElementById('root')!).render(<Prototype />);
