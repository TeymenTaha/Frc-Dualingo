import type { MailMessage } from '../../lib/mailer.ts';

/** Plain-text reset e-mail in the user's language (Turkish or English). */
export function passwordResetEmail(input: {
  locale: string;
  username: string;
  link: string;
  minutes: number;
}): Omit<MailMessage, 'to'> {
  if (input.locale === 'tr') {
    return {
      subject: 'FRC Learn şifre sıfırlama',
      text: [
        `Merhaba ${input.username},`,
        '',
        'FRC Learn hesabın için şifre sıfırlama istendi. Yeni şifreni belirlemek için bu bağlantıyı aç:',
        '',
        input.link,
        '',
        `Bağlantı ${input.minutes} dakika geçerli ve yalnızca bir kez kullanılabilir.`,
        'Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; şifren değişmez.',
      ].join('\n'),
    };
  }
  return {
    subject: 'Reset your FRC Learn password',
    text: [
      `Hi ${input.username},`,
      '',
      'Someone asked to reset the password of your FRC Learn account. Open this link to choose a new one:',
      '',
      input.link,
      '',
      `The link works for ${input.minutes} minutes and only once.`,
      'If you did not ask for this, ignore this e-mail; your password stays the same.',
    ].join('\n'),
  };
}
