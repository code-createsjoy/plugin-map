import { z } from 'zod';
import { initState, applyEvent, STATIONS } from './activity.js';

export const inject = ['sessionProjections'];
const station = z.enum(STATIONS);
const skill = z.enum(['hf-clarify', 'hf-plan', 'hf-build', 'hf-verify', 'hf-ship', 'hf-rules']);
const natural = z.number().int().nonnegative();
const status = z.enum(['running', 'success', 'error', 'cancelled', 'unknown']);
const row = z.object({
  id: z.string().max(160), station, label: z.string().max(80), status, preview: z.string().max(600).nullable(), action: z.string().max(200).nullable(),
  start: z.number().nonnegative(), end: z.number().nonnegative().nullable(), seq: natural, endSeq: natural.nullable(), skill: skill.nullable(),
  turn: natural.nullable(), step: natural.nullable(), detail: z.string().max(80).nullable(), kind: z.enum(['model', 'tool', 'user', 'context', 'retry']),
}).strict();
const edge = z.object({
  id: z.string().max(400), from: z.string().max(160), to: z.string().max(160), fromStation: station, toStation: station,
  seq: natural, time: z.number().nonnegative(), status, label: z.enum(['request', 'dispatch', 'result', 'next-request', 'retry', 'order']),
}).strict();
export const stateSchema = z.object({
  rows: z.array(row).max(188),
  counts: z.object(Object.fromEntries(STATIONS.map(name => [name, natural]))).strict(),
  latestSkill: skill.nullable(), revision: natural, omitted: natural, edges: z.array(edge).max(120),
  model: z.object({ name: z.string().max(80).nullable(), provider: z.string().max(80).nullable() }).strict(),
  cursor: z.object({ turn: natural.nullable(), step: natural.nullable(), attempt: natural }).strict(),
}).strict();

export async function apply(ctx) {
  await ctx.sessionProjections.register({
    key: 'harnessMap', stateVersion: 4, stateSchema,
    init: () => initState(), apply: applyEvent,
    wire: { viewSchema: stateSchema, view: state => state, summary: false },
  });
}
