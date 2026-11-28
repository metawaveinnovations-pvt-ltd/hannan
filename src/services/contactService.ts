export interface ContactInquiryPayload {
  fullName: string;
  email: string;
  phone: string;
  interestedCourse: string;
  subject?: string;
  message: string;
}

export interface ContactSubmissionResult {
  mode: 'backend_delivered' | 'prepared_for_direct_channel';
  formattedMessage: string;
}

/**
 * Contact submission adapter.
 * Submits JSON to VITE_CONTACT_ENDPOINT (or the built-in /api/contact route)
 * and gracefully falls back to prepared WhatsApp delivery when deployed statically.
 */
export async function submitContactInquiry(
  payload: ContactInquiryPayload
): Promise<ContactSubmissionResult> {
  const endpoint =
    (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined) || '/api/contact';

  const formattedMessage = [
    'Hello Innovative Design Hub (IDH),',
    '',
    `Name: ${payload.fullName.trim()}`,
    `Email: ${payload.email.trim()}`,
    `Phone: ${payload.phone.trim()}`,
    `Selected Course: ${payload.interestedCourse}`,
    ...(payload.subject?.trim() ? [`Subject: ${payload.subject.trim()}`] : []),
    `Message: ${payload.message.trim()}`,
  ].join('\n');

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    if (response.ok && isJson) {
      return {
        mode: 'backend_delivered',
        formattedMessage,
      };
    }

    if ((response.status === 400 || response.status === 422) && isJson) {
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (data?.error) {
        throw new Error(data.error);
      }
    }
  } catch (err) {
    if (err instanceof Error && err.name !== 'TypeError' && !err.message.includes('JSON')) {
      throw err;
    }
  }

  return {
    mode: 'prepared_for_direct_channel',
    formattedMessage,
  };
}
