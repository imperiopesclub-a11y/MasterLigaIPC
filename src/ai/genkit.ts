/**
 * @fileoverview This file initializes the Genkit AI plugin with Google AI.
 * It is used by the application to interact with generative AI models.
 */
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

export const ai = genkit({
  plugins: [
    googleAI(),
  ],
});
