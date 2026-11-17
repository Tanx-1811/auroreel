// Auroreel in Chrome's side panel: the popup's controls, kept open next to the video.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/fonts.ts';
import '../styles/ui.css';
import '../popup/popup.css';
import { Popup } from '../popup/Popup.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Popup surface="panel" />
  </StrictMode>,
);
