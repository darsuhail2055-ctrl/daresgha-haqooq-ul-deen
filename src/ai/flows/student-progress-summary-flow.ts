'use server';
/**
 * @fileOverview An AI agent that generates a summary of a student's academic progress.
 *
 * - generateStudentProgressSummary - A function that handles the generation of student progress summaries.
 * - StudentProgressSummaryInput - The input type for the generateStudentProgressSummary function.
 * - StudentProgressSummaryOutput - The return type for the generateStudentProgressSummary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const StudentProgressSummaryInputSchema = z.object({
  studentName: z.string().describe('The full name of the student.'),
  attendanceRecords: z.array(
    z.object({
      date: z.string().describe('Date of attendance record (YYYY-MM-DD).'),
      status: z.enum(['Present', 'Absent', 'Late']).describe("Attendance status: 'Present', 'Absent', or 'Late'."),
    })
  ).describe("A list of the student's attendance records."),
  gradeRecords: z.array(
    z.object({
      subject: z.string().describe('The subject of the grade.'),
      grade: z.number().describe('The numerical grade achieved (e.g., out of 100).'),
      comments: z.string().optional().describe('Any additional comments for the grade.'),
    })
  ).describe("A list of the student's academic grade records."),
});
export type StudentProgressSummaryInput = z.infer<typeof StudentProgressSummaryInputSchema>;

const StudentProgressSummaryOutputSchema = z.object({
  summary: z.string().describe("A concise summary of the student's overall academic progress and performance, considering both attendance and grades."),
  strengths: z.array(z.string()).describe('Key academic and behavioral strengths identified from the records.'),
  areasForImprovement: z.array(z.string()).describe('Specific areas where the student can improve, along with actionable suggestions.'),
});
export type StudentProgressSummaryOutput = z.infer<typeof StudentProgressSummaryOutputSchema>;

export async function generateStudentProgressSummary(input: StudentProgressSummaryInput): Promise<StudentProgressSummaryOutput> {
  return studentProgressSummaryFlow(input);
}

const studentProgressSummaryPrompt = ai.definePrompt({
  name: 'studentProgressSummaryPrompt',
  input: {schema: StudentProgressSummaryInputSchema},
  output: {schema: StudentProgressSummaryOutputSchema},
  prompt: `You are a supportive and insightful educational advisor. Your task is to analyze a student's academic data, including their attendance and grades, to generate a comprehensive, yet easy-to-understand progress summary for their parents.

The summary should cover:
1.  An overall assessment of the student's performance.
2.  Identified strengths based on their academic achievements and attendance patterns.
3.  Specific areas for improvement, accompanied by constructive suggestions.

Ensure the tone is encouraging and focused on growth.

Student Name: {{{studentName}}}

Attendance Records:
{{#if attendanceRecords}}
{{#each attendanceRecords}}
- Date: {{{this.date}}}, Status: {{{this.status}}}
{{/each}}
{{else}}
No attendance records available.
{{/if}}

Grade Records:
{{#if gradeRecords}}
{{#each gradeRecords}}
- Subject: {{{this.subject}}}, Grade: {{{this.grade}}}{{#if this.comments}}, Comments: {{{this.comments}}}{{/if}}
{{/each}}
{{else}}
No grade records available.
{{/if}}

Please provide the output in the specified JSON format.`,
});

const studentProgressSummaryFlow = ai.defineFlow(
  {
    name: 'studentProgressSummaryFlow',
    inputSchema: StudentProgressSummaryInputSchema,
    outputSchema: StudentProgressSummaryOutputSchema,
  },
  async input => {
    const {output} = await studentProgressSummaryPrompt(input);
    return output!;
  }
);
