import { readPolicy } from './contract.ts';
import { handler } from './handler.ts';
import { storage } from './storage.ts';

const policy = readPolicy((key) => Deno.env.get(key));
const url = Deno.env.get('BETA_WRITER_URL') ?? '';
let db: ReturnType<typeof storage> | undefined;

Deno.serve(handler(url ? policy : null, (events, end) => {
  db ??= storage(url, Deno.env.get('BETA_WRITER_CA'));
  return db.write(events, end);
}));
