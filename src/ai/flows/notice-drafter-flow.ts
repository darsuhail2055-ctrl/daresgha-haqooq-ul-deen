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
  keyDetails: z.string().describe('All essential information to include in the notice, such as dates, times, locations, reasons, etc. Be specific and include all relevant facts.'),
  callToAction: z.string().optional().describe('Any required action from the audience (e.g., RSVP by date, bring specific items, sign up here).'),
  dueDate: z.string().optional().describe('A specific due date or deadline relevant to the notice, if any.'),
  attachments: z.string().optional().describe('Details about any attachments that will accompany the notice (e.g., 