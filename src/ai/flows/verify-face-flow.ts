
'use server';
/**
 * @fileOverview A flow to verify if two face images match.
 */

import { ai, z } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';

const VerifyFaceInputSchema = z.object({
  enrolledFaceDataUri: z.string().describe('The reference face image as a data URI.'),
  capturedFaceDataUri: z.string().describe('The new capture face image as a data URI.'),
});

const VerifyFaceOutputSchema = z.object({
  isMatch: z.boolean().describe('Whether the two faces match.'),
  confidence: z.number().describe('Confidence level of the match.'),
  reasoning: z.string().describe('Explanation for the match decision.'),
});

export async function verifyFace(input: z.infer<typeof VerifyFaceInputSchema>) {
  return verifyFaceFlow(input);
}

const verifyFaceFlow = ai.defineFlow(
  {
    name: 'verifyFaceFlow',
    inputSchema: VerifyFaceInputSchema,
    outputSchema: VerifyFaceOutputSchema,
  },
  async (input) => {
    const response = await ai.generate({
      model: googleAI.model('gemini-1.5-flash'),
      prompt: [
        { text: "You are a biometric security assistant. Compare these two photos. Determine if they are of the same person. Return 'isMatch' as true if they match, false otherwise. These photos are for a school student verification system." },
        { media: { url: input.enrolledFaceDataUri, contentType: 'image/jpeg' } },
        { media: { url: input.capturedFaceDataUri, contentType: 'image/jpeg' } },
      ],
      output: { schema: VerifyFaceOutputSchema },
    });

    if (!response.output) {
      throw new Error('AI failed to provide a match decision.');
    }

    return response.output;
  }
);
