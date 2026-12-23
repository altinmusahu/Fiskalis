import "server-only";
import { COMPANY, COMPANY_ADDRESS } from "@/lib/company";
import { env } from "@/server/config/env";
import type { Language } from "@/server/db/schema";
import { ServiceUnavailableError } from "@/server/lib/errors";

/** Sends the one-time login code by e-mail. */
export interface LoginCodeMailer {
  sendCode(email: string, code: string, language: Language): Promise<void>;
}

const COPY: Record<Language, { subject: string; intro: string; validity: string; ignore: string }> = {
  en: {
    subject: "Your Fiskalis code: {code}",
    intro: "Here is your code to sign in to Fiskalis:",
    validity: "Valid for 10 minutes. Don’t share it with anyone.",
    ignore: "Didn’t ask for this code? You can ignore this e-mail.",
  },
  fr: {
    subject: "Votre code Fiskalis : {code}",
    intro: "Voici votre code pour vous connecter à Fiskalis :",
    validity: "Valable 10 minutes. Ne le donnez à personne.",
    ignore: "Vous n’avez pas demandé ce code ? Vous pouvez ignorer cet e-mail.",
  },
  de: {
    subject: "Ihr Fiskalis-Code: {code}",
    intro: "Hier ist Ihr Code für die Anmeldung bei Fiskalis:",
    validity: "Gültig 10 Minuten. Geben Sie ihn niemandem weiter.",
    ignore: "Sie haben diesen Code nicht angefordert? Dann können Sie diese E-Mail ignorieren.",
  },
  it: {
    subject: "Il Suo codice Fiskalis: {code}",
    intro: "Ecco il Suo codice per accedere a Fiskalis:",
    validity: "Valido 10 minuti. Non lo comunichi a nessuno.",
    ignore: "Non ha richiesto questo codice? Può ignorare questa e-mail.",
  },
};

export function loginCodeEmail(code: string, language: Language) {
  const c = COPY[language] ?? COPY.en;
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  const subject = c.subject.replace("{code}", code);
  const text = `${c.intro}\n\n${spaced}\n\n${c.validity}\n\n${c.ignore}\n\nFiskalis · fiskalis.ch\n${COMPANY.name}, ${COMPANY_ADDRESS}`;
  const html = `<!doctype html><html lang="${language}"><body style="margin:0;background:#f7f1e8;font-family:Arial,Helvetica,sans-serif;color:#182f5e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;padding:32px">
<tr><td style="font-size:22px;font-weight:bold">fiskalis</td></tr>
<tr><td style="padding-top:24px;font-size:17px;line-height:1.5">${c.intro}</td></tr>
<tr><td style="padding:20px 0"><div style="background:#f3ebde;border-radius:14px;padding:18px;text-align:center;font-size:36px;font-weight:bold;letter-spacing:8px">${spaced}</div></td></tr>
<tr><td style="font-size:15px;line-height:1.5">${c.validity}</td></tr>
<tr><td style="padding-top:16px;font-size:13px;color:#4a5875">${c.ignore}</td></tr>
</table>
<p style="font-size:12px;color:#4a5875">Fiskalis · fiskalis.ch<br>${COMPANY.name}, ${COMPANY_ADDRESS}</p>
</td></tr></table></body></html>`;
  return { subject, text, html };
}

/** Resend REST API (https://resend.com/docs/api-reference/emails/send-email). */
class ResendMailer implements LoginCodeMailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly apiUrl: string,
  ) {}

  async sendCode(email: string, code: string, language: Language) {
    const { subject, text, html } = loginCodeEmail(code, language);
    const res = await fetch(`${this.apiUrl}/emails`, {
      method: "POST",
      headers: { authorization: `Bearer ${this.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [email], subject, text, html }),
    });
    if (!res.ok) {
      // Log Resend's reason (never the code), tell the client it's a sending problem.
      console.error(`[mailer] Resend ${res.status}: ${await res.text().catch(() => "")}`);
      throw new ServiceUnavailableError("We couldn’t send the e-mail. Please try again.");
    }
  }
}

/** Development without a Resend key: prints the e-mail to the server console. */
class ConsoleMailer implements LoginCodeMailer {
  async sendCode(email: string, code: string, language: Language) {
    console.info(`[mail:dev] to ${email}: ${loginCodeEmail(code, language).subject}`);
  }
}

export function getLoginCodeMailer(): LoginCodeMailer {
  const e = env();
  if (e.RESEND_API_KEY) return new ResendMailer(e.RESEND_API_KEY, e.RESEND_FROM, e.RESEND_API_URL);
  if (process.env.NODE_ENV !== "production") return new ConsoleMailer();
  // Never log codes in production.
  throw new ServiceUnavailableError("E-mail sending is not configured (RESEND_API_KEY)");
}
