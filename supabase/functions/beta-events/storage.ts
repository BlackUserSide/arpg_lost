import postgres from 'postgres';
import type { Write } from './handler.ts';

export function storage(url: string, ca?: string) {
  const sql = postgres(url, {
    ssl: { rejectUnauthorized: true, ...(ca && { ca }) },
    prepare: false,
    max: 1,
    connect_timeout: 5,
    idle_timeout: 10,
    onnotice: () => {},
  });

  const write: Write = (events, end) =>
    sql.begin(async (tx) => {
      // Fixed statements only. Both values are bound separately by the driver.
      await tx.unsafe("set local statement_timeout = '5s'");
      const [row] = await tx.unsafe(
        'select telemetry.accept_batch($1::text::jsonb, $2::timestamptz) as reply',
        [JSON.stringify(events), new Date(end).toISOString()],
      );
      return row.reply;
    });
  return { write, close: () => sql.end() };
}
