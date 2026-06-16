
'use server';
/**
 * @fileOverview An AI assistant for drafting school notices.
 *
 * - draftNotice - A function that handles the school notice drafting process.
 * - NoticeDrafterInput - The input type for the draftNotice function.
 * - NoticeDrafterOutput - The return type for the draftNotice function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const NoticeDrafterInputSchema = z.object({
  noticeType: z.string().describe('The type of notice (e.g., event announcement, policy change, holiday, parent-teacher meeting).'),
  audience: z.string().describe('The intended audience for the notice (e.g., all parents, specific class students, teachers).'),
  keyDetails: z.string().describe('All essential information to include in the notice, such as dates, times, locations, reasons, etc.'),
  callToAction: z.string().optional().describe('Any required action from the audience (e.g., RSVP by date, bring specific items).'),
  dueDate: z.string().optional().describe('A specific due date or deadline relevant to the notice, if any.'),
});
export type NoticeDrafterInput = z.infer<typeof NoticeDrafterInputSchema>;

const NoticeDrafterOutputSchema = z.object({
  title: z.string().describe('A clear and professional title for the notice.'),
  content: z.string().describe('The full body of the notice, formatted professionally.'),
  date: z.string().describe('The date the notice was issued (YYYY-MM-DD).'),
});
export type NoticeDrafterOutput = z.infer<typeof NoticeDrafterOutputSchema>;

export async function draftNotice(input: NoticeDrafterInput): Promise<NoticeDrafterOutput> {
  return noticeDrafterFlow(input);
}

const noticeDrafterPrompt = ai.definePrompt({
  name: 'noticeDrafterPrompt',
  input: {schema: NoticeDrafterInputSchema},
  output: {schema: NoticeDrafterOutputSchema},
  prompt: `You are an administrative assistant at a school. Your task is to draft a professional and clear school notice.

Notice Type: {{{noticeType}}}
Audience: {{{audience}}}
Key Details: {{{keyDetails}}}
{{#if callToAction}}Call to Action: {{{callToAction}}}{{/if}}
{{#if dueDate}}Due Date: {{{dueDate}}}{{/if}}

Please provide a professional title and a well-structured content body for the notice. Ensure the tone is appropriate for the school environment. Output the result in the specified JSON format.`,
});

const noticeDrafterFlow = ai.defineFlow(
  {
    name: 'noticeDrafterFlow',
    inputSchema: NoticeDrafterInputSchema,
    outputSchema: NoticeDrafterOutputSchema,
  },
  async (input) => {
    const {output} = await noticeDrafterPrompt(input);
    if (!output) {
      throw new Error('Failed to draft the notice.');
    }
    return {
      ...output,
      date: new Date().toISOString().split('T')[0],
    };
  }
);
