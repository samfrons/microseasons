/** Reads sign-in emails from the local test inbox (Mailpit) that `supabase start` runs. */
const MAIL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';

export type Mail = { link: string; code: string; id: string };

const seen = new Set<string>();

export async function mailTo(address: string): Promise<Mail> {
  for (let i = 0; i < 40; i++) {
    const list = (await (await fetch(`${MAIL}/api/v1/messages`)).json()) as { messages: { ID: string; To: { Address: string }[] }[] };
    const hit = list.messages.find((m) => !seen.has(m.ID) && m.To.some((t) => t.Address === address));
    if (hit) {
      seen.add(hit.ID);
      const msg = (await (await fetch(`${MAIL}/api/v1/message/${hit.ID}`)).json()) as { Text: string };
      const link = msg.Text.match(/https?:\/\/\S*\/auth\/confirm\S*/)?.[0];
      if (!link) throw new Error(`No sign-in link in the email:\n${msg.Text}`);
      const code = msg.Text.replace(link, '').match(/\b(\d{6})\b/)?.[1];
      if (!code) throw new Error(`No six-digit code in the email:\n${msg.Text}`);
      return { link, code, id: hit.ID };
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No email arrived for ${address}`);
}
