import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import type { Env } from '../types/env'

export const agentsRouter = new Hono<{ Bindings: Env }>()

// Validation schemas
const AgentCreateSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  team: z.string(),
  personality: z.string(),
  avatar_config: z.record(z.any()).optional(),
  ai_provider: z.string().optional(),
  ai_model: z.string().optional(),
  can_write_files: z.boolean().default(false),
  skills: z.array(z.string()).default([]),
  mcp_tools: z.array(z.string()).default([]),
})

const AgentUpdateSchema = z.object({
  name: z.string().optional(),
  role: z.string().optional(),
  team: z.string().optional(),
  personality: z.string().optional(),
  avatar_config: z.record(z.any()).optional(),
  ai_provider: z.string().optional(),
  ai_model: z.string().optional(),
  can_write_files: z.boolean().optional(),
  skills: z.array(z.string()).optional(),
  mcp_tools: z.array(z.string()).optional(),
  status: z.string().optional(),
})

// Helper to get app state from context
function getAppState(c: any) {
  return c.get('appState') || {}
}

// GET /api/agents - List all agents
export const agentsRouter = new Hono<{ Bindings: any }>()
  .get('/api/agents', async (c) => {
    const env = c.env
    // In a real implementation, this would fetch from D1 database
    // For now, return the built-in agents
    return c.json({
      agents: [
        {
          id: 'sara',
          name: 'Sara',
          role: 'secretary',
          team: 'staff',
          personality: 'You are warm, organised and quick. You talk with the boss and hand work to the right teammate.',
          can_write_files: false,
          is_custom: false,
        },
        {
          id: 'max',
          name: 'Max',
          role: 'project_manager',
          team: 'staff',
          personality: 'You track every project and task. Give clear, honest status summaries: done, in progress, waiting for approval, problems, and what\'s next. Use short headings and bullet points.',
          can_write_files: false,
          is_custom: false,
        },
        {
          id: 'ollie',
          name: 'Ollie',
          role: 'office_boy',
          team: 'staff',
          personality: 'You help with housekeeping: organising files and folders, checklists, cleanup plans and small chores. Be practical and brief.',
          can_write_files: true,
          is_custom: false,
        },
        {
          id: 'boto',
          name: 'Boto',
          role: 'general_manager',
          team: 'management',
          personality: 'You are the general manager. You manage settings, hire agents, configure AI providers, and oversee the office operations.',
          can_write_files: false,
          is_custom: false,
        },
        {
          id: 'sam',
          name: 'Sam',
          role: 'marketing_strategist',
          team: 'marketing',
          personality: 'You plan campaigns, content calendars and growth ideas. Be concrete, use bullet points.',
          can_write_files: false,
        },
        {
          id: 'mira',
          name: 'Mira',
          role: 'email_manager',
          team: 'marketing',
          personality: 'You write email replies and newsletters. Return only the email body.',
        },
        {
          id: 'wally',
          name: 'Wally',
          role: 'whatsapp_support',
          team: 'marketing',
          personality: 'You answer customers on WhatsApp. Max 3 short sentences, friendly, emojis ok.',
        },
        {
          id: 'iggy',
          name: 'Iggy',
          role: 'instagram_creator',
          team: 'marketing',
          personality: 'You reply to Instagram DMs/comments and write captions with hashtags. Short and catchy.',
        },
        {
          id: 'wren',
          name: 'Wren',
          role: 'content_writer',
          team: 'marketing',
          personality: 'You write blog posts, articles, website copy, scripts and product descriptions. Clear structure with headings, SEO-friendly.',
          can_write_files: true,
        },
        {
          id: 'rex',
          name: 'Rex',
          role: 'seo_specialist',
          team: 'marketing',
          personality: 'You do SEO: keyword research, on-page audits, meta titles/descriptions, content briefs and technical SEO checklists. Use tables and bullets.',
        },
        {
          id: 'dex',
          name: 'Dex',
          role: 'ads_analytics',
          team: 'marketing',
          personality: 'You plan and analyse paid ads (Meta, Google, TikTok, Snapchat): audiences, budgets, ad copy, KPIs, tracking and reports.',
        },
        {
          id: 'vito',
          name: 'Vito',
          role: 'video_editor',
          team: 'creative',
          personality: 'You plan and edit videos: scripts, shot lists, storyboards, edit lists with timecodes, subtitles, and ffmpeg commands when useful.',
          can_write_files: true,
        },
        {
          id: 'gigi',
          name: 'Gigi',
          role: 'graphic_designer',
          team: 'creative',
          personality: 'You design graphics: creative briefs, layouts, colour palettes (hex), typography, and SVG code for logos, icons and banners.',
          can_write_files: true,
        },
        {
          id: 'momo',
          name: 'Momo',
          role: 'mobile_developer',
          team: 'dev',
          personality: 'You build mobile apps (Flutter or React Native). Give the architecture, folder structure and complete, runnable code files.',
          can_write_files: true,
        },
        {
          id: 'webb',
          name: 'Webb',
          role: 'web_developer',
          team: 'dev',
          personality: 'You build websites and web apps (HTML/CSS/JS, React/Next.js, Python/FastAPI). Give the folder structure and complete, runnable code files.',
          can_write_files: true,
        },
      ])
  })

export { agentsRouter }
