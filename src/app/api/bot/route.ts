import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/lib/db';
import { queryOne } from '@/lib/db';
import OpenAI from 'openai';

const schema = z.object({
  tripId: z.string(),
  message: z.string().min(1).max(2000),
});

export async function POST(req: NextRequest) {
  const participantId = req.headers.get('X-Participant-Id');
  if (!participantId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { tripId, message } = schema.parse(body);

    const trip = await queryOne<{ name: string; destination: string; start_date: string; end_date: string }>(
      'SELECT name, destination, start_date, end_date FROM trips WHERE id = ?',
      [tripId]
    );

    const history = await query<{ role: string; content: string }>(
      'SELECT role, content FROM bot_messages WHERE trip_id = ? AND participant_id = ? ORDER BY created_at ASC LIMIT 20',
      [tripId, participantId]
    );

    const systemPrompt = trip
      ? `You are TripBot, a friendly travel assistant for a weekend trip to ${trip.destination} (dates: ${trip.start_date} to ${trip.end_date}). Help the group with local recommendations, weather, activities, restaurants, packing tips, and logistics. Keep responses concise and practical.`
      : 'You are TripBot, a friendly travel assistant. Help with trip planning, recommendations, and logistics.';

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...history.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      { role: 'user', content: message },
    ];

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      messages,
      max_tokens: 1024,
    });

    const reply = completion.choices[0]?.message?.content ?? 'Sorry, I could not generate a response.';

    // Save both messages
    await query(
      "INSERT INTO bot_messages (trip_id, participant_id, role, content) VALUES (?, ?, 'user', ?), (?, ?, 'assistant', ?)",
      [tripId, participantId, message, tripId, participantId, reply]
    );

    // Trim to keep last 20 messages
    const allMessages = await query<{ id: string }>(
      'SELECT id FROM bot_messages WHERE trip_id = ? AND participant_id = ? ORDER BY created_at ASC',
      [tripId, participantId]
    );

    if (allMessages.length > 20) {
      const toDelete = allMessages.slice(0, allMessages.length - 20).map(m => m.id);
      await query(
        `DELETE FROM bot_messages WHERE id IN (${toDelete.map(() => '?').join(',')})`,
        toDelete
      );
    }

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Bot error' }, { status: 500 });
  }
}
