'use server';
/**
 * @fileOverview An AI assistant flow that helps teachers generate homework assignments or ideas for a given topic and grade level.
 *
 * - generateHomeworkAssistant - A function that generates homework assignments or ideas.
 * - HomeworkAssistantInput - The input type for the generateHomeworkAssistant function.
 * - HomeworkAssistantOutput - The return type for the generateHomeworkAssistant function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// 1. Define Input Schema
const HomeworkAssistantInputSchema = z.object({
  topic: z.string().describe('The subject or topic for which to generate homework assignments.'),
  gradeLevel: z.string().describe('The grade level for which the homework assignments are intended (e.g., "5th Grade", "High School Biology").'),
});
export type HomeworkAssistantInput = z.infer<typeof HomeworkAssistantInputSchema>;

// 2. Define Output Schema
const HomeworkAssistantOutputSchema = z.object({
  homeworkIdeas: z.array(
    z.string().describe('A single homework assignment idea or task.')
  ).describe('A list of distinct homework assignment ideas for the given topic and grade level.'),
});
export type HomeworkAssistantOutput = z.infer<typeof HomeworkAssistantOutputSchema>;

// 3. Define the prompt
const homeworkAssistantPrompt = ai.definePrompt({
  name: 'homeworkAssistantPrompt',
  input: {schema: HomeworkAssistantInputSchema},
  output: {schema: HomeworkAssistantOutputSchema},
  prompt: `You are an AI assistant designed to help teachers generate creative and relevant homework assignments.
Generate 3-5 distinct and engaging homework assignment ideas for the following topic and grade level.
Ensure the ideas are appropriate for the specified grade level and cover different aspects of the topic.

Topic: {{{topic}}}
Grade Level: {{{gradeLevel}}}

Output the ideas as a JSON object, adhering strictly to the HomeworkAssistantOutputSchema provided. Example: {"homeworkIdeas": ["Idea 1", "Idea 2"]}`,
});

// 4. Define the Genkit flow
const homeworkAssistantFlow = ai.defineFlow(
  {
    name: 'homeworkAssistantFlow',
    inputSchema: HomeworkAssistantInputSchema,
    outputSchema: HomeworkAssistantOutputSchema,
  },
  async (input) => {
    const {output} = await homeworkAssistantPrompt(input);
    if (!output) {
      throw new Error('Failed to generate homework ideas.');
    }
    return output;
  }
);

// 5. Export the wrapper function
export async function generateHomeworkAssistant(input: HomeworkAssistantInput): Promise<HomeworkAssistantOutput> {
  return homeworkAssistantFlow(input);
}
